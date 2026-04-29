export function resolveFinishRunErrorMessage(input: {
  isDevSimulatorRun: boolean;
  apiMessage: string | null;
  devSimulatorMessage: string;
  fallbackMessage: string;
}) {
  if (!input.apiMessage) return input.fallbackMessage;
  if (input.isDevSimulatorRun && input.apiMessage.includes("GPS trace failed validation")) {
    return input.devSimulatorMessage;
  }
  return input.apiMessage;
}
