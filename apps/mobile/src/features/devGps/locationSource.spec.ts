import test from "node:test";
import assert from "node:assert/strict";
import { selectActiveLocation, selectMarkerCoordinate, shouldAppendRunTracePoint } from "./locationSource";

test("active location selects simulated location when simulator is enabled", () => {
  const activeLocation = selectActiveLocation({
    simulatorEnabled: true,
    simulatedLocation: { latitude: 51.51, longitude: -0.12 },
    realLocation: { latitude: 51.5, longitude: -0.1 },
  });

  assert.deepEqual(activeLocation, { latitude: 51.51, longitude: -0.12 });
});

test("active location selects real location when simulator is disabled", () => {
  const activeLocation = selectActiveLocation({
    simulatorEnabled: false,
    simulatedLocation: { latitude: 51.51, longitude: -0.12 },
    realLocation: { latitude: 51.5, longitude: -0.1 },
  });

  assert.deepEqual(activeLocation, { latitude: 51.5, longitude: -0.1 });
});

test("marker coordinate selector returns the active location", () => {
  const markerCoordinate = selectMarkerCoordinate({
    simulatorEnabled: true,
    simulatedLocation: { latitude: -33.4489, longitude: -70.6693 },
    realLocation: { latitude: 51.5072, longitude: -0.1276 },
  });

  assert.deepEqual(markerCoordinate, { latitude: -33.4489, longitude: -70.6693 });
});

test("run trace receives simulated points while running", () => {
  const firstPoint = {
    latitude: 51.5,
    longitude: -0.1,
    timestamp: "2026-04-29T10:00:00.000Z",
    accuracyMeters: 6,
  };
  const secondPoint = {
    latitude: 51.50002,
    longitude: -0.10002,
    timestamp: "2026-04-29T10:00:00.600Z",
    accuracyMeters: 6,
  };

  assert.equal(shouldAppendRunTracePoint(firstPoint, secondPoint), true);
});

test("releasing movement stops updates when the point does not change", () => {
  const firstPoint = {
    latitude: 51.5,
    longitude: -0.1,
    timestamp: "2026-04-29T10:00:00.000Z",
    accuracyMeters: 6,
  };
  const secondPoint = {
    latitude: 51.5,
    longitude: -0.1,
    timestamp: "2026-04-29T10:00:00.200Z",
    accuracyMeters: 6,
  };

  assert.equal(shouldAppendRunTracePoint(firstPoint, secondPoint), false);
});
