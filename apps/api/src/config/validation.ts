import { apiEnvSchema, validateWithSchema } from "@rungo/config";

export const validateApiEnv = (config: Record<string, unknown>) => {
  const normalized = { ...config };
  if (!normalized.PORT && normalized.API_PORT) normalized.PORT = normalized.API_PORT;
  return validateWithSchema(apiEnvSchema, normalized);
};
