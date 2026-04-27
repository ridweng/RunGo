import type { HealthPermissionStatus, HealthProviderCapabilities, HealthProviderPort, HealthWorkout, HealthWorkoutExportResult, HealthWorkoutImportResult } from "@rungo/shared";
import { getHealthPreferences, setHealthPreferences } from "./healthPreferences";

type HealthConnectModule = {
  initialize?: () => Promise<boolean>;
  requestPermission?: (permissions: Array<{ accessType: "read" | "write"; recordType: string }>) => Promise<unknown>;
  insertRecords?: (records: Array<Record<string, unknown>>) => Promise<unknown>;
};

async function loadHealthConnect(): Promise<HealthConnectModule | null> {
  try {
    const module = await import("react-native-health-connect");
    return module as HealthConnectModule;
  } catch {
    return null;
  }
}

export class AndroidHealthConnectAdapter implements HealthProviderPort {
  getCapabilities(): HealthProviderCapabilities {
    return {
      provider: "ANDROID_HEALTH_CONNECT",
      displayName: "Android Health Connect",
      platform: "android",
      supportsRead: true,
      supportsWrite: true,
      supportsRoute: true,
      supportsHeartRate: true,
      supportsCalories: true,
      supportsSteps: true,
    };
  }

  async isAvailable() {
    const healthConnect = await loadHealthConnect();
    return Boolean(await healthConnect?.initialize?.());
  }

  async getPermissionStatus(): Promise<HealthPermissionStatus> {
    const available = await this.isAvailable();
    const preferences = await getHealthPreferences();
    return {
      provider: "ANDROID_HEALTH_CONNECT",
      platform: "android",
      state: available ? (preferences.provider === "ANDROID_HEALTH_CONNECT" ? "granted" : "notDetermined") : "unavailable",
      canRead: available && preferences.importEnabled,
      canWrite: available && preferences.exportEnabled,
      importEnabled: preferences.provider === "ANDROID_HEALTH_CONNECT" && preferences.importEnabled,
      exportEnabled: preferences.provider === "ANDROID_HEALTH_CONNECT" && preferences.exportEnabled,
      lastSyncAt: preferences.provider === "ANDROID_HEALTH_CONNECT" ? preferences.lastSyncAt : null,
      ...(available ? {} : { message: "Health Connect is unavailable or not included in this native build." }),
    };
  }

  async requestPermissions(options: { read: boolean; write: boolean }) {
    const healthConnect = await loadHealthConnect();
    if (!healthConnect?.requestPermission) return this.getPermissionStatus();

    const readTypes = ["ExerciseSession", "Distance", "HeartRate", "ActiveCaloriesBurned", "Steps", "Speed"];
    const writeTypes = ["ExerciseSession", "Distance", "ActiveCaloriesBurned"];
    await healthConnect.requestPermission([
      ...(options.read ? readTypes.map((recordType) => ({ accessType: "read" as const, recordType })) : []),
      ...(options.write ? writeTypes.map((recordType) => ({ accessType: "write" as const, recordType })) : []),
    ]);

    await setHealthPreferences({
      provider: "ANDROID_HEALTH_CONNECT",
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
    const healthConnect = await loadHealthConnect();
    if (!healthConnect?.insertRecords) throw new Error("Health Connect is not available in this native build.");

    await healthConnect.insertRecords([
      {
        recordType: "ExerciseSession",
        exerciseType: "running",
        startTime: workout.startTime,
        endTime: workout.endTime,
        metadata: {
          clientRecordId: workout.metadata?.runId,
          dataOrigin: "RunGo",
        },
      },
      {
        recordType: "Distance",
        startTime: workout.startTime,
        endTime: workout.endTime,
        distance: { inMeters: workout.distanceMeters },
      },
    ]);

    const syncedAt = new Date().toISOString();
    const preferences = await getHealthPreferences();
    await setHealthPreferences({ ...preferences, lastSyncAt: syncedAt });
    return { provider: "ANDROID_HEALTH_CONNECT", syncedAt };
  }
}
