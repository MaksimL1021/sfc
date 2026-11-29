"""Normalize one KompEGE exam in a private staging directory."""

import json
import os
import re
import subprocess
import time
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from urllib.parse import urljoin, urlsplit

import httpx

from app import bank_source as bank

# Additional image origins found in the public 2025/26 and 2026/27 exam archive.
bank.MEDIA_HOSTS = bank.MEDIA_HOSTS | {
    "bank-kege.ru",
    "enrepet.com",
    "lh7-rt.googleusercontent.com",
    "latex.codecogs.com",
    "k1o0n.su",
    "iimg.su",
}


class RemovedVariant(ValueError):
    """The archive lists a KIM whose material was removed at the source."""


def fetch(kim):
    result = subprocess.run(
        [
            "curl",
            "-fsSL",
            "--retry",
            "2",
            "--max-time",
            "30",
            "-w",
            "\n%{http_code}",
            f"{bank.BASE}/api/v1/variant/kim/{kim}",
        ],
        stdout=subprocess.PIPE,
    )
    body, _, status = result.stdout.rpartition(b"\n")
    if status in (b"404", b"410"):
        raise RemovedVariant(f"КомпЕГЭ вернул HTTP {status.decode()}")
    result.check_returncode()
    return json.loads(body)


def download_once(client, item):
    name, original_url = item
    path = bank.PUBLIC / "media" / name
    url = original_url
    try:
        for _ in range(6):
            parts = urlsplit(url)
            if (
                parts.scheme != "https"
                or parts.hostname not in bank.MEDIA_HOSTS
                or parts.port not in (None, 443)
                or parts.username
                or parts.password
            ):
                raise ValueError("Недопустимый адрес вложения")
            with client.stream("GET", url) as response:
                if response.is_redirect:
                    url = urljoin(url, response.headers["location"])
                    continue
                if response.status_code != 200:
                    raise ValueError(f"HTTP {response.status_code}")
                with path.open("wb") as out:
                    for chunk in response.iter_bytes():
                        out.write(chunk)
                with path.open("rb") as inp:
                    prefix = inp.read(80).lower().lstrip()
                if not prefix or prefix.startswith((b"<!doctype html", b"<html")):
                    raise ValueError("Источник вернул пустой файл или HTML")
                return None
        raise ValueError("Слишком много перенаправлений")
    except (httpx.HTTPError, ValueError, KeyError) as error:
        path.unlink(missing_ok=True)
        return (
            name,
            original_url,
            type(error).__name__ if isinstance(error, httpx.HTTPError) else str(error),
        )


def download_media(client, item):
    for delay in (0, 2, 8):
        if delay:
            time.sleep(delay)
        failure = download_once(client, item)
        if not failure or failure[2] in {"HTTP 404", "HTTP 410", "Недопустимый адрес вложения"}:
            break
    return failure


def normalize(kim, source, cache, *, account_conditions=False):
    if str(source.get("kim")) != str(kim):
        raise ValueError("Источник не вернул запрошенный КИМ")
    if source.get("oneAttempt") or (source.get("authRequired") and not account_conditions):
        raise ValueError("Для импорта нужен открытый вариант без ограничений")
    positions = source["tasks"]
    if not positions:
        raise ValueError("Пустой вариант")

    tasks = []
    keys = []
    bank.resources.clear()
    bank.formulae.clear()
    for task in positions:
        # task.hide governs the separate task-bank listing. The exam controls
        # its own answer visibility through hideAnswer.
        key = None if account_conditions or source.get("hideAnswer") else task.get("key")
        table = task.get("table") or {}
        rows, columns = int(table.get("rows", 1)), int(table.get("cols", 1))
        if min(rows, columns) < 1:
            raise ValueError(f"Некорректная таблица у задания № {task['number']}")
        tasks.append(
            {
                "number": int(task["number"]),
                "sourceId": task["taskId"],
                "html": bank.clean(task["text"]),
                "rows": rows,
                "columns": columns,
                "files": [
                    {"name": f["name"], "url": bank.resource(f["url"], f["name"])}
                    for f in task.get("files") or []
                ],
            }
        )
        keys.append(key.replace(r"\n", "\n").strip() if isinstance(key, str) else None)

    if bank.formulae:
        rendered = json.loads(
            subprocess.check_output(
                [
                    "node",
                    "-e",
                    """const k=require('katex'), fs=require('fs');
            const f=JSON.parse(fs.readFileSync(0,'utf8'));
            for(const id in f) f[id]=k.renderToString(f[id],{output:'mathml',trust:false});
            process.stdout.write(JSON.stringify(f));""",
                ],
                input=bank.packed(bank.formulae),
            )
        )
        for task in tasks:
            task["html"] = re.sub(
                r'<sfc-formula key="([0-9a-f]+)"></sfc-formula>',
                lambda m: rendered[m[1]],
                task["html"],
            )

    unavailable = {}
    failures = Counter()
    with (
        httpx.Client(timeout=httpx.Timeout(60, connect=10)) as client,
        ThreadPoolExecutor(max_workers=4) as pool,
    ):
        for failure in pool.map(lambda item: download_media(client, item), bank.resources.items()):
            if failure:
                name, url, reason = failure
                unavailable["/task-bank/media/" + name] = url
                failures[f"{urlsplit(url).hostname} | {reason}"] += 1

    # A replacement at the same upstream URL must not alter an older snapshot.
    urls = unavailable.copy()
    for asset in (bank.PUBLIC / "media").iterdir():
        with asset.open("rb") as stream:
            digest = sha256()
            for chunk in iter(lambda: stream.read(1024 * 1024), b""):
                digest.update(chunk)
        name = digest.hexdigest() + asset.suffix
        os.replace(asset, cache / "media" / name)
        urls["/task-bank/media/" + asset.name] = "/task-bank/media/" + name
    for task in tasks:
        task["html"] = re.sub(
            r'(?<=src=")/task-bank/media/[0-9a-f]{64}\.[a-z0-9]+',
            lambda m: urls[m[0]],
            task["html"],
        )
        for attachment in task["files"]:
            attachment["url"] = urls[attachment["url"]]

    material = {
        "kim": kim,
        "title": source.get("description") or f"КИМ {kim}",
        "tasks": tasks,
        "keys": keys,
    }
    if unavailable:
        material["unavailableMedia"] = list(unavailable.values())
    snapshot = bank.packed(material)
    target = cache / "exam.json"
    bank.atomic(target, snapshot)
    return target, failures
