# API

Base URL (local): `http://localhost:3001`

## Auth

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `POST /auth/verify-email`
- `GET /auth/confirm-email?token=...`
- `GET /auth/verify-email?token=...` (legacy browser alias)
- `GET /auth/email-verification-status?email=...`
- `POST /auth/resend-verification-email`
- `GET /auth/me`

Registration body:

```json
{
  "name": "Runner One",
  "email": "runner@example.com",
  "password": "Runner123!",
  "confirmPassword": "Runner123!",
  "country": "United Kingdom",
  "city": "London"
}
```

Registration creates an unverified user, sends a verification email, and returns:

```json
{
  "status": "verification_required",
  "message": "Check your email to verify your RunGo account.",
  "email": "runner@example.com"
}
```

Login rejects unverified users with `Email verification required`.

`GET /auth/confirm-email?token=...` verifies the token and renders a themed browser confirmation page with a 10-second auto-close timer. `GET /auth/verify-email?token=...` remains as a legacy browser alias.

`GET /auth/email-verification-status?email=...` returns:

```json
{
  "verified": true
}
```

Unknown emails return `{ "verified": false }` to avoid exposing account existence.

## User

- `GET /users/me`
- `PATCH /users/me`
- `GET /users` (admin)
- `GET /users/:id` (admin)

`PATCH /users/me` supports optional `languagePreference` (`en` or `es`) for mobile localization persistence.

## Runs / Conquests

- `POST /runs/start`
- `POST /runs/:id/finish`
- `POST /runs/import-health-workout`
- `PATCH /runs/:id/health-metadata`
- `GET /runs/me`
- `GET /runs/:id`
- `GET /conquests/me`

## Catalog

- `GET /cities`
- `GET /cities/:id`
- `GET /cities/:cityId/trails`
- `GET /cities/:cityId/territories`
- `GET /teams`
- `GET /teams/leaderboard`
- `POST /teams/invites`
- `GET /teams/invites/sent`
- `GET /teams/invites/received`
- `POST /teams/invites/:id/accept`
- `POST /teams/invites/:id/decline`

Team invite endpoints require bearer auth. Pending invites are keyed by invited email, can attach to users who sign up later with that address, and prevent duplicate active invites for the same team/email.

## Map Conquest Rules

The mobile map displays a 100m radius around the runner and marks territories as team-owned, nearby eligible, or unavailable. This is UI feedback only. Actual conquest creation happens when `/runs/:id/finish` validates the submitted GPS trace against trails and territory polygons on the backend.

## Health

- `GET /health/providers`
- `GET /health/status`
- `POST /health/connect`
- `POST /health/disconnect`
- `PATCH /health/sync-settings`
- `POST /health/sync`
- `GET /health/sync/logs`

## Admin

- `POST /admin/login`
- `GET /admin/stats/overview`
- `GET /admin/stats/usage-by-country`
- `GET /admin/stats/usage-by-city`
- `GET /admin/runs`
- `GET /admin/conquests`
- `GET /admin/teams`
- `GET /admin/health/overview`
- `GET /admin/health/providers`
- `GET /admin/health/sync-errors`
- `GET /admin/database/schemas`
- `GET /admin/database/tables`
- `GET /admin/database/tables/:table/columns`
- `GET /admin/database/tables/:table`
- `GET /admin/system/status`

## System Endpoints

- `GET /system/health`
- `GET /system/health/readiness`

## Response/Error Notes

- Global validation and exception filter enabled
- Prisma errors mapped to safe status/messages
- Auth errors remain generic
- Request ID returned in error payloads
