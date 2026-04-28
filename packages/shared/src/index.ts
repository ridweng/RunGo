import type { Coordinates, GeoJsonLineString, GeoJsonPolygon, GpsPoint } from "@rungo/types";
export * from "./health/index.js";

const EARTH_RADIUS_METERS = 6_371_000;
const DEFAULT_GRID_SIZE_METERS = 85;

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

export function gridKeyForPoint(point: Coordinates, sizeMeters = DEFAULT_GRID_SIZE_METERS): string {
  const latStep = sizeMeters / 111_320;
  const lonStep = sizeMeters / (111_320 * Math.max(Math.cos(toRadians(point.latitude)), 0.2));
  const row = Math.floor(point.latitude / latStep);
  const col = Math.floor(point.longitude / lonStep);
  return `${row}:${col}`;
}

export function gridCenterForKey(gridKey: string, referenceLatitude: number, sizeMeters = DEFAULT_GRID_SIZE_METERS): Coordinates {
  const [rowText, colText] = gridKey.split(":");
  const row = Number(rowText);
  const col = Number(colText);
  const latStep = sizeMeters / 111_320;
  const latitude = (row + 0.5) * latStep;
  const lonStep = sizeMeters / (111_320 * Math.max(Math.cos(toRadians(referenceLatitude || latitude)), 0.2));
  const longitude = (col + 0.5) * lonStep;
  return { latitude, longitude };
}

export function hexLikePolygon(center: Coordinates, sizeMeters = DEFAULT_GRID_SIZE_METERS): GeoJsonPolygon {
  const radiusLat = (sizeMeters / 2) / 111_320;
  const radiusLon = (sizeMeters / 2) / (111_320 * Math.max(Math.cos(toRadians(center.latitude)), 0.2));
  const coordinates: [number, number][] = Array.from({ length: 6 }, (_, index) => {
    const angle = (Math.PI / 3) * index + Math.PI / 6;
    return [
      center.longitude + Math.cos(angle) * radiusLon,
      center.latitude + Math.sin(angle) * radiusLat,
    ];
  });
  coordinates.push(coordinates[0]!);
  return { type: "Polygon", coordinates: [coordinates] };
}

export function traceCoverageRatio(trace: GpsPoint[], path: Coordinates[], matchDistanceMeters: number): number {
  if (path.length === 0) return 0;
  const matched = path.filter((pathPoint) => trace.some((point) => haversineDistanceMeters(point, pathPoint) <= matchDistanceMeters)).length;
  return matched / path.length;
}

export function secondsInsidePolygon(trace: GpsPoint[], polygon: Coordinates[]): number {
  let total = 0;
  for (let index = 1; index < trace.length; index += 1) {
    const previous = trace[index - 1];
    const current = trace[index];
    if (!previous || !current) continue;
    if (!isPointInPolygon(previous, polygon) || !isPointInPolygon(current, polygon)) continue;
    const delta = (new Date(current.timestamp).getTime() - new Date(previous.timestamp).getTime()) / 1000;
    if (Number.isFinite(delta) && delta > 0 && delta < 300) total += delta;
  }
  return total;
}

export function formatPace(secondsPerKm: number): string {
  if (!Number.isFinite(secondsPerKm) || secondsPerKm <= 0) return "--";
  const minutes = Math.floor(secondsPerKm / 60);
  const seconds = Math.round(secondsPerKm % 60)
    .toString()
    .padStart(2, "0");
  return `${minutes}:${seconds}/km`;
}
