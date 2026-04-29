import test from "node:test";
import assert from "node:assert/strict";
import { canUseTapToMove, getDevOverlayStatus, isDevOverlayVisible, resolveDevOverlayPanels } from "./devOverlay";

test("dev overlay stays hidden for normal users", () => {
  assert.equal(isDevOverlayVisible(true, false), false);
});

test("dev overlay stays hidden when the env flag is false", () => {
  assert.equal(isDevOverlayVisible(false, true), false);
});

test("dev overlay is visible for the authorized dev account", () => {
  assert.equal(isDevOverlayVisible(true, true), true);
});

test("collapsed overlay hides both GPS and debug panels", () => {
  const state = resolveDevOverlayPanels(false, "GPS");
  assert.deepEqual(state, {
    expanded: false,
    showGpsPanel: false,
    showDebugPanel: false,
  });
});

test("expanded overlay renders only the active tab content", () => {
  assert.deepEqual(resolveDevOverlayPanels(true, "GPS"), {
    expanded: true,
    showGpsPanel: true,
    showDebugPanel: false,
  });
  assert.deepEqual(resolveDevOverlayPanels(true, "DEBUG"), {
    expanded: true,
    showGpsPanel: false,
    showDebugPanel: true,
  });
});

test("tap-to-move is disabled when the simulator is off", () => {
  assert.equal(canUseTapToMove(true, false), false);
});

test("tap-to-move is disabled for normal users", () => {
  assert.equal(canUseTapToMove(false, true), false);
});

test("status badge follows the active location source", () => {
  assert.equal(getDevOverlayStatus("REAL"), "REAL");
  assert.equal(getDevOverlayStatus("SIMULATED"), "SIM");
});
