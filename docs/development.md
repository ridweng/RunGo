# Development

## Mailpit

Local development uses Mailpit for app user email verification and team invitation email testing.

Start it with the rest of the local stack:

```sh
docker compose up -d mailpit postgres redis api
```

Open the Mailpit web UI:

```text
http://localhost:8025
```

SMTP settings used by the API in Docker:

```text
SMTP_HOST=mailpit
SMTP_PORT=1025
SMTP_SECURE=false
SMTP_USER=
SMTP_PASSWORD=
MAIL_FROM=no-reply@rungo.local
APP_PUBLIC_URL=http://localhost:3001
EMAIL_VERIFICATION_TOKEN_TTL_MINUTES=60
```

## Verify a New User Locally

1. Register in the mobile app.
   - Required fields: name, email, password, confirm password.
2. Open Mailpit at `http://localhost:8025`.
3. Open the “Verify your RunGo email” email.
4. Click the “Confirm email” link. New emails use `GET /auth/confirm-email?token=...`.
5. Verify the themed browser confirmation card is shown and starts its 10-second auto-close timer.
6. Return to the app and use “I verified my email” or wait for polling to detect verification.

The API stores only the hashed email verification token and clears it after successful verification.

The mobile verification state uses adaptive polling (short interval first, then increasing delay) and stops automatically on success or screen unmount.

## Team Invite Testing

1. Log in as a verified user with a team.
2. Open the mobile team screen from the top-left map icon.
3. Invite another email address.
4. Open Mailpit and confirm the branded team invitation email was delivered.
5. Register or log in as the invited email.
6. Open the map and confirm the team icon badge appears.
7. Open the team screen and accept or decline the invite.

Duplicate pending invites for the same team and email are rejected by the API.

## Map Radius Testing

The mobile map requests foreground location permission, shows the runner marker, and draws a 100m radius. Nearby territory cards are client guidance only; backend conquest validation still happens when a run is finished with a GPS trace.

## Production Email Provider Notes

Replace Mailpit with a real transactional email provider before deployment. Use authenticated SMTP or API delivery, configure SPF/DKIM/DMARC for the sender domain, and keep provider credentials in the deployment secret store.
