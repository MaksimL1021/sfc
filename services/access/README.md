# access service

Authority on course entitlements. Owns the `access_grants` table
(`user_id`, `course_id`, `access_until`).

## Endpoints

- `GET /access/me` — the current user's access grants (Bearer access token).
- `POST /access/grant` — **internal** (payment → access), guarded by the
  `X-Internal-Token` header. `full` grants access to the course close date;
  `installment` extends by one month from the later of today / current expiry,
  capped at the close date.

## Local dev

```bash
pip install -e shared/schemas -e "services/access[dev]"
set -a; source .env; set +a
cd services/access && alembic upgrade head && uvicorn app.main:app --reload --port 8004   # docs: http://localhost:8004/docs
```

Uses its own Alembic bookkeeping table (`alembic_version_access`) on the shared
infra database.
