# Health Integrations

RunGo v2 adds native health and wearable architecture without making health sync mandatory.

## Supported in v2

- Apple Health / HealthKit on iOS.
- Apple Watch workouts through Apple Health where permissions allow.
- Android Health Connect on Android.
- Wear OS, Samsung Galaxy Watch, and Google Pixel Watch through Health Connect where device data is available.

## Future Providers

The shared provider port supports future adapters for:

- Garmin
- Fitbit
- Strava
- Polar
- Suunto
- Coros
- Wahoo

Do not add provider-specific logic to conquest domain services. Provider adapters should normalize workouts into `HealthWorkout`.

## iOS Native Setup

The Expo config includes:

- `NSHealthShareUsageDescription`
- `NSHealthUpdateUsageDescription`
- `com.apple.developer.healthkit`

Apple HealthKit requires a native build with the HealthKit capability enabled in the Apple Developer portal and Xcode signing configuration. A full Apple Watch extension is not included in this phase; Apple Watch workouts are imported/exported through Apple Health where supported.

## Android Native Setup

The Expo config declares Health Connect read/write permissions for exercise, distance, heart rate, calories, steps, and speed.

Health Connect requires a native Android build and user-installed/available Health Connect services. Wear OS companion work is stubbed architecturally; watch data should flow through Health Connect first.

## Privacy Rules

- Ask for explicit consent before reading or writing health data.
- Allow imports and exports to be disabled independently.
- Allow disconnection.
- Never log heart rate, calories, steps, source devices, tokens, or raw health payloads.
- Store only summary metrics needed for run history, duplicate prevention, sync status, and territory context.
- Keep raw provider records out of the database.
