# Backend API — Next.js only

Next.js is a REST API server only. There is no Next.js admin web dashboard. Flutter is the only frontend and contains Customer, Staff and Admin areas.

## Implemented starter endpoints

| Method | Endpoint | Current behavior |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/services` | List active services |
| GET | `/api/products` | List active products |
| POST | `/api/bookings` | Basic booking creation starter |
| POST | `/api/orders` | Basic order creation starter |
| GET | `/api/reports/summary` | Basic dashboard metrics |
| GET | `/api/reports/orders` | Basic order report |
| POST | `/api/webhooks/booking-created` | Internal automation event starter |
| POST | `/api/webhooks/order-created` | Internal automation event starter |

## Authentication contract — planned, not yet production implemented

1. `POST /api/auth/register` — create email account, hash password, start verification.
2. `POST /api/auth/login` — verify email/password and issue session.
3. `POST /api/auth/google` — verify Google ID token server-side.
4. `POST /api/auth/telegram` — verify Telegram signed authorization payload.
5. `POST /api/auth/otp/send` — deliver purpose-bound OTP through Email or Telegram.
6. `POST /api/auth/otp/verify` — verify, consume once and issue a scoped verification/reset grant.
7. `POST /api/auth/password/forgot` — generic response; create reset challenge.
8. `POST /api/auth/password/reset` — reset password using valid reset grant.
9. `POST /api/auth/logout` — revoke current session.
10. `GET /api/auth/me` — current user and server-derived role/permissions.
11. `POST /api/auth/providers/link` and `DELETE /api/auth/providers/:provider` — safely link/unlink identities.

OTP default policy: 5-minute expiry, hashed at rest, single use, maximum 5 verification attempts, resend cooldown and rate limits. Configure SMTP and Telegram bot credentials. Telegram users must start the bot before it can message them privately.

## Additional API modules to implement

See `docs/FEATURE_MODULES_AND_ROADMAP.md` for full contract. Core next endpoints include availability, booking reschedule/cancel, admin CRUD, staff shifts, inventory ledger, payment intents/webhooks, refunds, notifications, audit log and reports.

## Security requirements

- Implement secure HTTP-only, Secure, SameSite cookies or a properly designed access/refresh token flow.
- Enforce OWNER/ADMIN/MANAGER/STAFF/CUSTOMER authorization on every protected route; branch-scope every record.
- Validate request bodies with Zod; normalize email/phone; use consistent error responses.
- Rate-limit login, OTP send/verify, password reset, Telegram/Google auth and public booking endpoints.
- Verify Google issuer/audience/expiry/nonce and Telegram HMAC/auth_date on the server.
- Verify payment provider signatures and use idempotency keys.
- Use transactions for booking slot locking, checkout and inventory movement.
- Never trust Flutter-supplied prices, discounts, totals, roles, stock balances or payment statuses.
- Log security-relevant events without logging passwords, OTPs, tokens or payment secrets.

**Status:** The current ZIP is an expanded development starter and implementation blueprint. The authentication schema and UI preview exist, but OAuth callbacks, OTP delivery handlers, session middleware, complete CRUD, production availability locking, real payment provider integration and full admin/staff screens still require implementation and testing. Do not deploy it as a production-ready salon system yet.
