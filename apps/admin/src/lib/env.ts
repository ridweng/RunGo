import { adminEnvSchema } from "@rungo/config";

export const adminEnv = adminEnvSchema.parse({
  VITE_API_URL: import.meta.env.VITE_API_URL ?? "http://localhost:3001",
  VITE_APP_ENV: import.meta.env.VITE_APP_ENV ?? "development",
});

