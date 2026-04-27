export type HealthPermissionState = "unavailable" | "notDetermined" | "granted" | "denied" | "partial";

export type HealthPermissionStatus = {
  provider: HealthProviderId;
  platform: HealthPlatform;
  state: HealthPermissionState;
  canRead: boolean;
  canWrite: boolean;
  importEnabled: boolean;
  exportEnabled: boolean;
  lastSyncAt: string | null;
  message?: string;
};

export type HealthPlatform = "ios" | "android" | "external" | "mock";

export type HealthProviderId =
  | "APPLE_HEALTH"
  | "ANDROID_HEALTH_CONNECT"
  | "GARMIN"
  | "FITBIT"
  | "STRAVA"
  | "POLAR"
  | "SUUNTO"
  | "COROS"
  | "WAHOO"
  | "MOCK";

export type HealthSyncDirection = "IMPORT" | "EXPORT";
export type HealthSyncStatus = "SUCCESS" | "FAILED" | "PARTIAL";
