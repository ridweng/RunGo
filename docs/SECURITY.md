# Security

## API Controls

- Helmet enabled with production-safe defaults
- CORS allow-list from `API_CORS_ORIGINS`
- Global validation pipe with whitelist + non-whitelist rejection
- Env-driven rate limiting (`RATE_LIMIT_TTL`, `RATE_LIMIT_MAX`)
- JWT access/refresh split, short access TTL, refresh rotation
- Refresh tokens stored as hashes
- Email verification tokens are random, time-limited, and stored only as hashes
- Argon2 password hashing with server-side pepper
- Centralized exception filter with safe Prisma error mapping
- Request ID middleware and structured request logging
- Swagger can be disabled via `ENABLE_SWAGGER=false`
- Admin endpoints protected by JWT + role guard
- Schema explorer admin-only + sensitive field redaction

## Admin Security Notes

- Session tokens in `sessionStorage` (reduced persistence vs `localStorage`)
- Recommended production architecture: HttpOnly secure cookies via API gateway/BFF
- Logout endpoint called before token clear

## Mobile Security Notes

- Tokens stored only in Expo SecureStore
- Local logout clears secure storage
- API logout called best-effort for refresh token revocation
- No hardcoded production secrets

## Production Security Checklist

1. Replace all secrets from examples (`JWT_*`, `PASSWORD_PEPPER`, admin credentials).
2. Set `NODE_ENV=production`, `SECURE_COOKIES=true`, `ENABLE_SWAGGER=false`.
3. Restrict `API_CORS_ORIGINS` to real admin/site origins only.
4. Enforce TLS everywhere.
5. Replace Mailpit with a real transactional email provider and configure SPF/DKIM/DMARC.
6. Rotate admin credentials and secrets on a defined schedule.
7. Validate logs contain no tokens/passwords/health payloads.
8. Run dependency audit (`npm audit` / SCA in CI/CD).
