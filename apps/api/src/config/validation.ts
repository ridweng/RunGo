import { apiEnvSchema } from "@rungo/config";

export const validateApiEnv = (config: Record<string, unknown>) => apiEnvSchema.parse(config);
