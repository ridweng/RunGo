# API Summary

Base URL: `http://localhost:3001`

## Auth

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `GET /auth/me`

## Users

- `GET /users/me`
- `PATCH /users/me`
- `GET /users`
- `GET /users/:id`

Admin-only list/detail routes require `ADMIN`.

## Cities, Trails, Territories

- `GET /cities`
- `GET /cities/:id`
- `GET /cities/:cityId/trails`
- `GET /cities/:cityId/territories`
- `GET /trails`
- `GET /trails/:id`
- `GET /territories`
- `GET /territories/:id`

## Runs

- `POST /runs/start`
- `POST /runs/:id/finish`
- `POST /runs/import-health-workout`
- `PATCH /runs/:id/health-metadata`
- `GET /runs/me`
- `GET /runs/:id`

## Health

- `GET /health/providers`
- `GET /health/status`
- `POST /health/connect`
- `POST /health/disconnect`
- `PATCH /health/sync-settings`
- `POST /health/sync`
- `GET /health/sync/logs`

## Conquests and Teams

- `GET /conquests/me`
- `GET /teams`
- `GET /teams/leaderboard`
- `GET /teams/:teamId/conquests`
- `GET /territories/:id/conquests`

## Admin

- `POST /admin/login`
- `GET /admin/stats/overview`
- `GET /admin/stats/usage-by-country`
- `GET /admin/stats/usage-by-city`
- `GET /admin/users/search`
- `GET /admin/database/schemas`
- `GET /admin/database/tables`
- `GET /admin/database/tables/:tableName`
- `GET /admin/activations`
- `GET /admin/runs`
- `GET /admin/conquests`
- `GET /admin/health/overview`
- `GET /admin/health/providers`
- `GET /admin/health/sync-errors`
- `GET /admin/stats/health-usage`

Swagger docs are available at `/docs` when the API is running.
