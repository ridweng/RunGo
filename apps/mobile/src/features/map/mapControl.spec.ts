import test from "node:test";
import assert from "node:assert/strict";
import {
  buildLockedMapRegion,
  clampLockedMapRegion,
  lockedMapInteractionProps,
  LOCKED_MAP_MAX_LATITUDE_DELTA,
  LOCKED_MAP_VISIBLE_RADIUS_METERS,
  shouldRecenterLockedMap,
} from "./mapControl";

const realLocation = { latitude: 51.5072, longitude: -0.1276 };
const simulatedLocation = { latitude: -33.4489, longitude: -70.6693 };

test("locked map disables dragging but keeps zoom enabled", () => {
  assert.equal(lockedMapInteractionProps.scrollEnabled, false);
  assert.equal(lockedMapInteractionProps.zoomEnabled, true);
});

test("locked map applies an approximately 350m visible radius zoom-out limit", () => {
  assert.equal(LOCKED_MAP_VISIBLE_RADIUS_METERS, 350);
  assert.ok(LOCKED_MAP_MAX_LATITUDE_DELTA > 0.006 && LOCKED_MAP_MAX_LATITUDE_DELTA < 0.0064);
});

test("locked map clamps zoom-out and recenters on the real location", () => {
  const region = clampLockedMapRegion(realLocation, {
    latitude: 40,
    longitude: 10,
    latitudeDelta: 0.04,
    longitudeDelta: 0.04,
  });

  assert.equal(region.latitude, realLocation.latitude);
  assert.equal(region.longitude, realLocation.longitude);
  assert.equal(region.latitudeDelta, LOCKED_MAP_MAX_LATITUDE_DELTA);
});

test("locked map centers on simulated location when simulator is active", () => {
  const region = buildLockedMapRegion(simulatedLocation);

  assert.equal(region.latitude, simulatedLocation.latitude);
  assert.equal(region.longitude, simulatedLocation.longitude);
});

test("locked map recenters only after meaningful movement to avoid jitter", () => {
  assert.equal(shouldRecenterLockedMap(realLocation, { latitude: 51.507201, longitude: -0.1276 }), false);
  assert.equal(shouldRecenterLockedMap(realLocation, { latitude: 51.5073, longitude: -0.1276 }), true);
});
