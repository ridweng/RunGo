import type { LocationSource } from "@rungo/types";

export type DevOverlayTab = "GPS" | "DEBUG";

export function isDevOverlayVisible(envEnabled: boolean, userCanUseDevGpsSimulator: boolean) {
  return envEnabled && userCanUseDevGpsSimulator;
}

export function getDevOverlayStatus(locationSource: LocationSource) {
  return locationSource === "SIMULATED" ? "SIM" : "REAL";
}

export function resolveDevOverlayPanels(expanded: boolean, activeTab: DevOverlayTab) {
  return {
    expanded,
    showGpsPanel: expanded && activeTab === "GPS",
    showDebugPanel: expanded && activeTab === "DEBUG",
  };
}

export function canUseTapToMove(simulatorAvailable: boolean, simulatorEnabled: boolean) {
  return simulatorAvailable && simulatorEnabled;
}
