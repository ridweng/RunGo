import type { GeoJsonLineString, GpsPoint, UUID } from "@rungo/types";
import type { HealthProviderId } from "./HealthPermissionStatus.js";
import type { HealthMetric } from "./HealthMetric.js";

export type HealthWorkoutSource = {
  provider: HealthProviderId;
  externalWorkoutId?: string;
  sourceDevice?: string;
};

export type HealthWorkout = {
  id?: UUID;
  externalWorkoutId?: string;
  provider: HealthProviderId;
  sourceDevice?: string;
  startTime: string;
  endTime: string;
  durationSeconds: number;
  distanceMeters: number;
  averagePace?: number;
  heartRateAvg?: number;
  heartRateMax?: number;
  caloriesBurned?: number;
  steps?: number;
  route?: GeoJsonLineString;
  gpsTrace?: GpsPoint[];
  metrics?: HealthMetric[];
  metadata?: {
    runId?: UUID;
    cityId?: UUID;
    conquestIds?: UUID[];
    territoryIds?: UUID[];
    trailIds?: UUID[];
    app?: "RunGo";
  };
};

export type HealthWorkoutImportResult = {
  imported: HealthWorkout[];
  skippedDuplicates: number;
};

export type HealthWorkoutExportResult = {
  provider: HealthProviderId;
  externalWorkoutId?: string;
  syncedAt: string;
};
