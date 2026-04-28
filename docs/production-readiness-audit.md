# Production Readiness Audit

Date: 2026-04-27

## What Already Works

- Monorepo layout with API, admin, mobile, website, and shared packages
- API auth flows (register/login/refresh/logout/me) with argon2 hashing and refresh token hashing
- Core run lifecycle (`start`/`finish`) with conquest validation policy
- Seed datasets for London and Santiago
- Redis-backed caching adapter and admin metrics endpoints
- Mobile secure token storage (Expo SecureStore)
- Admin dashboard core pages and metrics charts
- Astro website with baseline canonical/meta/robots/sitemap setup

## What Was Incomplete

- Environment validation was partial and not fully production-safe
- API rate limits were hardcoded instead of env-driven
- Swagger was always enabled
- No request correlation IDs or structured request logs
- System readiness endpoint did not include Redis/DB status checks
- Schema explorer lacked redaction and column-specific endpoint
- Seed behavior could wipe data unexpectedly
- Missing required docs and public GitHub hygiene files
- Missing CI workflow
- Admin missing several operational pages (runs/conquests/health/settings/usage)
- Website missing required pages (FAQ/contact/privacy/terms/teams/challenges)

## Security Risks Found

- Default credentials prefilled in admin/mobile login screens
- Production env safety checks missing (unsafe defaults possible)
- Swagger exposure in production by default
- Schema explorer could return sensitive columns without redaction
- No request ID propagation for incident debugging

## Missing Production Configuration (Now Added)

- Root and app-level `.env.example` files
- `.env.production.example`
- Zod env schemas for API/admin/mobile/website
- Production guardrails (`SECURE_COOKIES`, secret quality checks, access-token TTL limits)

## Missing Tests (Current State)

Added:
- `auth.use-cases.spec.ts`
- `auth.dto.spec.ts`
- `schema-explorer.spec.ts`
- existing `gps-conquest-policy.spec.ts`

Still limited:
- Full API integration/e2e matrix
- Admin/mobile UI automation
- Health sync duplicate-prevention integration tests

## Missing Deployment Pieces (Now Added/Documented)

- CI workflow
- Deployment runbook docs
- Operations runbook docs
- Public repo templates and policy docs

## Mobile Release Blockers

- Native health integrations need Expo prebuild/custom dev client and platform provisioning
- Store metadata/signing/submission steps remain manual
- Real-device QA matrix still required

## API/Admin/Website Blockers

- Legal pages are placeholders and require legal review
- Production observability/export integration (external log/metrics sink) is not wired
- Infrastructure-specific IaC (Terraform/Helm/etc.) not included

## Prioritized Production Checklist

1. Set strong production secrets and disable Swagger.
2. Run migrations in staging and validate seed strategy (`SEED_MODE=append`).
3. Execute full lint/typecheck/test/build in CI and staging.
4. Validate CORS, TLS, cookie domain, and admin auth strategy.
5. Complete native mobile provisioning + health integration validation on iOS/Android devices.
6. Replace website legal placeholders and verify final SEO metadata.
7. Configure backup/restore drills for PostgreSQL and Redis.
8. Complete incident runbook rehearsal using readiness endpoints and request IDs.

## Verification / Environment Limitations

- External credentials for production services were not available in this environment.
- Native mobile health verification on physical devices cannot be completed in this workspace.
- Deployment vendor-specific rollout remains manual by design (platform-agnostic repo).
# Territory Gameplay Readiness Notes

- GPS validation is intentionally baseline: too few points, impossible speed spikes, huge jumps, timestamp regressions, and poor accuracy are rejected or marked suspicious.
- Anti-cheat is isolated in `TerritoryGameplayService.validateTrace` so stronger replay detection, device attestation, map matching, and manual review can be added later.
- Redis caching is used for map state, city leaderboards, and admin territory metrics. Ownership changes invalidate leaderboard/admin keys and bump a city territory cache-version key. Full prefix invalidation is still a known limitation.
- Safety copy is present in mobile and website surfaces, but legal review is still required before public launch.
- The grid abstraction is replaceable with H3 later. Current implementation uses deterministic grid keys and hex-like polygons without a native dependency. A future PostGIS/H3 path is still recommended for large-scale city support.
- Scheduled decay is still pending. Vulnerable state is currently derived from `lastReinforcedAt`; there is no background worker reducing control strength over time.
