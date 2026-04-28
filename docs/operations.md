# Operations

## Logs

- API emits structured request logs with request ID
- Error responses include request ID for correlation
- Keep logs free from passwords/tokens/raw health payloads

## Health Checks

- Liveness: `GET /system/health`
- Readiness: `GET /system/health/readiness`
- Admin ops view: `GET /admin/system/status`

## Backups

- PostgreSQL backups and restore tests are mandatory
- Treat Redis as rebuildable cache, not primary data store

## Incident Basics

1. Identify impact scope (API/admin/mobile/website)
2. Validate readiness checks (DB/Redis state)
3. Use request IDs to trace failures
4. Apply rollback or hotfix based on blast radius
5. Document timeline and preventive actions

## Admin Account Rotation

- Rotate admin credentials on schedule
- Audit and disable stale admin users

## Secret Rotation

- Rotate JWT secrets and pepper through controlled maintenance windows
- Coordinate token/session invalidation strategy before rotations

## Redis Flush Caution

- Never flush production Redis blindly
- Confirm key ownership and blast radius before cache invalidation actions

## Database Restore Caution

- Never restore over production without verified backup snapshot and rollback plan
- Dry-run restore in staging first

