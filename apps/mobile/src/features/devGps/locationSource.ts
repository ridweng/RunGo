import type { GpsPoint } from "@rungo/types";
import type { LocationPoint } from "./simulatorMath";

export function selectActiveLocation(input: {
  simulatorEnabled: boolean;
  simulatedLocation: LocationPoint | null;
  realLocation: LocationPoint | null;
}) {
  return input.simulatorEnabled ? input.simulatedLocation : input.realLocation;
}

export function selectMarkerCoordinate(input: {
  simulatorEnabled: boolean;
  simulatedLocation: LocationPoint | null;
  realLocation: LocationPoint | null;
}) {
  return selectActiveLocation(input);
}

export function shouldAppendRunTracePoint(lastPoint: GpsPoint | null | undefined, nextPoint: GpsPoint, minimumDistanceMeters = 0.6, minimumElapsedMs = 500) {
  if (!lastPoint) return true;
  if (lastPoint.timestamp === nextPoint.timestamp) return false;

  const elapsedMs = Math.abs(new Date(nextPoint.timestamp).getTime() - new Date(lastPoint.timestamp).getTime());
  const movedMeters = distanceMeters(lastPoint, nextPoint);

  return movedMeters >= minimumDistanceMeters || elapsedMs >= minimumElapsedMs;
}

function distanceMeters(a: Pick<GpsPoint, "latitude" | "longitude">, b: Pick<GpsPoint, "latitude" | "longitude">) {
  const earthRadius = 6_371_000;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
  const lat1 = (a.latitude * Math.PI) / 180;
  const lat2 = (b.latitude * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * earthRadius * Math.asin(Math.sqrt(h));
}
