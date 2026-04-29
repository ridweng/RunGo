# RunGo

RunGo is a territory-conquest running platform with a React Native/Expo mobile app, NestJS API, PostgreSQL + Prisma, Redis, React admin dashboard, and Astro marketing website in one monorepo.

## Product Summary

- GPS running app with city trails and territory conquest
- Team competition and leaderboard mechanics
- Admin operations dashboard
- Health integration abstraction (Apple Health / Health Connect / mock)
- SEO-focused static website

## Territory Gameplay

- Hex-like cells: GPS traces are mapped into replaceable internal grid cells of roughly 60m-100m. Passing through a valid cell can claim, reinforce, contest, or steal it for the runner's team.
- Trails: seeded and user-created trails can be conquered by completing the configured path threshold. The default threshold is 70%.
- Zones and landmarks: fixed polygons require the runner to enter and remain inside for the configured hold time. The default hold time is 30 seconds.
- Scoring: neutral cell +10, reinforcement +3, enemy steal +25, completed trail +50, captured zone +40, and exploration +5.
- Fair play: the API rejects too-short traces, impossible speed spikes, huge jumps, non-increasing timestamps, duplicate replayed traces, and unrealistic run metrics. Poor GPS accuracy is recorded as suspicious. Suspicious candidates are visible in admin.
- Safety: territory availability is a game layer, not a route recommendation. Run safely, do not trespass, avoid unsafe/private areas, and obey local laws and traffic rules.

See [territory-gameplay-qa.md](/Users/ignaciokaiser/Desktop/mines/RunGo/docs/territory-gameplay-qa.md) for the current rule summary, QA checklist, automated coverage, and known gaps.

## Architecture Summary

- `apps/api`: NestJS API with hexagonal layering (`domain` / `application` / `infrastructure` / `interfaces`)
- `apps/mobile`: Expo app with secure token storage and map-first run flows
- `apps/admin`: Vite React admin SPA using TanStack Query + Recharts
- `apps/website`: Astro static site with canonical/meta setup
- `packages/config`: shared Zod env schemas
- `packages/shared`: geo and health abstraction helpers
- `packages/types`: shared contracts

## Project Structure

```text
apps/
  api/
  admin/
  mobile/
  website/
packages/
  config/
  shared/
  types/
infra/
  docker/
  postgres/
  redis/
docs/
```

## Prerequisites

- Node.js 20+
- npm 10+
- Docker Desktop (recommended for local PostgreSQL + Redis)
- Expo CLI / device simulators for mobile

## Environment Setup

Use the examples and create your local `.env`:

```sh
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/admin/.env.example apps/admin/.env
cp apps/mobile/.env.example apps/mobile/.env
cp apps/website/.env.example apps/website/.env
```

Production template: `.env.production.example`.

Do not commit real secrets.

## Installation

```sh
npm install
```

## Docker Local Setup

```sh
docker compose up --build
```

Or just dependencies:

```sh
docker compose up postgres redis
```

### Docker + Shared Data Folder Workflow

RunGo now persists Docker database/cache data under repo-local folders:
- `./data/postgres`
- `./data/redis`

Commands:

```sh
mkdir -p data/postgres data/redis
docker compose up -d postgres redis
docker compose run --rm api npm run db:deploy -w @rungo/api
docker compose run --rm api npm run db:seed -w @rungo/api
docker compose up -d api admin website
docker compose ps
```

Mailpit is included for local email verification:
- SMTP: `localhost:1025`
- Web UI: `http://localhost:8025`
- Compose service: `mailpit`

Stop while keeping data:

```sh
docker compose down
```

Reset data:

```sh
docker compose down
rm -rf data/postgres data/redis
mkdir -p data/postgres data/redis
```

## Database Migration

```sh
npm run db:migrate
npm run db:deploy
```

## Seed Data

```sh
npm run db:seed
```

Seed behavior:
- default `SEED_MODE=append` (safe, skips when data exists)
- use `SEED_MODE=reset` for development rebuilds only

## Run Services

```sh
npm run dev:api
npm run dev:admin
npm run dev:website
npm run dev:mobile
```

Defaults:
- API: `http://localhost:3001`
- Admin: `http://localhost:5173`
- Website: `http://localhost:4321`
- Mailpit: `http://localhost:8025`

## Local Email Verification

New mobile app registrations require `name`, `email`, `password`, and `confirmPassword`. The API validates email format, required name, password strength, password confirmation, and duplicate email addresses. Registration creates an unverified account and sends a verification email through Mailpit. The API stores only a hash of the verification token.

Local flow:

```sh
docker compose up -d mailpit postgres redis api
```

1. Register in the mobile app.
2. Open `http://localhost:8025`.
3. Open the “Verify your RunGo email” message.
4. Click the “Confirm email” link.
5. A themed browser confirmation page opens and auto-closes after 10 seconds (or shows fallback text if tab closing is blocked).
6. Return to the mobile app and use “I verified my email” or wait for automatic verification polling.

Required SMTP env vars:

```text
SMTP_HOST=mailpit
SMTP_PORT=1025
SMTP_SECURE=false
SMTP_USER=
SMTP_PASSWORD=
MAIL_FROM=no-reply@rungo.local
APP_PUBLIC_URL=http://localhost:3001
EMAIL_VERIFICATION_TOKEN_TTL_MINUTES=60
```

