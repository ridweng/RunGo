import type { HealthPermissionStatus, HealthProviderId } from "./HealthPermissionStatus.js";
import type { HealthWorkout, HealthWorkoutExportResult, HealthWorkoutImportResult } from "./HealthWorkout.js";

export type HealthProviderCapabilities = {
  provider: HealthProviderId;
  displayName: string;
  platform: "ios" | "android" | "external" | "mock";
  supportsRead: boolean;
  supportsWrite: boolean;
  supportsRoute: boolean;
  supportsHeartRate: boolean;
  supportsCalories: boolean;
  supportsSteps: boolean;
  futureProvider?: boolean;
};

export interface HealthProviderPort {
  getCapabilities(): HealthProviderCapabilities;
  isAvailable(): Promise<boolean>;
  getPermissionStatus(): Promise<HealthPermissionStatus>;
  requestPermissions(options: { read: boolean; write: boolean }): Promise<HealthPermissionStatus>;
  disconnect(): Promise<HealthPermissionStatus>;
  importWorkouts(since?: string): Promise<HealthWorkoutImportResult>;
  exportWorkout(workout: HealthWorkout): Promise<HealthWorkoutExportResult>;
}
