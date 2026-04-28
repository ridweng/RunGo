# Deployment

This repo is vendor-agnostic. Deploy API, Postgres, Redis, admin, and website independently.

## API

- Build: `npm run build -w @rungo/api`
- Start: `npm run start -w @rungo/api`
- Run migrations before rollout: `npm run db:deploy`
- Set `ENABLE_SWAGGER=false` in production unless explicitly needed

## PostgreSQL

- Use managed Postgres with backups and PITR
- Apply least-privilege DB credentials
- Run migration job as part of release pipeline

## Redis

- Use managed Redis with auth/TLS
- Private network only
- Monitor memory and eviction policy

## Admin Dashboard

- Build static assets: `npm run build -w @rungo/admin`
- Host behind HTTPS
- Restrict access by network/VPN and role-based API auth

## Website

- Build: `npm run build -w @rungo/website`
- Deploy static output on CDN/edge host

## Mobile App

- Use EAS or equivalent CI for signed iOS/Android builds
- Point app env vars at production API
- Complete native health setup before release

## TLS / CORS / Cookies

- Enforce HTTPS for all origins
- Restrict `API_CORS_ORIGINS`
- Set `SECURE_COOKIES=true` and proper `COOKIE_DOMAIN`

## Rollback

- Keep previous app image/artifact versions
- Rollback app first, then schema changes only if backward compatible
- Prefer additive migrations and phased removals

## Backups

- Daily full backups
- WAL/PITR enabled
- Restore drills in staging

## Monitoring

- Track `/system/health/readiness`
- Aggregate structured API logs with request IDs
- Alert on error spikes, DB latency, Redis connectivity failures

## Example Platform Mapping

- API/Postgres/Redis: Render, Railway, Fly.io, AWS ECS/RDS/ElastiCache, DigitalOcean
- Admin/Website: Vercel, Netlify, Cloudflare Pages, S3+CloudFront

