# Security Notes

## Secrets

- Never commit `.env`.
- `.env.example` contains placeholders only.
- Use at least 32 random bytes for `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`.
- Use a strong random `PASSWORD_PEPPER`; rotating it invalidates password verification unless passwords are reset.

## Authentication

- Passwords are hashed with argon2 plus server-side pepper.
- Access tokens are short-lived.
- Refresh tokens are hashed before storage.
- Refresh rotation revokes the previous token.
- Logout revokes the current refresh token when provided.

## API Hardening

- Helmet is enabled.
- CORS is environment-controlled.
- Validation pipes whitelist DTO fields and reject unknown input.
- Prisma is used for database access.
- Dynamic admin table exploration uses an allow-list of Prisma model names.
- Error responses hide internal stack traces.

## Mobile

- JWTs are stored in Expo SecureStore.
- AsyncStorage is reserved for non-sensitive cache data.
- Passwords are never stored on device.
- GPS traces are submitted only when finishing a run in this version.
- Health provider preferences are local and non-secret; native health permissions remain controlled by iOS/Android.
- Health metrics must not be logged. RunGo stores only summarized metrics such as average heart rate, max heart rate, calories, steps, source device, provider reference, and sync status.

## Admin

- Admin routes require JWT auth and `ADMIN` role.
- Admin dashboard is marked `noindex,nofollow`.
- SPA session storage is used for local development. Production should use HttpOnly secure cookies or an identity-aware proxy.

## Production Checklist

- Run behind HTTPS.
- Replace all development secrets.
- Restrict CORS to real origins.
- Enable managed Redis/Postgres auth, backups, and network isolation.
- Add centralized audit log retention.
- Add anomaly detection for impossible GPS traces.
- Add stricter rate limits for auth endpoints.
- Add encrypted columns or app-layer field encryption for sensitive health-derived metrics if regulatory requirements demand it.
