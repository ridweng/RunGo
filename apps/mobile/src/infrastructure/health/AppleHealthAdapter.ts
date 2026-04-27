import type { HealthPermissionStatus, HealthProviderCapabilities, HealthProviderPort, HealthWorkout, HealthWorkoutExportResult, HealthWorkoutImportResult } from "@rungo/shared";
import { getHealthPreferences, setHealthPreferences } from "./healthPreferences";

type AppleHealthKitModule = {
  Constants?: {
    Permissions?: Record<string, string>;
  };
  initHealthKit?: (permissions: Record<string, unknown>, callback: (error?: string) => void) => void;
  saveWorkout?: (workout: Record<string, unknown>, callback: (error?: string, result?: unknown) => void) => void;
};

async function loadAppleHealthKit(): Promise<AppleHealthKitModule | null> {
  try {
    const module = await import("react-native-health");
    return (module.default ?? module) as unknown as AppleHealthKitModule;
  } catch {
    return null;
  }
}

export class AppleHealthAdapter implements HealthProviderPort {
  getCapabilities(): HealthProviderCapabilities {
    return {
      provider: "APPLE_HEALTH",
      displayName: "Apple Health",
      platform: "ios",
      supportsRead: true,
      supportsWrite: true,
      supportsRoute: true,
      supportsHeartRate: true,
      supportsCalories: true,
      supportsSteps: true,
    };
  }

  async isAvailable() {
    return Boolean(await loadAppleHealthKit());
  }

  async getPermissionStatus(): Promise<HealthPermissionStatus> {
    const available = await this.isAvailable();
    const preferences = await getHealthPreferences();
    return {
      provider: "APPLE_HEALTH",
      platform: "ios",
      state: available ? (preferences.provider === "APPLE_HEALTH" ? "granted" : "notDetermined") : "unavailable",
      canRead: available && preferences.importEnabled,
      canWrite: available && preferences.exportEnabled,
      importEnabled: preferences.provider === "APPLE_HEALTH" && preferences.importEnabled,
      exportEnabled: preferences.provider === "APPLE_HEALTH" && preferences.exportEnabled,
      lastSyncAt: preferences.provider === "APPLE_HEALTH" ? preferences.lastSyncAt : null,
      ...(available ? {} : { message: "Install a native build with Apple HealthKit support enabled." }),
    };
  }

  async requestPermissions(options: { read: boolean; write: boolean }) {
    const healthKit = await loadAppleHealthKit();
    if (!healthKit?.initHealthKit) return this.getPermissionStatus();

    const permissions = healthKit.Constants?.Permissions ?? {};
    await new Promise<void>((resolve, reject) => {
      healthKit.initHealthKit?.(
        {
          permissions: {
            read: options.read
              ? [permissions.Workout, permissions.DistanceWalkingRunning, permissions.ActiveEnergyBurned, permissions.HeartRate, permissions.StepCount, permissions.WorkoutRoute].filter(Boolean)
              : [],
            write: options.write ? [permissions.Workout, permissions.DistanceWalkingRunning, permissions.ActiveEnergyBurned].filter(Boolean) : [],
          },
        },
        (error?: string) => (error ? reject(new Error(error)) : resolve()),
      );
    });

    await setHealthPreferences({
      provider: "APPLE_HEALTH",
      importEnabled: options.read,
      exportEnabled: options.write,
      lastSyncAt: null,
    });
    return this.getPermissionStatus();
  }

  async disconnect() {
    await setHealthPreferences({ provider: null, importEnabled: false, exportEnabled: false, lastSyncAt: null });
    return this.getPermissionStatus();
  }

  async importWorkouts(): Promise<HealthWorkoutImportResult> {
    return { imported: [], skippedDuplicates: 0 };
  }

  async exportWorkout(workout: HealthWorkout): Promise<HealthWorkoutExportResult> {
    const healthKit = await loadAppleHealthKit();
    if (!healthKit?.saveWorkout) throw new Error("Apple HealthKit is not available in this native build.");

    await new Promise<void>((resolve, reject) => {
      healthKit.saveWorkout?.(
        {
          type: "Running",
          startDate: workout.startTime,
          endDate: workout.endTime,
          distance: workout.distanceMeters,
          energyBurned: workout.caloriesBurned,
          metadata: {
            RunGoRunId: workout.metadata?.runId,
            RunGoTerritories: workout.metadata?.territoryIds?.join(",") ?? "",
            RunGoTrails: workout.metadata?.trailIds?.join(",") ?? "",
          },
        },
        (error?: string) => (error ? reject(new Error(error)) : resolve()),
      );
    });

    const syncedAt = new Date().toISOString();
    const preferences = await getHealthPreferences();
    await setHealthPreferences({ ...preferences, lastSyncAt: syncedAt });
    return { provider: "APPLE_HEALTH", syncedAt };
  }
}
