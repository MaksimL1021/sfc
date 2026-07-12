# payment service

Course purchases + history. Owns the `payments` ledger. Payments run through
**T-Bank (Tinkoff) acquiring — SBP by QR**, in test mode on launch (test terminal,
no real money; prod = swap the terminal keys). SBP is **asynchronous**: a purchase
starts `pending`, the customer pays the QR, and the payment is confirmed out of
band by a webhook (or a status poll). Access is granted only once it settles.

## Endpoints

- `POST /payments` — start a purchase/renewal (Bearer token). Body `{course_id, kind}`
  (`kind` = `full` | `installment`). Validates the course, registers a `pending`
  payment with the acquirer and returns a `PaymentIntent` (id + SBP `qr_svg` +
  `payment_url`). **No access is granted here.**
- `GET /payments/{id}` — poll one of the caller's payments; confirms it on the fly
  if the acquirer reports it settled (webhook fallback).
- `POST /payments/notifications` — acquirer webhook (public; authorized by its own
  `Token`). On `CONFIRMED` marks the payment `paid` and grants access. Replies `OK`.
- `GET /payments/me` — the current user's purchase history, newest first.

## Orchestration

`payment → T-Bank` (Init → GetQr → GetState, requests signed with the terminal
`Token`), `payment → course` (price + close date + status) and `payment → access`
(grant, via the shared `X-Internal-Token`). Confirmation (webhook or poll) funnels
through one atomic `pending → paid` flip that guards the grant, so a race / retry
never grants access twice (an instalment is never over-extended). A failed grant
rolls the flip back with the request session and is retried.

## Config

`TBANK_TERMINAL_KEY` / `TBANK_PASSWORD` (test terminal from the T-Business cabinet),
`TBANK_API_URL`, `PUBLIC_BASE_URL` (Success/Fail return), `WEBHOOK_BASE_URL` (where
the acquirer posts webhooks — a public tunnel locally; without it the status poll
still confirms). See `.env.example`.

## Local dev

```bash
pip install -e shared/schemas -e "services/payment[dev]"
set -a; source .env; set +a
cd services/payment && alembic upgrade head && uvicorn app.main:app --reload --port 8005   # docs: http://localhost:8005/docs
```

Uses its own Alembic bookkeeping table (`alembic_version_payment`) on the shared
infra database.
