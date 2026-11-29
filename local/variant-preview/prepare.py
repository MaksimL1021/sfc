"""Prepare one local exam using the course bank's normalization pipeline."""
import json
import os
from pathlib import Path
import re
import subprocess
import sys

HERE = Path(__file__).resolve().parent
CACHE = HERE / "cache"
os.environ["BANK_CACHE"] = str(CACHE)
sys.path.insert(0, str(HERE.parents[1] / "services/content"))
from app import bank_source as bank

KIM = 25135392
source = json.loads(subprocess.check_output([
    "curl", "-fsSL", "--max-time", "30", f"{bank.BASE}/api/v1/variant/kim/{KIM}"
]))
assert not any(source.get(field) for field in ("hideAnswer", "oneAttempt", "authRequired"))
assert [int(t["number"]) for t in source["tasks"]] == list(range(1, 28))
(CACHE / "media").mkdir(parents=True, exist_ok=True)
tasks = []
keys = []
for task in source["tasks"]:
    body = bank.clean(task["text"])
    files = [
        {"name": f["name"], "url": bank.resource(f["url"], f["name"])}
        for f in task.get("files") or []
    ]
    tasks.append(dict(number=task["number"], sourceId=task["taskId"], html=body, files=files,
                      rows=(task.get("table") or {}).get("rows", 1),
                      columns=(task.get("table") or {}).get("cols", 1)))
    keys.append(task["key"].replace(r"\n", "\n").strip())

if bank.formulae:
    rendered = json.loads(subprocess.check_output(
        ["node", "-e", """const k=require('katex'), fs=require('fs');
        const f=JSON.parse(fs.readFileSync(0,'utf8'));
        for(const id in f) f[id]=k.renderToString(f[id],{output:'mathml',trust:false});
        process.stdout.write(JSON.stringify(f));"""], input=bank.packed(bank.formulae)))
    for task in tasks:
        task["html"] = re.sub(r'<sfc-formula key="([0-9a-f]+)"></sfc-formula>',
                              lambda m: rendered[m[1]], task["html"])
for item in bank.resources.items():
    failure = bank.download(item)
    if failure:
        raise RuntimeError(failure)
bank.atomic(CACHE / "exam.json", bank.packed({"tasks": tasks, "keys": keys}))
print(f"{len(tasks)} positions ready")
