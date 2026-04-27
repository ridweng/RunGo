import AsyncStorage from "@react-native-async-storage/async-storage";
import type { HealthProviderId } from "@rungo/shared";

const KEY = "rungo_health_preferences";

export type HealthPreferences = {
  provider: HealthProviderId | null;
  importEnabled: boolean;
  exportEnabled: boolean;
  lastSyncAt: string | null;
};

const defaults: HealthPreferences = {
  provider: null,
  importEnabled: false,
  exportEnabled: false,
  lastSyncAt: null,
};

export async function getHealthPreferences(): Promise<HealthPreferences> {
  const raw = await AsyncStorage.getItem(KEY);
  return raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
}

export async function setHealthPreferences(next: HealthPreferences): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
}

export async function clearHealthPreferences(): Promise<void> {
  await AsyncStorage.removeItem(KEY);
}
