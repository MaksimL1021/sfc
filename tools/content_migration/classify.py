"""Чистый парсер путей выгрузки заданий с Google Drive (без IO, тестируемо).

Источник (см. память проекта): папка «ЕГЭ ИНФ КР／ДЗ» → «номер N» → грань →
PNG на задачу. Имя PNG кодирует номер/подномер/ответ, но НЕ единообразно:

    1-1 57.png      номер 1, подномер 1, ответ 57   (разделитель — пробел)
    23-5_361.png    номер 23, подномер 5, ответ 361  (разделитель — подчёркивание)
    27-3-8.png      номер 27, подномер 3, страница 8 (многостраничное, без ответа)
    27-10.png       номер 27, подномер 10, без ответа в имени

`classify()` разбирает относительный путь файла и возвращает {@link Record} с
разобранными полями и `kind` — что это за файл. Семантику грани (кр/дз/…) тут НЕ
канонизируем: имена граней в источнике вразнобой (`кр`, `кр1`, `Сплиты_дз`,
`(новый)`, с пробелами и разным регистром), их привязка к kr/dz/repeat/new
решается позже. Здесь грань только нормализуется в стабильный слаг для ключа.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

# «номер 1», «номер 19-21» (19-21 — одна папка, как карточка в приложении).
_NUMBER_RE = re.compile(r"^номер\s+(\d+(?:-\d+)?)\s*$", re.IGNORECASE)

# Паттерны имени PNG. Порядок важен, разделитель различает случаи:
#   пробел / подчёркивание перед хвостом → это ОТВЕТ;
#   третья группа через дефис → номер СТРАНИЦЫ (многостраничное задание, ответа нет).
_PNG_SPACE = re.compile(r"^(\d+)-(\d+)\s+(.+?)\s*\.png$", re.IGNORECASE)
_PNG_UNDERSCORE = re.compile(r"^(\d+)-(\d+)_(.+?)\s*\.png$", re.IGNORECASE)
_PNG_MULTIPAGE = re.compile(r"^(\d+)-(\d+)-(\d+)\s*\.png$", re.IGNORECASE)
_PNG_NOANSWER = re.compile(r"^(\d+)-(\d+)\s*\.png$", re.IGNORECASE)


@dataclass(frozen=True)
class Record:
    """Разобранный файл выгрузки."""

    relpath: str
    kind: str
    number: str | None = None  # id номера-папки: «1», «19-21»
    gran_raw: str | None = None  # имя папки грани как в источнике
    gran_slug: str | None = None  # нормализованный слаг грани для ключа
    subnumber: int | None = None  # подномер задачи
    part: int | None = None  # страница многостраничного задания
    answer: str | None = None  # ответ (только если есть в имени); в ключ НЕ идёт
    key: str | None = None  # ключ объекта в бакете (без ответа)
    note: str = ""  # пояснение для человека при разборе отчёта


def gran_slug(gran_raw: str) -> str:
    """Нормализует имя грани в стабильный слаг: схлопывает регистр и пробелы, так
    `Повторение 1`, `повторение 1`, `повторение 1 ` дают один слаг (в источнике
    эти варианты встречаются вперемешку). Кириллицу оставляем: ключи UTF-8, ссылки
    подписываются на сервере, руками их не набирают."""
    return re.sub(r"\s+", "_", gran_raw.strip().lower())


def _is_attachment(rest: list[str]) -> bool:
    """Файл лежит в подпапке `файлы`/`Файлы`/`файлы к дз` внутри грани → приложение."""
    return any(part.strip().lower().startswith("файл") for part in rest[:-1])


def classify(relpath: str) -> Record:
    """Разбирает путь файла ОТНОСИТЕЛЬНО корня курса (папки «ЕГЭ ИНФ КР／ДЗ»)."""
    parts = [p for p in relpath.split("/") if p]
    basename = parts[-1] if parts else relpath
    low = basename.lower()

    # Файл в корне курса (напр. «Структура ЕГЭ ИНФ.docx»).
    if len(parts) <= 1:
        return Record(relpath, kind="course_doc" if low.endswith(".docx") else "other")

    m = _NUMBER_RE.match(parts[0])
    if not m:
        return Record(relpath, kind="unknown_number", note=f"верхняя папка не «номер N»: {parts[0]}")
    number = m.group(1)

    # Файл прямо в папке номера (сводные №N_КР.pdf / №N_ДЗ.html).
    if len(parts) == 2:
        kind = "compiled" if low.endswith((".pdf", ".html", ".htm")) else "number_file"
        return Record(relpath, kind=kind, number=number)

    gran_raw = parts[1]
    slug = gran_slug(gran_raw)
    rest = parts[2:]  # путь ниже грани, включая basename

    if "ответ" in low:
        return Record(relpath, kind="answers_doc", number=number, gran_raw=gran_raw, gran_slug=slug)
    if _is_attachment(rest):
        return Record(relpath, kind="attachment", number=number, gran_raw=gran_raw, gran_slug=slug)
    if not low.endswith(".png"):
        return Record(relpath, kind="other_file", number=number, gran_raw=gran_raw, gran_slug=slug)

    # PNG вложен глубже грани (не в подпапке «файлы») — нетипично, на разбор.
    if len(rest) != 1:
        return Record(
            relpath, kind="png_nested", number=number, gran_raw=gran_raw, gran_slug=slug,
            note=f"PNG глубже грани: {'/'.join(rest)}",
        )

    def _key(sub: int, part: int | None = None) -> str:
        stem = f"{sub}" if part is None else f"{sub}-{part}"
        return f"numbers/{number}/{slug}/{stem}.png"

    # Составной номер (19-21): имя вида «19-21-<подном>[ _<ответ>].png». Обычные
    # паттерны сюда не годятся (в номере уже есть дефис), поэтому срезаем префикс
    # номера и разбираем хвост. Ответ бывает структурным («4___7_13___10»: `___`
    # разделяет сцепленные задания 19/20/21) — храним строкой как есть.
    if "-" in number:
        stem = basename[:-4] if low.endswith(".png") else basename
        prefix = f"{number}-"
        if stem.startswith(prefix):
            if mm := re.match(r"^(\d+)(?:[ _](.+))?$", stem[len(prefix):]):
                sub = int(mm.group(1))
                answer = mm.group(2).strip() if mm.group(2) else None
                return Record(
                    relpath, kind="task" if answer else "task_no_answer",
                    number=number, gran_raw=gran_raw, gran_slug=slug,
                    subnumber=sub, answer=answer, key=_key(sub),
                )
        return Record(
            relpath, kind="png_unparsed", number=number, gran_raw=gran_raw, gran_slug=slug,
            note=f"составной номер, имя не по паттерну: {basename}",
        )

    if (mm := _PNG_SPACE.match(basename)) or (mm := _PNG_UNDERSCORE.match(basename)):
        sub = int(mm.group(2))
        answer = mm.group(3).strip()
        return Record(
            relpath, kind="task", number=number, gran_raw=gran_raw, gran_slug=slug,
            subnumber=sub, answer=answer, key=_key(sub),
        )
    if mm := _PNG_MULTIPAGE.match(basename):
        sub, part = int(mm.group(2)), int(mm.group(3))
        return Record(
            relpath, kind="task_multipage", number=number, gran_raw=gran_raw, gran_slug=slug,
            subnumber=sub, part=part, key=_key(sub, part),
        )
    if mm := _PNG_NOANSWER.match(basename):
        sub = int(mm.group(2))
        return Record(
            relpath, kind="task_no_answer", number=number, gran_raw=gran_raw, gran_slug=slug,
            subnumber=sub, key=_key(sub),
        )
    return Record(
        relpath, kind="png_unparsed", number=number, gran_raw=gran_raw, gran_slug=slug,
        note=f"имя PNG не по паттерну: {basename}",
    )
