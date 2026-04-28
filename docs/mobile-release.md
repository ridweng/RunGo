# Mobile Release Guide

## Local Development

```sh
npm run dev:mobile
```

Required env:
- `EXPO_PUBLIC_API_URL`
- `EXPO_PUBLIC_APP_ENV`
- `EXPO_PUBLIC_MAP_PROVIDER`

## Android Emulator

- Use API URL: `http://10.0.2.2:3001` for emulator-to-host
- Ensure location services enabled in emulator
- Install Health Connect app when testing Android health flows

## iOS Simulator

- API URL usually `http://localhost:3001`
- Enable location simulation route during run-tracking tests

## Production API Setup

Set `EXPO_PUBLIC_API_URL` to HTTPS production API origin before EAS builds.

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
3. Validate health connect/disconnect/import/export and no-crash behavior when unavailable.
4. Verify production API URL and CORS allow-list.
5. Update app metadata, privacy labels, and screenshots.
6. Complete legal docs (Terms/Privacy Policy placeholders replacement).
