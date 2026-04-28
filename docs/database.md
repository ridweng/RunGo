# Database

## Data Model Overview

Core tables:
- `User`, `RefreshToken`, `Team`
- `City`, `Trail`, `Territory`
- `Run`, `Conquest`
- `UsageEvent`
- `HealthConnection`, `HealthSyncLog`

Key enums:
- `UserRole`, `RunStatus`, `Difficulty`
- `HealthProvider`, `HealthPlatform`, `ExternalSyncStatus`
- `UsageEventType`

## Indexing Strategy

Indexes cover high-traffic lookups:
- user identity/search (`email`, `username`, `country`, `city`, `teamId`)
- run listing/filters (`userId`, `cityId`, `status`, `startedAt`)
- conquest reporting (`userId`, `teamId`, `cityId`, `country`)
- health status/sync (`health connection user/provider`, health log timestamps)
- usage analytics (`type`, `country`, `createdAt`)

## Migration Strategy

- Development: `npm run db:migrate`
- Deploy environments: `npm run db:deploy`
- New migration added: `20260429000000_production_indexes_and_audit_events`

Use forward-only migrations; do not edit already-applied migration files.

## Seed Strategy

`npm run db:seed`:
- default `SEED_MODE=append` (safe; skips if data exists)
- `SEED_MODE=reset` for local/dev rebuild only
- production seed blocked unless `ALLOW_PRODUCTION_SEED=true`

## Backup / Restore Notes

- PostgreSQL: enable daily backups + WAL/PITR on managed provider
- Test restore regularly in staging
- Keep migration history with release artifacts

## Future PostGIS Path

Current geodata uses JSONB.
Planned upgrade path:
1. Add PostGIS extension and geometry columns in parallel.
2. Backfill geometry from JSONB.
3. Introduce geospatial indexes.
4. Shift query paths to geometry columns and deprecate JSONB lookup logic.
# Territory Gameplay Tables

The conquest model adds backend-owned tables in Prisma:

- `TerritoryCell`: hex-like grid cell with `gridKey`, optional `h3Index`, center point, polygon GeoJSON, owner team, control strength, status, last capture/reinforcement, and cooldown expiry.
- `TerritoryEvent`: immutable event log for `CLAIM`, `STEAL`, `REINFORCE`, `CONTEST`, and `DECAY`; links to user, team, run, and one of cell/trail/zone.
- `CaptureRuleConfig`: global or city-specific capture settings for claim radius, zone hold seconds, trail completion threshold, steal threshold, decay, cooldown, and vulnerability.
- `SuspiciousActivity`: admin-visible GPS validation findings linked to user and optionally run.

Existing `Trail` and `Territory` rows now include owner/control state so seeded trails and landmark zones can be conquered alongside cells.

Indexes exist for city, owner team, status, grid key, run, user, team, event creation time, and last reinforced timestamps.

Seed data includes London and Santiago capture configs, cells, trails, zones, sample team ownership, and sample territory events. `SEED_MODE=reset` remains blocked in production.
`SEED_MODE=append` is intentionally safe rather than smart: if city fixtures already exist, the seed exits instead of duplicating territory cells, events, or capture configs.
