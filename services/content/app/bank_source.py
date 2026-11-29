"""Download and normalize the Kompege feeds in the sync worker only."""

import base64
import hashlib
import json
import os
import re
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin, urlsplit

from lxml import etree, html

PUBLIC = Path(os.getenv("BANK_CACHE", "/var/cache/task-bank"))
BASE = "https://kompege.ru"
# Hosts of the file store and inline illustrations used by the upstream feeds.
MEDIA_HOSTS = {
    "kompege.ru",
    "www.kompege.ru",
    "kpolyakov.spb.ru",
    "ucarecdn.com",
    "sun9-40.userapi.com",
}
TAGS = {
    "p",
    "br",
    "strong",
    "em",
    "b",
    "i",
    "u",
    "sup",
    "sub",
    "pre",
    "code",
    "table",
    "tbody",
    "thead",
    "tr",
    "td",
    "th",
    "col",
    "colgroup",
    "li",
    "ol",
    "ul",
    "blockquote",
    "span",
    "div",
    "math",
    "semantics",
    "mrow",
    "msub",
    "mi",
    "mn",
    "mo",
    "mtext",
    "annotation",
}
FORMULA = re.compile(r"\\\((.+?)\\\)|\\\[(.+?)\\\]", re.S)
IMAGES = {"image/png": "png", "image/jpeg": "jpg", "image/gif": "gif", "image/webp": "webp"}
formulae = {}
resources = {}


class CatalogRejected(ValueError):
    """An incomplete or anomalous feed cannot replace a published catalog."""


