import type { Coordinates, GeoJsonLineString, GeoJsonPolygon, GpsPoint } from "@rungo/types";
export * from "./health/index.js";

const EARTH_RADIUS_METERS = 6_371_000;

const toRadians = (value: number) => (value * Math.PI) / 180;

export function haversineDistanceMeters(a: Coordinates, b: Coordinates): number {
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);
  const deltaLat = toRadians(b.latitude - a.latitude);
  const deltaLon = toRadians(b.longitude - a.longitude);

  const h =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;

  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(h));
}

export function calculateTraceDistanceMeters(points: GpsPoint[]): number {
  return points.slice(1).reduce((total, point, index) => {
    const previous = points[index];
    if (!previous) return total;
    return total + haversineDistanceMeters(previous, point);
  }, 0);
}

export function calculateAveragePaceSecondsPerKm(
  distanceMeters: number,
  durationSeconds: number,
): number {
  if (distanceMeters <= 0 || durationSeconds <= 0) return 0;
  return durationSeconds / (distanceMeters / 1000);
}

export function lineStringToCoordinates(line: GeoJsonLineString): Coordinates[] {
  return line.coordinates.map(([longitude, latitude]) => ({ latitude, longitude }));
}

export function polygonToCoordinates(polygon: GeoJsonPolygon): Coordinates[] {
  return polygon.coordinates[0]?.map(([longitude, latitude]) => ({ latitude, longitude })) ?? [];
}

export function isPointInPolygon(point: Coordinates, polygon: Coordinates[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i]?.longitude ?? 0;
    const yi = polygon[i]?.latitude ?? 0;
    const xj = polygon[j]?.longitude ?? 0;
    const yj = polygon[j]?.latitude ?? 0;

    const intersects =
      yi > point.latitude !== yj > point.latitude &&
      point.longitude < ((xj - xi) * (point.latitude - yi)) / (yj - yi || Number.EPSILON) + xi;

    if (intersects) inside = !inside;
  }
  return inside;
}

export function nearestPointDistanceMeters(point: Coordinates, path: Coordinates[]): number {
  if (path.length === 0) return Number.POSITIVE_INFINITY;
  return Math.min(...path.map((pathPoint) => haversineDistanceMeters(point, pathPoint)));
}

export function formatPace(secondsPerKm: number): string {
  if (!Number.isFinite(secondsPerKm) || secondsPerKm <= 0) return "--";
  const minutes = Math.floor(secondsPerKm / 60);
  const seconds = Math.round(secondsPerKm % 60)
    .toString()
    .padStart(2, "0");
  return `${minutes}:${seconds}/km`;
}
