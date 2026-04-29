import type { GpsPoint, LocationSource } from "@rungo/types";
import type { GpsLocationSnapshot } from "../../hooks/useGpsAccess";

export type SimulatorSpeedPreset = "walk" | "jog" | "run" | "custom";

export const DEV_GPS_SPEEDS: Record<Exclude<SimulatorSpeedPreset, "custom">, number> = {
  walk: 1.4,
  jog: 2.8,
  run: 4.5,
};

export const LONDON_DEV_JUMP = { latitude: 51.5072, longitude: -0.1276 };
export const SANTIAGO_DEV_JUMP = { latitude: -33.4489, longitude: -70.6693 };

export type MovementVector = {
  x: number;
  y: number;
};

export type LocationPoint = {
  latitude: number;
  longitude: number;
  accuracyMeters?: number;
  altitudeMeters?: number;
  speedMetersPerSecond?: number;
};

const EARTH_RADIUS_METERS = 6_378_137;

export const isDevGpsSimulatorAvailable = (envEnabled: boolean, userCanUse: boolean) => envEnabled && userCanUse;

export const resolveLocationSource = (simulatorEnabled: boolean, simulatorAvailable: boolean): LocationSource =>
  simulatorEnabled && simulatorAvailable ? "SIMULATED" : "REAL";

export const clampVector = (vector: MovementVector, max = 1): MovementVector => {
  const length = Math.hypot(vector.x, vector.y);
  if (!length || length <= max) return vector;
  return { x: vector.x / length, y: vector.y / length };
};

export const advanceSimulatedCoordinates = (
  point: LocationPoint,
  vector: MovementVector,
  speedMetersPerSecond: number,
  elapsedMs: number,
  accuracyMeters?: number,
): LocationPoint => {
  const normalized = clampVector(vector);
  const distanceMeters = speedMetersPerSecond * (elapsedMs / 1000);
  const northMeters = normalized.y * distanceMeters;
  const eastMeters = normalized.x * distanceMeters;
  const latitude = point.latitude + (northMeters / EARTH_RADIUS_METERS) * (180 / Math.PI);
  const longitude =
    point.longitude + (eastMeters / (EARTH_RADIUS_METERS * Math.cos((point.latitude * Math.PI) / 180))) * (180 / Math.PI);
  return {
    latitude,
    longitude,
    speedMetersPerSecond,
    ...(accuracyMeters != null ? { accuracyMeters } : {}),
    ...(point.altitudeMeters != null ? { altitudeMeters: point.altitudeMeters } : {}),
  };
};

export const snapshotToPoint = (snapshot: GpsLocationSnapshot | null, accuracyOverride?: number): LocationPoint | null => {
  if (!snapshot) return null;
  const accuracyMeters = accuracyOverride ?? snapshot.coords.accuracy ?? undefined;
  return {
    latitude: snapshot.coords.latitude,
    longitude: snapshot.coords.longitude,
    ...(accuracyMeters != null ? { accuracyMeters } : {}),
    ...(snapshot.coords.altitude != null ? { altitudeMeters: snapshot.coords.altitude } : {}),
    ...(snapshot.coords.speed != null ? { speedMetersPerSecond: snapshot.coords.speed } : {}),
  };
};

export const buildGpsPoint = (point: LocationPoint, timestamp: number, locationSource: LocationSource): GpsPoint => ({
  latitude: point.latitude,
  longitude: point.longitude,
  timestamp: new Date(timestamp).toISOString(),
  ...(point.accuracyMeters != null ? { accuracyMeters: point.accuracyMeters } : {}),
  ...(point.altitudeMeters != null ? { altitudeMeters: point.altitudeMeters } : {}),
  ...(point.speedMetersPerSecond != null ? { speedMetersPerSecond: point.speedMetersPerSecond } : {}),
  ...(locationSource === "SIMULATED" && point.accuracyMeters == null ? { accuracyMeters: 6 } : {}),
});
