"""Извлечение ответов из сводных html-файлов номера (`№N_…ДЗ….html`).

Эти файлы — интерактивные просмотрщики задач, и правильные ответы зашиты в них
машиночитаемо (клиентская проверка ввода). Два механизма:

  * `data-answer="…"` на карточках — большинство номеров. Значение:
      «256»            одно число
      «10738|30730»    несколько значений через `|` (напр. №27, №17-типа)
  * `ANSWERS = {…}`   — №25: таблица пар «ввод → строки ответа».

Скрипт собирает из всех html единый БАНК ОТВЕТОВ (source-файл + порядковый номер
+ ответ + тип), не привязывая жёстко к подномеру/грани папки: сопоставление
подтвердим при заведении БД (ответы всё равно правятся в БД позже). КР идут pdf с
ответами-картинками — сюда не попадают.

    python extract_answers.py --html ./html --out ./out
"""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

_ANSWERS_RE = re.compile(r"ANSWERS\s*=\s*")
_DATA_ANSWER_RE = re.compile(r'data-answer="([^"]*)"')
_NUM_RE = re.compile(r"№?(\d+)")


def _answers_object(raw: str) -> dict[str, object] | None:
    """Достаёт JS-объект `ANSWERS = {…}` балансировкой скобок (№25, таблицы)."""
    m = _ANSWERS_RE.search(raw)
    if not m:
        return None
    depth, start = 0, None
    for j in range(m.end(), len(raw)):
        ch = raw[j]
        if ch == "{":
            start = j if start is None else start
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0 and start is not None:
                try:
                    return json.loads(raw[start : j + 1])
                except json.JSONDecodeError:
                    return None
    return None


def _typed(value: str) -> tuple[str, object]:
    """Нормализует значение `data-answer` в (тип, значение)."""
    parts = [p.strip() for p in value.split("|") if p.strip()]
    if len(parts) > 1:
        return "multi", parts
    return "single", value.strip()


def extract_file(path: Path) -> list[dict[str, object]]:
    raw = path.read_text(encoding="utf-8", errors="ignore")
    num_m = _NUM_RE.match(path.name)
    number = num_m.group(1) if num_m else None
    rows: list[dict[str, object]] = []

    table = _answers_object(raw)
    if table is not None:
        for task, value in table.items():
            rows.append({"file": path.name, "number": number, "index": int(task),
                         "type": "table", "answer": value})
        return rows

    # Иначе ответы в data-answer в порядке карточек = порядок подномеров.
    for i, value in enumerate(_DATA_ANSWER_RE.findall(raw), start=1):
        atype, answer = _typed(value)
        rows.append({"file": path.name, "number": number, "index": i,
                     "type": atype, "answer": answer})
    return rows


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--html", required=True, type=Path, help="папка со сводными html")
    ap.add_argument("--out", type=Path, default=Path("out"))
    args = ap.parse_args()

    files = sorted(p for p in args.html.rglob("*.html") if p.is_file())
    all_rows: list[dict[str, object]] = []
    per_file: list[tuple[str, int, str]] = []
    for path in files:
        rows = extract_file(path)
        all_rows.extend(rows)
        kind = "table" if rows and rows[0]["type"] == "table" else "data-answer" if rows else "—"
        per_file.append((path.name, len(rows), kind))

    args.out.mkdir(parents=True, exist_ok=True)
    with (args.out / "answers_from_html.jsonl").open("w", encoding="utf-8") as f:
        for r in all_rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")

    print(f"html-файлов: {len(files)}, ответов извлечено: {len(all_rows)}")
    print(f"банк ответов: {args.out/'answers_from_html.jsonl'}\n")
    empty = [name for name, n, _ in per_file if n == 0]
    for name, n, kind in per_file:
        if n:
            print(f"  {name:34} {n:4}  ({kind})")
    if empty:
        print(f"\nбез ответов ({len(empty)}, вероятно КР-pdf рядом или иной формат):")
        for name in empty:
            print(f"  {name}")


if __name__ == "__main__":
    main()
