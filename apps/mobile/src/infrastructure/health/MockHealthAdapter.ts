import type { HealthPermissionStatus, HealthProviderCapabilities, HealthProviderPort, HealthWorkout, HealthWorkoutExportResult, HealthWorkoutImportResult } from "@rungo/shared";

export class MockHealthAdapter implements HealthProviderPort {
  getCapabilities(): HealthProviderCapabilities {
    return {
      provider: "MOCK",
      displayName: "Health sync unavailable",
      platform: "mock",
      supportsRead: false,
      supportsWrite: false,
      supportsRoute: false,
      supportsHeartRate: false,
      supportsCalories: false,
      supportsSteps: false,
    };
  }

  async isAvailable() {
    return false;
  }

  async getPermissionStatus(): Promise<HealthPermissionStatus> {
    return {
      provider: "MOCK",
      platform: "mock",
      state: "unavailable",
      canRead: false,
      canWrite: false,
      importEnabled: false,
      exportEnabled: false,
      lastSyncAt: null,
      message: "Health integrations are not available on this platform.",
    };
  }

  async requestPermissions() {
    return this.getPermissionStatus();
  }

  async disconnect() {
    return this.getPermissionStatus();
  }

  async importWorkouts(): Promise<HealthWorkoutImportResult> {
    return { imported: [], skippedDuplicates: 0 };
  }

  async exportWorkout(_workout: HealthWorkout): Promise<HealthWorkoutExportResult> {
    throw new Error("Health export is unavailable on this platform.");
  }
}
