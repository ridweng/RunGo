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
- Developer GPS simulator requires both env allow-listing and per-user capability

## Admin Security Notes

- Session tokens in `sessionStorage` (reduced persistence vs `localStorage`)
- Recommended production architecture: HttpOnly secure cookies via API gateway/BFF
- Logout endpoint called before token clear

## Mobile Security Notes

- Tokens stored only in Expo SecureStore
- Local logout clears secure storage
- API logout called best-effort for refresh token revocation
- No hardcoded production secrets
- Dev GPS overlay renders only when `EXPO_PUBLIC_ENABLE_DEV_GPS_SIMULATOR=true` and `/auth/me` returns `canUseDevGpsSimulator=true`
- Real GPS code path remains primary; simulator can be reset back to device GPS without changing OS permissions

## Production Security Checklist

1. Replace all secrets from examples (`JWT_*`, `PASSWORD_PEPPER`, admin credentials).
2. Set `NODE_ENV=production`, `SECURE_COOKIES=true`, `ENABLE_SWAGGER=false`.
3. Keep `ENABLE_DEV_GPS_SIMULATOR=false`, `DEV_GPS_SIMULATOR_EMAIL=` and `EXPO_PUBLIC_ENABLE_DEV_GPS_SIMULATOR=false` unless you are shipping a private internal build.
4. Restrict `API_CORS_ORIGINS` to real admin/site origins only.
5. Enforce TLS everywhere.
6. Replace Mailpit with a real transactional email provider and configure SPF/DKIM/DMARC.
7. Rotate admin credentials and secrets on a defined schedule.
8. Validate logs contain no tokens/passwords/health payloads.
9. Run dependency audit (`npm audit` / SCA in CI/CD).

## Dev GPS Simulator Controls

- Backend source of truth: `User.canUseDevGpsSimulator`
- Capability exposure: authenticated `/auth/me` and `/users/me` only
- Profile updates cannot set `canUseDevGpsSimulator`
- Simulated run writes are marked with `locationSource=SIMULATED` and `isDevSimulated=true`
- The API rejects simulated traces when the environment flag is off or the account lacks the capability
- Admin views surface the capability on user detail and the source on run rows
