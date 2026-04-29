import test from "node:test";
import assert from "node:assert/strict";
import { resolveFinishRunErrorMessage } from "./finishError";

test("returns a dev-specific validation message for simulated runs", () => {
  const message = resolveFinishRunErrorMessage({
    isDevSimulatorRun: true,
    apiMessage: "GPS trace failed validation. Move outdoors and try again.",
    devSimulatorMessage: "Simulated run failed validation. Adjust the dev GPS route and try again.",
    fallbackMessage: "Try again.",
  });

  assert.equal(message, "Simulated run failed validation. Adjust the dev GPS route and try again.");
});

test("keeps the backend message for real GPS runs", () => {
  const message = resolveFinishRunErrorMessage({
    isDevSimulatorRun: false,
    apiMessage: "GPS trace failed validation. Move outdoors and try again.",
    devSimulatorMessage: "Simulated run failed validation. Adjust the dev GPS route and try again.",
    fallbackMessage: "Try again.",
  });

  assert.equal(message, "GPS trace failed validation. Move outdoors and try again.");
});

test("falls back cleanly when there is no api message", () => {
  const message = resolveFinishRunErrorMessage({
    isDevSimulatorRun: true,
    apiMessage: null,
    devSimulatorMessage: "Simulated run failed validation. Adjust the dev GPS route and try again.",
    fallbackMessage: "Try again.",
  });

  assert.equal(message, "Try again.");
});
