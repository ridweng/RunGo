import test from "node:test";
import assert from "node:assert/strict";
import {
  advanceSimulatedCoordinates,
  buildGpsPoint,
  distanceBetweenPointsMeters,
  isDevGpsSimulatorAvailable,
  isMovementVectorActive,
  moveSimulatedPointTo,
  resolveLocationSource,
  vectorTowardTarget,
  vectorFromJoystickGesture,
} from "./simulatorMath";

test("simulator stays hidden unless env and user capability are both enabled", () => {
  assert.equal(isDevGpsSimulatorAvailable(false, false), false);
  assert.equal(isDevGpsSimulatorAvailable(true, false), false);
  assert.equal(isDevGpsSimulatorAvailable(false, true), false);
  assert.equal(isDevGpsSimulatorAvailable(true, true), true);
});

test("trackpad movement advances simulated coordinates", () => {
  const next = advanceSimulatedCoordinates({ latitude: 51.5072, longitude: -0.1276 }, { x: 1, y: 0 }, 3, 1000, 6);
  assert.notEqual(next.longitude, -0.1276);
  assert.equal(next.latitude, 51.5072);
});

test("movement speed changes the distance moved", () => {
  const slow = advanceSimulatedCoordinates({ latitude: 51.5072, longitude: -0.1276 }, { x: 1, y: 0 }, 1.4, 1000, 6);
  const fast = advanceSimulatedCoordinates({ latitude: 51.5072, longitude: -0.1276 }, { x: 1, y: 0 }, 4.5, 1000, 6);
  assert.ok(Math.abs(fast.longitude + 0.1276) > Math.abs(slow.longitude + 0.1276));
});

test("gamepad gesture maps drag direction into a bounded movement vector", () => {
  const vector = vectorFromJoystickGesture(60, -22);
  assert.ok(vector.x > 0);
  assert.ok(vector.y > 0);
  assert.ok(Math.hypot(vector.x, vector.y) <= 1);
});

test("gamepad release stops movement", () => {
  assert.equal(isMovementVectorActive({ x: 0.4, y: 0 }), true);
  assert.equal(isMovementVectorActive({ x: 0, y: 0 }), false);
});

test("start run uses the simulated source only when it is enabled and available", () => {
  assert.equal(resolveLocationSource(false, true), "REAL");
  assert.equal(resolveLocationSource(true, false), "REAL");
  assert.equal(resolveLocationSource(true, true), "SIMULATED");
});

test("generated simulated GPS points include ISO timestamps", () => {
  const point = buildGpsPoint({ latitude: 51.5, longitude: -0.1, speedMetersPerSecond: 3 }, Date.UTC(2026, 3, 28, 10, 0, 0), "SIMULATED");
  assert.match(point.timestamp, /^2026-04-28T10:00:00.000Z$/);
});

test("tap-to-move replaces the simulated coordinates immediately", () => {
  const next = moveSimulatedPointTo({ latitude: 51.5, longitude: -0.1, altitudeMeters: 25 }, { latitude: 51.51, longitude: -0.12 }, 65);
  assert.deepEqual(next, {
    latitude: 51.51,
    longitude: -0.12,
    accuracyMeters: 65,
    altitudeMeters: 25,
  });
});

test("target-following vector moves the simulated point closer to the clicked destination", () => {
  const start = { latitude: 51.5, longitude: -0.1 };
  const target = { latitude: 51.5004, longitude: -0.0994 };
  const next = advanceSimulatedCoordinates(start, vectorTowardTarget(start, target), 3, 1000, 6);
  assert.ok(distanceBetweenPointsMeters(next, target) < distanceBetweenPointsMeters(start, target));
});
