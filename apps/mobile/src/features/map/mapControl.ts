export type MapPoint = {
  latitude: number;
  longitude: number;
};

export type LockedMapRegion = MapPoint & {
  latitudeDelta: number;
  longitudeDelta: number;
};

const METERS_PER_LATITUDE_DEGREE = 111_320;

export const LOCKED_MAP_VISIBLE_RADIUS_METERS = 350;
export const LOCKED_MAP_MAX_LATITUDE_DELTA = (LOCKED_MAP_VISIBLE_RADIUS_METERS * 2) / METERS_PER_LATITUDE_DEGREE;
export const LOCKED_MAP_INITIAL_LATITUDE_DELTA = LOCKED_MAP_MAX_LATITUDE_DELTA;
export const LOCKED_MAP_MIN_LATITUDE_DELTA = 0.0006;

export const lockedMapInteractionProps = {
  scrollEnabled: false,
  zoomEnabled: true,
  rotateEnabled: false,
  pitchEnabled: false,
} as const;

export function longitudeDeltaForLatitude(latitude: number, latitudeDelta = LOCKED_MAP_INITIAL_LATITUDE_DELTA) {
  const latitudeRadians = (latitude * Math.PI) / 180;
  const longitudeScale = Math.max(Math.cos(latitudeRadians), 0.2);
  return latitudeDelta / longitudeScale;
}

export function buildLockedMapRegion(point: MapPoint, latitudeDelta = LOCKED_MAP_INITIAL_LATITUDE_DELTA): LockedMapRegion {
  const clampedLatitudeDelta = clampLatitudeDelta(latitudeDelta);
  return {
    latitude: point.latitude,
    longitude: point.longitude,
    latitudeDelta: clampedLatitudeDelta,
    longitudeDelta: longitudeDeltaForLatitude(point.latitude, clampedLatitudeDelta),
  };
}

export function clampLockedMapRegion(point: MapPoint, requestedRegion: LockedMapRegion): LockedMapRegion {
  const latitudeDelta = clampLatitudeDelta(requestedRegion.latitudeDelta);
  const requestedLongitudeDelta = Math.max(requestedRegion.longitudeDelta, longitudeDeltaForLatitude(point.latitude, LOCKED_MAP_MIN_LATITUDE_DELTA));
  const maxLongitudeDelta = longitudeDeltaForLatitude(point.latitude, LOCKED_MAP_MAX_LATITUDE_DELTA);
  return {
    latitude: point.latitude,
    longitude: point.longitude,
    latitudeDelta,
    longitudeDelta: Math.min(requestedLongitudeDelta, maxLongitudeDelta),
  };
}

export function shouldRecenterLockedMap(previous: MapPoint | null, next: MapPoint, thresholdMeters = 2) {
  if (!previous) return true;
  return distanceMeters(previous, next) >= thresholdMeters;
}

function clampLatitudeDelta(latitudeDelta: number) {
  return Math.min(Math.max(latitudeDelta, LOCKED_MAP_MIN_LATITUDE_DELTA), LOCKED_MAP_MAX_LATITUDE_DELTA);
}

function distanceMeters(a: MapPoint, b: MapPoint) {
  const earthRadius = 6_371_000;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
  const lat1 = (a.latitude * Math.PI) / 180;
  const lat2 = (b.latitude * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * earthRadius * Math.asin(Math.sqrt(h));
}
