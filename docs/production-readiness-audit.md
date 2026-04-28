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

