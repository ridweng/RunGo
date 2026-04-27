# Architecture

RunGo uses a monorepo with product apps under `apps/` and reusable contracts under `packages/`.

## Backend Hexagonal Architecture

The NestJS API is organized so the domain layer has no dependency on NestJS, Prisma, PostgreSQL, Redis, JWT, or HTTP.

```text
apps/api/src/
  domain/          Pure entities, value objects, domain events, GPS validation policy
  application/     Use cases, DTOs, ports, application errors
  infrastructure/  Prisma, Redis, JWT, argon2, external trail import adapters
  interfaces/      HTTP controllers, guards, presenters
  config/          API environment validation
  common/          Cross-cutting HTTP filter and request types
```

Ports are declared in `application/ports`. Adapters live under `infrastructure`. Nest binds ports to adapters in `app.module.ts`.

## Key Flows

### Authentication

1. User registers or logs in.
2. Password is verified through `PasswordHasherPort`.
3. API issues a short-lived access token and a refresh token.
4. Refresh token is hashed and persisted.
5. Refresh rotates the token and revokes the previous session.

### Run Completion

1. Mobile app starts a run through `POST /runs/start`.
2. GPS points are collected locally.
3. Mobile app sends the trace to `POST /runs/:id/finish`.
4. `FinishRunUseCase` loads trails and territories through ports.
5. `GpsConquestPolicy` validates trail and territory matches.
6. Repositories persist the finished run, conquests, territory control, and usage events.

### Trail Imports

`ExternalTrailSourcePort` and `TrailImportService` are placeholders for future internet trail imports. The current version uses manual seed data for London and Santiago.

## Data Storage

- PostgreSQL is the source of truth.
- Prisma protects normal queries from SQL injection.
- GeoJSON uses JSONB in v1.
- Redis caches map/catalog and admin metric data.

## Frontend Apps

- Mobile: Expo React Native, React Navigation, Zustand, TanStack Query, SecureStore, react-native-maps, Expo Location.
- Admin: Vite React, Tailwind CSS, TanStack Query, Recharts.
- Website: Astro static export with semantic SEO pages.

## Health and Wearables

Shared health abstractions live under `packages/shared/src/health`. The mobile app selects a platform adapter:

- `AppleHealthAdapter` for iOS / Apple HealthKit.
- `AndroidHealthConnectAdapter` for Android / Health Connect.
- `MockHealthAdapter` for unsupported platforms or builds without native modules.

The app depends on `HealthProviderPort`, not direct HealthKit or Health Connect calls. Future Garmin, Fitbit, Strava, Polar, Suunto, Coros, and Wahoo support should add adapters behind the same port.

The backend stores only summary health metadata on `Run`, plus provider connection state and sync logs. Raw heart-rate streams and full health datasets are intentionally not persisted in v2.
