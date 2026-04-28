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

