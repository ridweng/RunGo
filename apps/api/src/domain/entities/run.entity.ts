import type { ExternalSyncStatus, GpsPoint, HealthProviderId, LocationSource, RunStatus, UUID } from "@rungo/types";

export type RunEntity = {
  id: UUID;
  userId: UUID;
  cityId: UUID;
  startedAt: Date;
  endedAt: Date | null;
  distanceMeters: number;
  durationSeconds: number;
  averagePace: number;
  gpsTrace: GpsPoint[];
  status: RunStatus;
  locationSource: LocationSource;
  isDevSimulated: boolean;
  externalProvider: HealthProviderId | null;
  externalWorkoutId: string | null;
  externalSyncStatus: ExternalSyncStatus;
  syncedToHealthAt: Date | null;
  importedFromHealthAt: Date | null;
  heartRateAvg: number | null;
  heartRateMax: number | null;
  caloriesBurned: number | null;
  steps: number | null;
  sourceDevice: string | null;
  createdAt: Date;
};
