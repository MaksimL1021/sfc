"""Миграция заданий курса из локальной выгрузки Google Drive в S3-бакет.

Поток: `rclone` синкает папку курса локально → этот скрипт разбирает имена
(см. classify.py), пишет обзорный отчёт + манифест и заливает в бакет то, что
разобрано однозначно (задачи с ответом в имени). Ответ идёт ТОЛЬКО в манифест;
в ключ объекта он не попадает (иначе ученик прочитает ответ прямо из ссылки).

Конфиг берётся из окружения (те же S3_* из .env, что и у сервисов) — в проде
меняются только они, код не трогается:
    S3_ENDPOINT S3_ACCESS_KEY S3_SECRET_KEY S3_BUCKET S3_REGION S3_SECURE

Примеры:
    python migrate.py --root ./staging --dry-run          # разбор + отчёт, без заливки
    python migrate.py --root ./staging --upload           # залить известные задачи
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import sys
from collections import Counter
from pathlib import Path

import boto3
from botocore.client import Config
from botocore.exceptions import ClientError

from classify import Record, classify

# Картинки задач, которые заливаем в бакет. Ответ для этого не нужен (в ключ он не
# идёт), поэтому льём и задачи без ответа в имени — сам ответ дополним в манифесте
# позже. Приложения и доки-ответы сюда НЕ входят.
UPLOADABLE = {"task", "task_no_answer", "task_multipage"}

# Записи, для которых у нас НЕТ ответа (его надо доставать из доков «Ответы_…» или
# получить от автора). Идут в отдельный список answers_needed.csv на заполнение.
NEED_ANSWER = {"task_no_answer", "task_multipage"}


def _env(name: str, default: str | None = None) -> str:
    val = os.environ.get(name, default)
    if val is None:
        sys.exit(f"нет обязательной переменной окружения {name}")
    return val


def s3_client():  # type: ignore[no-untyped-def]
    return boto3.client(
        "s3",
        endpoint_url=_env("S3_ENDPOINT"),
        aws_access_key_id=_env("S3_ACCESS_KEY"),
        aws_secret_access_key=_env("S3_SECRET_KEY"),
        region_name=os.environ.get("S3_REGION", "us-east-1"),
        use_ssl=os.environ.get("S3_SECURE", "false").lower() == "true",
        config=Config(signature_version="s3v4"),
    )


def ensure_bucket(client, bucket: str) -> None:  # type: ignore[no-untyped-def]
    try:
        client.head_bucket(Bucket=bucket)
    except ClientError:
        client.create_bucket(Bucket=bucket)
        print(f"создан бакет {bucket}")


def scan(root: Path) -> list[tuple[Record, Path]]:
    """Обходит выгрузку, возвращает (разбор, абсолютный путь) для каждого файла."""
    out: list[tuple[Record, Path]] = []
    for path in sorted(root.rglob("*")):
        if path.is_file():
            out.append((classify(path.relative_to(root).as_posix()), path))
    return out


def find_collisions(records: list[Record]) -> dict[str, list[str]]:
    """Задачи, чьи ключи совпали (один номер+грань+подномер у разных файлов)."""
    by_key: dict[str, list[str]] = {}
    for r in records:
        if r.kind in UPLOADABLE and r.key:
            by_key.setdefault(r.key, []).append(r.relpath)
    return {k: v for k, v in by_key.items() if len(v) > 1}


def write_manifest(records: list[Record], out_dir: Path) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    cols = ["kind", "number", "gran_raw", "gran_slug", "subnumber", "part",
            "answer", "key", "relpath", "note"]
    with (out_dir / "manifest.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(cols)
        for r in records:
            w.writerow([getattr(r, c) if getattr(r, c) is not None else "" for c in cols])
    with (out_dir / "manifest.jsonl").open("w", encoding="utf-8") as f:
        for r in records:
            f.write(json.dumps(r.__dict__, ensure_ascii=False) + "\n")
    print(f"манифест: {out_dir/'manifest.csv'} и manifest.jsonl")


def write_answers_needed(records: list[Record], out_dir: Path) -> int:
    """Список задач без известного ответа — по одной строке на задачу (страницы
    многостраничных схлопнуты), с пустым столбцом `answer` под заполнение автором."""
    seen: dict[tuple[str | None, str | None, int | None], Record] = {}
    for r in records:
        if r.kind in NEED_ANSWER:
            seen.setdefault((r.number, r.gran_slug, r.subnumber), r)
    rows = sorted(seen.values(), key=lambda r: (_num_key(r.number or "0"), r.gran_slug or "", r.subnumber or 0))
    with (out_dir / "answers_needed.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["number", "gran", "subnumber", "answer", "key", "example_file"])
        for r in rows:
            w.writerow([r.number, r.gran_raw, r.subnumber, "", r.key, r.relpath])
    print(f"нужны ответы: {out_dir/'answers_needed.csv'} ({len(rows)} задач)")
    return len(rows)


def print_report(records: list[Record], collisions: dict[str, list[str]]) -> None:
    kinds = Counter(r.kind for r in records)
    print("\n=== Разбор выгрузки ===")
    print(f"всего файлов: {len(records)}")
    for kind, n in kinds.most_common():
        mark = "  ← льём сейчас" if kind in UPLOADABLE else ""
        print(f"  {kind:16} {n:5}{mark}")
    tasks = [r for r in records if r.kind == "task"]
    numbers = sorted({r.number for r in tasks if r.number}, key=_num_key)
    print(f"\nномеров с готовыми задачами: {len(numbers)} → {', '.join(numbers)}")
    if collisions:
        print(f"\n!!! КОЛЛИЗИИ КЛЮЧЕЙ ({len(collisions)}): разные файлы дают один ключ")
        for key, paths in list(collisions.items())[:20]:
            print(f"  {key}")
            for p in paths:
                print(f"      {p}")
    weird = [r for r in tasks if not r.answer or " " in (r.answer or "") or "-" in (r.answer or "")]
    if weird:
        print(f"\nответы на проверку (пусто/пробел/дефис): {len(weird)}, напр.:")
        for r in weird[:15]:
            print(f"  {r.answer!r:12} ← {r.relpath}")


def _num_key(n: str) -> tuple[int, int]:
    a, _, b = n.partition("-")
    return (int(a), int(b) if b else 0)


def upload(records: list[Record], root: Path, bucket: str) -> None:
    client = s3_client()
    ensure_bucket(client, bucket)
    todo = [r for r in records if r.kind in UPLOADABLE and r.key]
    done = skipped = 0
    for r in todo:
        try:
            client.head_object(Bucket=bucket, Key=r.key)
            skipped += 1
            continue
        except ClientError:
            pass
        client.upload_file(
            str(root / r.relpath), bucket, r.key,
            ExtraArgs={"ContentType": "image/png"},
        )
        done += 1
        if done % 100 == 0:
            print(f"  залито {done}…")
    print(f"\nзалито: {done}, пропущено (уже были): {skipped}, всего задач: {len(todo)}")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--root", required=True, type=Path, help="локальная папка курса (rclone-выгрузка)")
    ap.add_argument("--out", type=Path, default=Path("out"), help="куда писать манифест")
    ap.add_argument("--dry-run", action="store_true", help="только разбор и отчёт")
    ap.add_argument("--upload", action="store_true", help="залить известные задачи в S3")
    args = ap.parse_args()

    if not args.root.is_dir():
        sys.exit(f"нет папки {args.root}")

    pairs = scan(args.root)
    records = [r for r, _ in pairs]
    collisions = find_collisions(records)

    write_manifest(records, args.out)
    write_answers_needed(records, args.out)
    print_report(records, collisions)

    if args.upload:
        if collisions:
            sys.exit("\nесть коллизии ключей — сначала разбери их, заливка отменена")
        upload(records, args.root, _env("S3_BUCKET"))
    elif not args.dry_run:
        print("\n(ни --dry-run, ни --upload: сделан только манифест; добавь --upload чтобы залить)")


if __name__ == "__main__":
    main()
