# course service

Read-only commercial catalogue. Owns the `courses` table (id / title / price /
monthly price / status / close date). Editorial content (descriptions, benefits,
artwork) lives in the frontend, keyed by the same course id.

## Endpoints

- `GET /courses` — the whole catalogue.
- `GET /courses/{id}` — one course (404 if unknown).

## Local dev

```bash
pip install -e shared/schemas -e "services/course[dev]"
set -a; source .env; set +a
cd services/course && alembic upgrade head && uvicorn app.main:app --reload --port 8003   # docs: http://localhost:8003/docs
```

Migrations own their own Alembic bookkeeping table (`alembic_version_course`) so
the service can share the infra database with auth/user/payment/access.
