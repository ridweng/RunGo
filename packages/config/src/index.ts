import { z } from "zod";

const nodeEnvSchema = z.enum(["development", "test", "production"]).default("development");

const durationSchema = z.string().regex(/^\d+(s|m|h|d)$/i, "Expected duration format like 15m, 30d, 60s");

const appEnvSchema = z.enum(["development", "staging", "production"]).default("development");
const boolishSchema = z.preprocess((value) => {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  if (typeof value !== "string") return value;
  const normalized = value.trim().toLowerCase();
  if (["true", "1", "yes", "on", "y", "enabled"].includes(normalized)) return true;
  if (["false", "0", "no", "off", "n", "disabled", ""].includes(normalized)) return false;
  return value;
}, z.boolean());

const optionalUrl = z
  .string()
  .trim()
  .optional()
  .transform((value) => value ?? "");

const accessTokenMaxSeconds = 60 * 60;

const durationToSeconds = (duration: string): number => {
  const match = duration.match(/^(\d+)(s|m|h|d)$/i);
  if (!match) return 0;
  const amount = Number(match[1]);
  const unit = (match[2] ?? "s").toLowerCase();
  const multiplier: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };
  return amount * (multiplier[unit] ?? 1);
};

const productionUnsafeValues = new Set([
  "ChangeMe123!",
  "replace-with-a-long-random-access-secret-at-least-32-chars",
  "replace-with-a-long-random-refresh-secret-at-least-32-chars",
  "replace-with-random-pepper-at-least-16-chars",
  "local-dev-access-secret-change-before-production",
  "local-dev-refresh-secret-change-before-production",
  "local-dev-password-pepper",
]);

export const apiEnvSchema = z
  .object({
    NODE_ENV: nodeEnvSchema,
    PORT: z.coerce.number().int().positive().default(3001),
    API_PUBLIC_URL: z.string().url().default("http://localhost:3001"),
    API_CORS_ORIGINS: z.string().min(1),
    DATABASE_URL: z.string().min(1),
    REDIS_URL: z.string().min(1).default("redis://localhost:6379"),
    JWT_ACCESS_SECRET: z.string().min(32),
    JWT_REFRESH_SECRET: z.string().min(32),
    JWT_ACCESS_TTL: durationSchema.default("15m"),
    JWT_REFRESH_TTL: durationSchema.default("30d"),
    PASSWORD_PEPPER: z.string().min(16),
    ADMIN_EMAIL: z.string().email(),
    ADMIN_PASSWORD: z.string().min(12),
    COOKIE_DOMAIN: z.string().min(1).default("localhost"),
    SECURE_COOKIES: boolishSchema.default(false),
    RATE_LIMIT_TTL: z.coerce.number().int().positive().default(60),
    RATE_LIMIT_MAX: z.coerce.number().int().positive().default(120),
    LOG_LEVEL: z.enum(["fatal", "error", "warn", "log", "debug", "verbose"]).default("log"),
    ENABLE_SWAGGER: boolishSchema.default(true),
    SMTP_HOST: z.string().min(1).default("localhost"),
    SMTP_PORT: z.coerce.number().int().positive().default(1025),
    SMTP_SECURE: boolishSchema.default(false),
    SMTP_USER: z.string().optional().default(""),
    SMTP_PASSWORD: z.string().optional().default(""),
    MAIL_FROM: z.string().email().default("no-reply@rungo.local"),
    APP_PUBLIC_URL: z.string().url().default("http://localhost:3001"),
    EMAIL_VERIFICATION_TOKEN_TTL_MINUTES: z.coerce.number().int().positive().default(60),
    ENABLE_DEV_GPS_SIMULATOR: boolishSchema.default(false),
    DEV_GPS_SIMULATOR_EMAIL: z.string().trim().default(""),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV !== "production") return;

    if (!env.SECURE_COOKIES) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["SECURE_COOKIES"],
        message: "SECURE_COOKIES must be true in production.",
      });
    }

    if (!env.API_CORS_ORIGINS.split(",").map((value) => value.trim()).filter(Boolean).length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["API_CORS_ORIGINS"],
        message: "API_CORS_ORIGINS cannot be empty in production.",
      });
    }

    if (durationToSeconds(env.JWT_ACCESS_TTL) > accessTokenMaxSeconds) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["JWT_ACCESS_TTL"],
        message: "JWT_ACCESS_TTL must be 60 minutes or less in production.",
      });
    }

    const unsafePairs: Array<[keyof typeof env, string]> = [
      ["JWT_ACCESS_SECRET", env.JWT_ACCESS_SECRET],
      ["JWT_REFRESH_SECRET", env.JWT_REFRESH_SECRET],
      ["PASSWORD_PEPPER", env.PASSWORD_PEPPER],
      ["ADMIN_PASSWORD", env.ADMIN_PASSWORD],
    ];
    for (const [key, value] of unsafePairs) {
      if (productionUnsafeValues.has(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [key],
          message: `${key} uses an unsafe default value for production.`,
        });
      }
    }
  });

export type ApiEnv = z.infer<typeof apiEnvSchema>;

export const parseCorsOrigins = (value: string) =>
  value
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

export const adminEnvSchema = z.object({
  VITE_API_URL: z.string().url(),
  VITE_APP_ENV: appEnvSchema,
});

export type AdminEnv = z.infer<typeof adminEnvSchema>;

export const websiteEnvSchema = z.object({
  PUBLIC_SITE_URL: z.string().url(),
  PUBLIC_API_URL: optionalUrl,
});

export type WebsiteEnv = z.infer<typeof websiteEnvSchema>;

export const mobileEnvSchema = z.object({
  EXPO_PUBLIC_API_URL: z.string().url(),
  EXPO_PUBLIC_APP_ENV: appEnvSchema,
  EXPO_PUBLIC_MAP_PROVIDER: z.enum(["google", "apple", "osm", "mapbox", "default"]).default("default"),
  EXPO_PUBLIC_ENABLE_DEV_GPS_SIMULATOR: boolishSchema.default(false),
});

export type MobileEnv = z.infer<typeof mobileEnvSchema>;

export const validateWithSchema = <T>(schema: z.ZodType<T>, values: Record<string, unknown>): T => schema.parse(values);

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
