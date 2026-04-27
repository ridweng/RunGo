CREATE TYPE "HealthProvider" AS ENUM ('APPLE_HEALTH', 'ANDROID_HEALTH_CONNECT', 'GARMIN', 'FITBIT', 'STRAVA', 'POLAR', 'SUUNTO', 'COROS', 'WAHOO', 'MOCK');
CREATE TYPE "HealthPlatform" AS ENUM ('ios', 'android', 'external', 'mock');
CREATE TYPE "ExternalSyncStatus" AS ENUM ('NOT_SYNCED', 'SYNCED', 'FAILED', 'PARTIAL', 'IMPORTED');
CREATE TYPE "HealthSyncDirection" AS ENUM ('IMPORT', 'EXPORT');
CREATE TYPE "HealthSyncStatus" AS ENUM ('SUCCESS', 'FAILED', 'PARTIAL');

ALTER TYPE "UsageEventType" ADD VALUE IF NOT EXISTS 'HEALTH_CONNECTED';
ALTER TYPE "UsageEventType" ADD VALUE IF NOT EXISTS 'HEALTH_DISCONNECTED';
ALTER TYPE "UsageEventType" ADD VALUE IF NOT EXISTS 'HEALTH_SYNCED';

ALTER TABLE "Run"
  ADD COLUMN "externalProvider" "HealthProvider",
  ADD COLUMN "externalWorkoutId" TEXT,
  ADD COLUMN "externalSyncStatus" "ExternalSyncStatus" NOT NULL DEFAULT 'NOT_SYNCED',
  ADD COLUMN "syncedToHealthAt" TIMESTAMP(3),
  ADD COLUMN "importedFromHealthAt" TIMESTAMP(3),
  ADD COLUMN "heartRateAvg" DOUBLE PRECISION,
  ADD COLUMN "heartRateMax" DOUBLE PRECISION,
  ADD COLUMN "caloriesBurned" DOUBLE PRECISION,
  ADD COLUMN "steps" INTEGER,
  ADD COLUMN "sourceDevice" TEXT;

CREATE TABLE "HealthConnection" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL,
  "provider" "HealthProvider" NOT NULL,
  "platform" "HealthPlatform" NOT NULL,
  "permissionsGranted" BOOLEAN NOT NULL DEFAULT false,
  "importEnabled" BOOLEAN NOT NULL DEFAULT false,
  "exportEnabled" BOOLEAN NOT NULL DEFAULT false,
  "lastSyncAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "HealthConnection_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "HealthSyncLog" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL,
  "provider" "HealthProvider" NOT NULL,
  "direction" "HealthSyncDirection" NOT NULL,
  "status" "HealthSyncStatus" NOT NULL,
  "message" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "HealthSyncLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Run_externalProvider_idx" ON "Run"("externalProvider");
CREATE UNIQUE INDEX "Run_externalProvider_externalWorkoutId_key" ON "Run"("externalProvider", "externalWorkoutId");
CREATE UNIQUE INDEX "HealthConnection_userId_provider_key" ON "HealthConnection"("userId", "provider");
CREATE INDEX "HealthConnection_provider_idx" ON "HealthConnection"("provider");
CREATE INDEX "HealthConnection_platform_idx" ON "HealthConnection"("platform");
CREATE INDEX "HealthSyncLog_userId_createdAt_idx" ON "HealthSyncLog"("userId", "createdAt");
CREATE INDEX "HealthSyncLog_provider_status_idx" ON "HealthSyncLog"("provider", "status");
CREATE INDEX "HealthSyncLog_direction_createdAt_idx" ON "HealthSyncLog"("direction", "createdAt");

ALTER TABLE "HealthConnection" ADD CONSTRAINT "HealthConnection_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HealthSyncLog" ADD CONSTRAINT "HealthSyncLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
