# Mobile Release Guide

## Local Development

```sh
npm run dev:mobile
```

Required env:
- `EXPO_PUBLIC_API_URL`
- `EXPO_PUBLIC_APP_ENV`
- `EXPO_PUBLIC_MAP_PROVIDER`
- `EXPO_PUBLIC_ENABLE_DEV_GPS_SIMULATOR` (`false` by default)

Developer GPS simulator local setup:

```sh
ENABLE_DEV_GPS_SIMULATOR=true
DEV_GPS_SIMULATOR_EMAIL=alex.runner@example.com
EXPO_PUBLIC_ENABLE_DEV_GPS_SIMULATOR=true
```

Notes:
- the mobile overlay renders only when the authenticated account receives `canUseDevGpsSimulator=true`
- use the on-map `Dev GPS` joystick to move, jump to London/Santiago, reset to real GPS, and inspect gameplay debug state
- keep the flag off for public builds

## Android Emulator

- Use API URL: `http://10.0.2.2:3001` for emulator-to-host
- Ensure location services enabled in emulator
- Install Health Connect app when testing Android health flows

## iOS Simulator

- API URL usually `http://localhost:3001`
- Enable location simulation route during run-tracking tests

## Production API Setup

Set `EXPO_PUBLIC_API_URL` to HTTPS production API origin before EAS builds.
Keep `EXPO_PUBLIC_ENABLE_DEV_GPS_SIMULATOR=false` for production.

## Multilingual Support

Supported languages:
- English (`en`)
- Spanish (`es`)

Detection priority at first launch:
1. Saved language preference
2. GPS country mapping (if location permission is granted)
3. Device locale (`es*` => Spanish, `en*` => English)
4. English fallback

Language resources:
- `apps/mobile/src/i18n/locales/en.json`
- `apps/mobile/src/i18n/locales/es.json`

Language detection module:
- `apps/mobile/src/i18n/detection.ts`

Language selector:
- Pre-auth: login/register screens
- Post-auth: profile/settings screen

## Expo Prebuild / Native Notes

Health integrations require native modules:
- iOS: HealthKit entitlements and usage descriptions
- Android: Health Connect permissions and runtime compatibility

This repo includes:
- adapter abstraction (`AppleHealthAdapter`, `AndroidHealthConnectAdapter`, `MockHealthAdapter`)
- safe fallback to mock provider when unavailable

## Store Readiness Checklist

1. Configure app identifiers/signing credentials.
2. Validate auth, run tracking, and logout on physical iOS + Android devices.
3. Validate the developer GPS simulator only in internal builds, using the authorized dev account.
4. Validate health connect/disconnect/import/export and no-crash behavior when unavailable.
5. Verify production API URL, dev-simulator flags, and CORS allow-list.
6. Update app metadata, privacy labels, and screenshots.
7. Complete legal docs (Terms/Privacy Policy placeholders replacement).
# Territory Manual QA

Before a mobile release, manually test in London and Santiago seed data:

1. Claim neutral territory by starting a run and passing through an unowned hex-like cell shown on the map.
2. Reinforce own territory by running through an owned cell or zone for the same team.
3. Steal enemy territory by completing the requirement after cooldown/vulnerability permits it.
4. Capture a zone by staying inside its polygon for the configured hold time, default 30 seconds.
5. Complete a trail by covering at least the configured threshold, default 70%.
6. Finish the run and confirm claimed, stolen, reinforced, points earned, and team contribution are shown.
7. Deny GPS permission and confirm the map is hidden, Start Run is disabled, and Open Location Settings is available.
8. Remove team assignment and confirm Start Run remains visible but disabled with the team-required message.
9. Confirm safety copy is visible before or during conquest flows: run safely, do not trespass, avoid unsafe/private areas, and obey local laws.
