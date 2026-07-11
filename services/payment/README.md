# payment service

Course purchases + history. Owns the `payments` ledger. On launch the flow is a
dev **mock**: a created payment is immediately `paid` and access is granted.

## Endpoints

- `POST /payments` — buy or renew a course (Bearer access token). Body:
  `{course_id, kind}` where `kind` is `full` or `installment`. Validates against
  the course service, records the payment, then calls the access service to grant
  access.
- `GET /payments/me` — the current user's purchase history, newest first.

## Orchestration

`payment → course` (price + close date + status) and `payment → access` (grant,
via the shared `X-Internal-Token`). A failed grant rolls the payment back with
the request session, so there is never a paid purchase without access.

## Local dev

```bash
pip install -e shared/schemas -e "services/payment[dev]"
set -a; source .env; set +a
cd services/payment && alembic upgrade head && uvicorn app.main:app --reload
```

Uses its own Alembic bookkeeping table (`alembic_version_payment`) on the shared
infra database.