Production should replace Mailpit with a real transactional provider and domain-authenticated sender records.

Verification endpoints:
- `GET /auth/verify-email?token=...` verifies and renders a themed browser result page
- `GET /auth/email-verification-status?email=...` returns `{ "verified": boolean }`
- `POST /auth/resend-verification-email`

## Team Invites and Map Conquest

Authenticated users can send team invitations from the mobile team screen. Invites are sent by email, stored with pending/accepted/declined state, and attached to a matching user if that email signs up later. Pending received invites show as a badge on the top-left team button in the map view.

The mobile map shows current location, a visible 100m conquest radius, team-colored cells/trails/zones, and nearby eligible targets. The map is locked to the current real GPS point, or to the simulated point when the developer GPS simulator is active. Manual dragging is disabled, pinch zoom remains enabled, and zoom-out is clamped to roughly a 350m visible radius around the runner. The clamp is based on latitude/longitude deltas, so the exact meter radius varies slightly by latitude and device viewport. The client only surfaces eligibility and starts the run flow; the API still validates conquests from the submitted GPS trace before creating territory or trail conquests.

## Developer GPS Simulator

The mobile app now includes a developer-only GPS simulator for territory QA. It is disabled by default and only appears when both of these are true:

- `EXPO_PUBLIC_ENABLE_DEV_GPS_SIMULATOR=true` in the mobile build
- the authenticated account has `canUseDevGpsSimulator=true` from the API

Local enablement:

```sh
ENABLE_DEV_GPS_SIMULATOR=true
DEV_GPS_SIMULATOR_EMAIL=alex.runner@example.com
EXPO_PUBLIC_ENABLE_DEV_GPS_SIMULATOR=true
```

Then reseed or register/login with that configured email. The map will show a small floating `Dev` button with a `REAL` or `SIM` status badge. Expanding it opens one compact bottom sheet with `GPS` and `Debug` tabs instead of overlapping panels.

`GPS` tab:

- simulator enable / disable
- real, simulated, and active coordinate readouts
- walk / jog / run presets plus custom m/s
- direction pad for held movement
- tap-to-move on empty map space while simulator mode is enabled
- reset to real GPS
- center / copy coordinates
- jump to seeded London / Santiago areas

`Debug` tab:

- nearest cell / trail / zone
- target distance and claim / reinforce / steal eligibility
- conquest radius, zone progress, map fetch status
- last conquest summary and GPS validation status
- team / city identifiers
- refresh, logging, run-cache clear, map-cache clear, poor-accuracy, and denied-GPS toggles

Security rules:

- normal users never receive the capability
- `/auth/me` and `/users/me` expose the capability only after auth
- simulated runs are marked `locationSource=SIMULATED` and `isDevSimulated=true`
- the API rejects simulated traces unless `ENABLE_DEV_GPS_SIMULATOR=true` and the user capability is true
- production builds should keep all three simulator env vars false/empty
- do not enable the simulator in production or public test builds

## Mobile Simulator with Dockerized API

Keep Docker API running on `localhost:3001`, then:

Android emulator:

```sh
cd apps/mobile
EXPO_PUBLIC_API_URL=http://10.0.2.2:3001 EXPO_PUBLIC_APP_ENV=development npx expo start --android
```

iOS simulator:

```sh
cd apps/mobile
EXPO_PUBLIC_API_URL=http://localhost:3001 EXPO_PUBLIC_APP_ENV=development npx expo start --ios
```

## Mobile Languages

RunGo mobile supports:
- English (`en`)
- Spanish (`es`)

Language detection priority on first launch:
1. Saved user preference
2. GPS country mapping (if location permission is granted and resolved quickly)
3. Device locale (`es*` -> Spanish, `en*` -> English)
4. English fallback

Translation files live at:
- `apps/mobile/src/i18n/locales/en.json`
- `apps/mobile/src/i18n/locales/es.json`

To add a new language:
1. Add a new locale JSON in `apps/mobile/src/i18n/locales/`.
2. Register it in `apps/mobile/src/i18n/index.ts`.
3. Extend detection/typing in `apps/mobile/src/i18n/detection.ts`.
4. Add language option(s) in `LanguageSelector`.

## Health / Wearable Notes

- iOS: Apple HealthKit requires native setup (Expo prebuild/custom dev client)
- Android: Health Connect requires installed Health Connect app and native permissions
- App remains functional when health integrations are unavailable

See `docs/mobile-release.md`.

## Testing and Quality Gates

```sh
npm run lint
npm run typecheck
npm run test
npm run build
```

CI runs install + lint + typecheck + test + build via `.github/workflows/ci.yml`.

## Deployment Overview

See:
- `docs/deployment.md`
- `docs/operations.md`
- `docs/security.md`

## Security Notes

- Argon2 password hashing + server-side pepper
- Refresh token rotation with hashed storage
- Role guards for admin endpoints
- Env validation (Zod) with production safety checks
- Request IDs, structured request logs, readiness checks

## Known Limitations

- GPS anti-cheat is baseline (not full map matching)
- Health imports are abstraction-ready; production native rollout still requires platform provisioning and testing
- Legal pages on website are placeholders

## Production Checklist

Use `docs/production-readiness-audit.md` as the release checklist and tracking document.
