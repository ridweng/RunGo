# Redis

## Usage

Redis is accessed through infrastructure adapters only (`RedisCacheAdapter`).

Primary cache domains:
- city/trail/territory catalog payloads
- admin overview cache
- readiness probe checks

## Key Patterns

- `cities:list`
- `city:<cityId>:trails`
- `city:<cityId>:territories`
- `admin:stats:overview`

## TTL and Invalidation

- Catalog endpoints use short TTLs (120-300s)
- Admin overview cache uses 30s TTL
- On data mutation, invalidate affected keys where practical (`cache.del`)

## Resilience

- Adapter now gracefully degrades when Redis is unavailable
- Read paths fallback to source of truth (PostgreSQL)
- Write failures emit warnings without crashing request flows

## Security Notes

- Do not store raw secrets/tokens in Redis values
- Keep Redis on private network and enforce authentication in production
- Use TLS when available on managed Redis providers

