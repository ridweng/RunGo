import { z } from "zod";

export const apiEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().int().positive().default(3001),
  API_PUBLIC_URL: z.string().url().default("http://localhost:3001"),
  API_CORS_ORIGINS: z.string().default("http://localhost:5173"),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1).default("redis://localhost:6379"),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_TTL: z.string().default("15m"),
  JWT_REFRESH_TTL: z.string().default("30d"),
  PASSWORD_PEPPER: z.string().min(16),
  ADMIN_EMAIL: z.string().email().default("admin@rungo.local"),
  ADMIN_PASSWORD: z.string().min(12).default("ChangeMe123!"),
});

export type ApiEnv = z.infer<typeof apiEnvSchema>;

export const parseCorsOrigins = (value: string) =>
  value
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

export const publicCities = [
  {
    name: "London",
    country: "United Kingdom",
    latitude: 51.5072,
    longitude: -0.1276,
  },
  {
    name: "Santiago",
    country: "Chile",
    latitude: -33.4489,
    longitude: -70.6693,
  },
] as const;
