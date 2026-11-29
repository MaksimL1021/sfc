import json
from copy import deepcopy

import pytest
from app import publish_variant


def test_revision_identity_and_shared_condition(tmp_path, monkeypatch):
    monkeypatch.setattr(publish_variant, "get_settings", lambda: None)
    tasks = [
        {
            "number": n,
            "sourceId": 19 if n in (20, 21) else n,
            "rows": 1,
            "columns": 1,
            "html": f"<p>{n}</p>",
            "files": [],
        }
        for n in range(1, 28)
    ]
    tasks[25]["columns"] = 2
    tasks[26].update(rows=2, columns=2)
    exam = {"kim": 123, "tasks": tasks, "keys": ["1"] * 25 + ["1 2", "1 2\n3 4"]}
    original, _ = publish_variant.prepare(exam, tmp_path)
    assert len({r[0] for r in original}) == 27
    edited = deepcopy(exam)
    edited["tasks"][18]["html"] = "<p>Другое условие игры</p>"
    updated, _ = publish_variant.prepare(edited, tmp_path)
    assert [n for n, (a, b) in enumerate(zip(original, updated, strict=True), 1) if a != b] == [
        19,
        20,
        21,
    ]
    assert updated[19][1]["context"]["html"] == edited["tasks"][18]["html"]
    edited["keys"][26] = "10 11"
    with pytest.raises(ValueError, match="частичного балла"):
        publish_variant.prepare(edited, tmp_path)


def test_evening_boundary_uses_moscow_calendar():
    from datetime import datetime

    from app.daily_import import MOSCOW, schedule

    before = datetime(2026, 12, 1, 19, 59, tzinfo=MOSCOW)
    at_start = before.replace(hour=20, minute=0)
    assert schedule(before) == ("2026-11-30", at_start)
    assert schedule(at_start) == ("2026-12-01", at_start.replace(day=2))


def test_bank_visibility_and_variant_answer_visibility_are_independent(tmp_path, monkeypatch):
    from app import variant_source

    monkeypatch.setattr(variant_source.bank, "PUBLIC", tmp_path / "stage")
    (tmp_path / "stage/media").mkdir(parents=True)
    (tmp_path / "media").mkdir()
    exam = {
        "kim": 7,
        "tasks": [{"text": "<p>условие</p>", "number": 1, "taskId": 5, "hide": True, "key": "5"}],
    }
    for hidden, expected in [(False, "5"), (True, None)]:
        snapshot, _ = variant_source.normalize(7, dict(exam, hideAnswer=hidden), tmp_path)
        assert json.loads(snapshot.read_bytes())["keys"] == [expected]
