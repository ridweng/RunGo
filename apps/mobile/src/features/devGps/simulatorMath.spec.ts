import test from "node:test";
import assert from "node:assert/strict";
import { advanceSimulatedCoordinates, buildGpsPoint, isDevGpsSimulatorAvailable, resolveLocationSource } from "./simulatorMath";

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

test("start run uses the simulated source only when it is enabled and available", () => {
  assert.equal(resolveLocationSource(false, true), "REAL");
  assert.equal(resolveLocationSource(true, false), "REAL");
  assert.equal(resolveLocationSource(true, true), "SIMULATED");
});

test("generated simulated GPS points include ISO timestamps", () => {
  const point = buildGpsPoint({ latitude: 51.5, longitude: -0.1, speedMetersPerSecond: 3 }, Date.UTC(2026, 3, 28, 10, 0, 0), "SIMULATED");
  assert.match(point.timestamp, /^2026-04-28T10:00:00.000Z$/);
});
