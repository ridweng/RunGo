import { Platform } from "react-native";
import type { HealthProviderPort } from "@rungo/shared";
import { AndroidHealthConnectAdapter } from "./AndroidHealthConnectAdapter";
import { AppleHealthAdapter } from "./AppleHealthAdapter";
import { MockHealthAdapter } from "./MockHealthAdapter";

export function createHealthProvider(): HealthProviderPort {
  if (Platform.OS === "ios") return new AppleHealthAdapter();
  if (Platform.OS === "android") return new AndroidHealthConnectAdapter();
  return new MockHealthAdapter();
}
