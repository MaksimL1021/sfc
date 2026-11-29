"""Run the standalone preview on http://127.0.0.1:8741."""
from hashlib import sha256
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
snapshot = (ROOT / "cache/exam.json").read_bytes()
exam = json.loads(snapshot)
version = sha256(snapshot).hexdigest()[:16]


# Conversion used by KompEGE for this particular KIM.
SECONDARY = [0, 7, 14, 20, 27, 34, 40, 43, 46, 48, 51, 54, 56, 59, 62,
             64, 67, 70, 72, 75, 78, 80, 83, 85, 88, 90, 93, 95, 98, 100]


def grade(task, answer, key):
    number = int(task["number"])
    maximum = 2 if number in (26, 27) else 1
    points = 0
    if answer.strip().casefold() == key.strip().casefold():
        points = maximum
    elif number == 26:
        actual = (answer.split(" ") + [""])[:2]
        expected = key.split()
        if any(a == b for a, b in zip(actual, expected)) or actual == expected[::-1]:
            points = 1
    elif number == 27:
        # Keep empty cells in their original positions, including a missing first row.
        rows = [line.split(" ") for line in answer.splitlines()]
        matches = sum(
            r < len(rows) and c < len(rows[r]) and rows[r][c] == value
            for r, line in enumerate(key.splitlines())
            for c, value in enumerate(line.split())
        )
        points = int(matches >= 2)
    return {"points": points, "max": maximum, "key": key}


class Preview(BaseHTTPRequestHandler):
    def send_data(self, body, mime):
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Security-Policy", "default-src 'self'; object-src 'none'; frame-ancestors 'none'")
        self.end_headers()
        self.wfile.write(body)

    def json(self, data):
        self.send_data(json.dumps(data, ensure_ascii=False).encode(), "application/json")

    def do_GET(self):
        if self.path == "/exam":
            return self.json({"tasks": exam["tasks"], "version": version})
        if self.path == "/":
            path = ROOT / "index.html"
        elif self.path in ("/app.js", "/preview.css"):
            filename = "app.js" if self.path == "/app.js" else "app.css"
            path = ROOT / "cache" / filename
        elif re.fullmatch(r"/task-bank/media/[0-9a-f]{64}\.[a-z0-9]+", self.path):
            path = ROOT / "cache/media" / self.path.split("/")[-1]
        else:
            return self.send_error(404)
        if not path.is_file():
            return self.send_error(404)
        self.send_data(path.read_bytes(), mimetypes.guess_type(path)[0] or "application/octet-stream")

    def do_POST(self):
        if self.path != "/grade":
            return self.send_error(404)
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 500000:
                raise ValueError()
            payload = json.loads(self.rfile.read(size))
            answers = payload["answers"]
            if payload["version"] != version or not isinstance(answers, list) or len(answers) != len(exam["keys"]) or not all(isinstance(a, str) for a in answers):
                raise ValueError()
        except (ValueError, KeyError, TypeError):
            return self.send_error(400)
        rows = [grade(task, answer, key) for task, answer, key in
                zip(exam["tasks"], answers, exam["keys"])]
        total = sum(row["points"] for row in rows)
        self.json({"rows": rows, "primary": total, "secondary": SECONDARY[total]})


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 8741), Preview).serve_forever()