def atomic(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
        tmp.write(data)
        os.fchmod(tmp.fileno(), 0o644)
    os.replace(tmp.name, path)


def packed(data):
    return json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode()


def resource(url, filename=None):
    if url.startswith("data:"):
        header, encoded = url.split(",", 1)
        suffix = IMAGES[header.split(";")[0][5:].lower()]
        data = base64.b64decode(encoded)
        name = hashlib.sha256(data).hexdigest() + "." + suffix
        if not (PUBLIC / "media" / name).exists():
            atomic(PUBLIC / "media" / name, data)
    else:
        url = urljoin(BASE, url)
        parts = urlsplit(url)
        if parts.scheme != "https" or parts.hostname not in MEDIA_HOSTS:
            raise ValueError("Invalid media URL: " + url)
        suffix = Path(filename or parts.path).suffix.lower()
        if filename:
            if suffix not in {
                ".txt",
                ".csv",
                ".xls",
                ".xlsx",
                ".ods",
                ".doc",
                ".docx",
                ".odt",
                ".rtf",
                ".pdf",
                ".zip",
            }:
                suffix = ".bin"
        elif suffix not in {".png", ".jpg", ".jpeg", ".gif", ".webp"}:
            suffix = ".img"
        name = hashlib.sha256(url.encode()).hexdigest() + suffix
        resources[name] = url
    return "/task-bank/media/" + name


def clean(source):
    tree = html.fragment_fromstring(source or "", create_parent="div")
    for el in list(tree.iterdescendants()):
        tag = el.tag
        if not isinstance(tag, str) or tag in {"script", "style", "iframe"}:
            etree.strip_elements(el.getparent(), tag, with_tail=False)
            continue
        attrs = dict(el.attrib)
        el.attrib.clear()
        if tag == "img":
            if not attrs.get("src"):
                el.drop_tree()
                continue
            el.set("src", resource(attrs["src"]))
            el.set("alt", attrs.get("alt") or "Иллюстрация к условию")
            el.set("loading", "lazy")
            for dimension in ("width", "height"):
                pixels = re.fullmatch(r"([1-9][0-9]{0,3})(?:px)?", attrs.get(dimension, "").strip())
                if pixels:
                    el.set(dimension, pixels[1])
            if attrs.get("align", "").lower() == "middle":
                el.set("align", "middle")
        elif tag not in TAGS:
            el.drop_tag()
        elif tag in {"td", "th"}:
            for key in ("rowspan", "colspan"):
                if attrs.get(key, "").isdigit():
                    el.set(key, attrs[key])
        elif tag == "span" and "ql-formula" in attrs.get("class", "") and attrs.get("data-value"):
            el.clear(keep_tail=True)
            el.text = r"\(" + attrs["data-value"] + r"\)"

    # Insert dedicated elements so formulas can only produce markup in text nodes.
    for node in list(tree.iter()):
        for attr in ("text", "tail"):
            value = getattr(node, attr) or ""
            matches = list(FORMULA.finditer(value))
            if not matches:
                continue
            parent = node if attr == "text" else node.getparent()
            position = 0 if attr == "text" else parent.index(node) + 1
            setattr(node, attr, value[: matches[0].start()])
            for i, match in enumerate(matches):
                tex = match.group(1) or match.group(2)
                token = hashlib.sha256(tex.encode()).hexdigest()
                formulae[token] = tex
                marker = etree.Element("sfc-formula", key=token)
                end = matches[i + 1].start() if i + 1 < len(matches) else len(value)
                marker.tail = value[match.end() : end]
                parent.insert(position + i, marker)
    return html.tostring(tree, encoding="unicode")


def download(item, reuse=False):
    name, url = item
    path = PUBLIC / "media" / name
    if reuse and path.exists() and path.stat().st_size:
        path.chmod(0o644)
        return
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
        temp = Path(tmp.name)
    try:
        conditional = ["-z", str(path)] if path.exists() else []
        status = subprocess.check_output(
            [
                "curl",
                "-gfLsS",
                "--retry",
                "2",
                "--max-time",
                "120",
                *conditional,
                "--remote-time",
                "-w",
                "%{http_code}",
                "-o",
                str(temp),
                url,
            ]
        )
        if status == b"304" and path.exists():
            return
        if status != b"200":
            raise ValueError(f"Unexpected HTTP status {status!r}")
        with temp.open("rb") as stream:
            prefix = stream.read(80).lower().lstrip()
        if not prefix or prefix.startswith((b"<!doctype html", b"<html")):
            raise ValueError("Source returned an empty file or HTML")
        temp.chmod(0o644)
        os.replace(temp, path)
    except (ValueError, subprocess.CalledProcessError) as exc:
        return name, url, str(exc)
    finally:
        temp.unlink(missing_ok=True)


def build(feed_dir):
    formulae.clear()
    resources.clear()
    groups, seen, hidden = {}, set(), set()
    for number in range(1, 28):
        raw = (
            (feed_dir / f"{number}.json").read_bytes()
            if feed_dir
            else subprocess.check_output(
                [
                    "curl",
                    "-fsSL",
                    "--retry",
                    "2",
                    "--max-time",
                    "90",
                    f"{BASE}/api/v1/task/number/{number}",
                ]
            )
        )
        rows = json.loads(raw)
        if not isinstance(rows, list) or (number not in (20, 21) and not rows):
            raise CatalogRejected(f"Incomplete feed for {number}")
        for r in rows:
            if r["hide"]:
                hidden.add(r["taskId"])
                continue
            task_id = r["taskId"]
            if task_id in seen or type(task_id) is not int or r["number"] != number:
                raise ValueError(f"Unexpected or duplicate task {task_id}")
            seen.add(task_id)
            group = "19-21" if 19 <= number <= 21 else str(number)
            parts = [clean(r["text"])]
            answers = [r["key"]]
            if r["subTask"]:
                answers[0] = f"№{number}: {answers[0]}"
            for sub in r["subTask"]:
                parts.extend([f"<h3>Задание {int(sub['number'])}</h3>", clean(sub["text"])])
                answers.append(f"№{int(sub['number'])}: {sub['key']}")
            files = [{"name": f["name"], "url": resource(f["url"], f["name"])} for f in r["files"]]
            groups.setdefault(group, []).append(
                {
                    "sourceId": task_id,
                    "sourceLabel": (r.get("comment") or "").strip(),
                    "number": group,
                    "difficulty": r["difficulty"],
                    "created": r["createdAt"],
                    "html": "".join(parts),
                    "answer": " · ".join(answers).strip(),
                    "files": files,
                }
            )
    rendered = json.loads(
        subprocess.check_output(
            [
                "node",
                "-e",
                "const k=require('katex'), fs=require('fs'); const x=JSON.parse(fs.readFileSync(0,'utf8'));"
                "for(const key in x)x[key]=k.renderToString(x[key],{output:'mathml',trust:false,throwOnError:false,strict:'ignore'});"
                "process.stdout.write(JSON.stringify(x));",
            ],
            input=packed(formulae),
        )
    )
    (PUBLIC / "media").mkdir(parents=True, exist_ok=True)
    failures = {}
    with ThreadPoolExecutor(max_workers=6) as pool:
        results = pool.map(
            lambda item: download(item, reuse=feed_dir is not None), resources.items()
        )
        for failure in results:
            if failure:
                name, url, reason = failure
                failures[name] = url
                print(f"Could not mirror {url}: {reason}", flush=True)
    if failures:
        raise RuntimeError(
            f"{len(failures)} resources could not be mirrored. Catalog index was not updated."
        )
    tasks = []
    for group in groups.values():
        for task in group:
            task["html"] = re.sub(
                r'<sfc-formula key="([0-9a-f]{64})"></sfc-formula>',
                lambda match: rendered[match[1]],
                task["html"],
            )
            tasks.append(task)
    return tasks, hidden
