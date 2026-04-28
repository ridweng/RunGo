# Architecture

RunGo follows a monorepo model with product apps in `apps/` and shared libraries in `packages/`.

## API (Hexagonal)

`apps/api/src`:
- `domain`: entities/value objects/policies
- `application`: use-cases/ports/DTOs/errors
- `infrastructure`: Prisma, Redis, JWT, argon2 adapters
- `interfaces`: HTTP controllers/guards
- `common`: filters/middleware/interceptors

Ports are defined in `application/ports`; adapters are bound in `app.module.ts`.

## Data Layer

- PostgreSQL as source of truth (Prisma ORM)
- Redis for cache and short-lived aggregates
- JSONB geodata for trails/territories/run traces (future PostGIS path documented in `database.md`)

## Frontends

- Mobile: Expo + React Native + React Navigation + TanStack Query + Zustand
- Admin: Vite + React + Tailwind + TanStack Query + Recharts
- Website: Astro static pages

## Cross-Cutting

- Shared env validation with Zod (`@rungo/config`)
- Shared contracts (`@rungo/types`)
- Shared geo + health abstractions (`@rungo/shared`)
# Territory Gameplay Architecture

`TerritoryGameplayService` owns the conquest rule engine. It is called by run finish and by map/leaderboard/admin endpoints.

Responsibilities:

- Validate GPS trace quality before claims are trusted.
- Convert trace points into replaceable hex-like grid keys.
- Evaluate trail completion against the configured threshold.
- Evaluate zone hold time inside fixed polygons.
- Apply ownership rules for neutral claims, same-team reinforcement, enemy steals, contests, vulnerability, and protected cooldown.
- Create `TerritoryEvent` records and update cell/trail/zone ownership.
- Cache map state, city leaderboard, and admin territory metrics in Redis where safe.
- Invalidate relevant cache keys when ownership changes and bump a city cache-version key so mobile map state does not serve stale ownership after captures.

Mobile displays map eligibility hints and post-run summaries, but backend decisions remain authoritative.
