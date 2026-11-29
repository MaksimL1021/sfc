"""Run one existing sync at 20:00 Moscow time, including a missed evening after restart."""

import argparse
import subprocess
import sys
import time
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

MOSCOW = ZoneInfo("Europe/Moscow")
MODULES = {"variants": "app.import_variants", "bank": "app.sync_bank"}


def schedule(now):
    evening = now.replace(hour=20, minute=0, second=0, microsecond=0)
    if now < evening:
        evening -= timedelta(days=1)
    return evening.date().isoformat(), evening + timedelta(days=1)


def run(job, state_dir):
    state_dir.mkdir(parents=True, exist_ok=True)
    marker = state_dir / f"last-{job}-import"
    while True:
        now = datetime.now(MOSCOW)
        slot, next_run = schedule(now)
        if job == "variants":
            # Reprocess the current slot after changes to the exam normalization format.
            slot += "/v2"
        if not marker.exists() or marker.read_text() != slot:
            result = subprocess.run([sys.executable, "-m", MODULES[job]])
            if result.returncode:
                time.sleep(900)
                continue
            tmp = marker.with_suffix(".tmp")
            tmp.write_text(slot)
            tmp.replace(marker)
        time.sleep(max(1, (next_run - datetime.now(MOSCOW)).total_seconds()))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("job", choices=MODULES)
    parser.add_argument("state_dir", type=Path)
    args = parser.parse_args()
    run(args.job, args.state_dir)
