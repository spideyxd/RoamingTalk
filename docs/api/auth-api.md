# Accounts API (proposed) — `/api/v1/auth`

Status: **not deployed**. The app's sign-in/sign-up screens and session handling are built against
this contract (`src/features/authentication`). Until the backend exists, every call returns 404 and
the app shows "Accounts are not available yet" — buying still works with just an email.

Base URL: `EXPO_PUBLIC_APP_API_URL` (default `https://esimrules.com/api/v1`).

## Security requirements

- HTTPS only. Passwords hashed with Argon2id (or bcrypt cost ≥ 12). Never logged.
- Access token: short-lived JWT (≤ 15 min), audience `roamingtalk-app`, sent as `Authorization: Bearer`.
- Refresh token: opaque, random ≥ 256 bits, stored hashed server-side, **rotated on every refresh**;
  re-use of a rotated token revokes the whole token family.
- The app stores tokens only in the OS keychain/keystore (Expo SecureStore).
- Rate limits: login/register 5 req/min per IP and per email; refresh 30 req/min per token family.
- Login errors never reveal whether the email exists.
- Role-based authorization is enforced server-side; the app never decides permissions.

## Shared shapes

```json
// User
{ "id": "usr_123", "email": "ana@example.com", "name": "Ana", "createdAt": "2026-12-17T10:00:00Z" }

// Tokens
{ "accessToken": "eyJ…", "refreshToken": "rt_…", "accessTokenExpiresAt": "2026-12-17T10:15:00Z" }

// Error
{ "error": "Human-readable, safe to show" }
```

## Endpoints

| Method | Path | Body | Success | Errors |
| --- | --- | --- | --- | --- |
| POST | `/auth/register` | `{ email, password, name? }` | `201 { user, tokens }` | `409` email taken, `422` validation |
| POST | `/auth/login` | `{ email, password }` | `200 { user, tokens }` | `401` invalid credentials, `429` |
| POST | `/auth/refresh` | `{ refreshToken }` | `200 { tokens }` | `401` expired/revoked |
| POST | `/auth/logout` | `{ refreshToken }` | `204` | — (idempotent) |
| GET | `/me` | — (Bearer) | `200 User` | `401` |

Password policy (mirrored client-side for instant feedback, enforced server-side): at least 10
characters, containing a letter and a number.

## Client behaviour (already implemented)

- On launch: read tokens from SecureStore → `GET /me`; on `401`, one `POST /auth/refresh` then retry.
- A failed refresh (`401/403`) clears local tokens and shows the signed-out state.
- Concurrent `401`s share a single refresh request.
- Sign-out clears local tokens first, then calls `/auth/logout` best-effort.

## Recommended next endpoints

- `GET /me/orders` — orders linked to the account by verified email (replaces the email-only
  "Find my order" flow for signed-in users). Requires email verification before linking.
- `POST /auth/password/forgot`, `POST /auth/password/reset`, `POST /auth/email/verify`.
- `DELETE /me` — account deletion (required by App Store guideline 5.1.1(v) once accounts exist).
