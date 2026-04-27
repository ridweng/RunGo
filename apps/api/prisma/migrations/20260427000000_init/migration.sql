CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE "UserRole" AS ENUM ('USER', 'ADMIN');
CREATE TYPE "Difficulty" AS ENUM ('EASY', 'MEDIUM', 'HARD');
CREATE TYPE "RunStatus" AS ENUM ('STARTED', 'COMPLETED', 'CANCELLED');
CREATE TYPE "UsageEventType" AS ENUM ('USER_REGISTERED', 'APP_OPEN', 'LOGIN', 'ADMIN_LOGIN', 'RUN_STARTED', 'RUN_COMPLETED', 'TERRITORY_CONQUERED', 'TRAIL_CONQUERED', 'PROFILE_UPDATED', 'LOGOUT');

CREATE TABLE "Team" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "name" TEXT NOT NULL,
  "color" TEXT NOT NULL,
  "city" TEXT NOT NULL,
  "country" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Team_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "City" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "name" TEXT NOT NULL,
  "country" TEXT NOT NULL,
  "latitude" DOUBLE PRECISION NOT NULL,
  "longitude" DOUBLE PRECISION NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "City_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "User" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "email" TEXT NOT NULL,
  "username" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "role" "UserRole" NOT NULL DEFAULT 'USER',
  "country" TEXT NOT NULL,
  "city" TEXT NOT NULL,
  "teamId" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "lastLoginAt" TIMESTAMP(3),
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RefreshToken" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "revokedAt" TIMESTAMP(3),
  "replacedById" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RefreshToken_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Trail" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "cityId" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "difficulty" "Difficulty" NOT NULL,
  "distanceMeters" INTEGER NOT NULL,
  "estimatedDurationMinutes" INTEGER NOT NULL,
  "geoJsonPath" JSONB NOT NULL,
  "source" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Trail_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Territory" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "cityId" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "geoJsonPolygon" JSONB NOT NULL,
  "controlledByTeamId" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Territory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Run" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL,
  "cityId" UUID NOT NULL,
  "startedAt" TIMESTAMP(3) NOT NULL,
  "endedAt" TIMESTAMP(3),
  "distanceMeters" INTEGER NOT NULL DEFAULT 0,
  "durationSeconds" INTEGER NOT NULL DEFAULT 0,
  "averagePace" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "gpsTrace" JSONB NOT NULL DEFAULT '[]',
  "status" "RunStatus" NOT NULL DEFAULT 'STARTED',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Run_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Conquest" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL,
  "teamId" UUID NOT NULL,
  "trailId" UUID,
  "territoryId" UUID,
  "runId" UUID NOT NULL,
  "cityId" UUID NOT NULL,
  "country" TEXT NOT NULL,
  "conqueredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Conquest_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "UsageEvent" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "type" "UsageEventType" NOT NULL,
  "userId" UUID,
  "country" TEXT,
  "city" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "UsageEvent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Team_name_city_country_key" ON "Team"("name", "city", "country");
CREATE INDEX "Team_city_country_idx" ON "Team"("city", "country");
CREATE UNIQUE INDEX "City_name_country_key" ON "City"("name", "country");
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
CREATE INDEX "User_city_country_idx" ON "User"("city", "country");
CREATE INDEX "User_role_idx" ON "User"("role");
CREATE UNIQUE INDEX "RefreshToken_tokenHash_key" ON "RefreshToken"("tokenHash");
CREATE INDEX "RefreshToken_userId_idx" ON "RefreshToken"("userId");
CREATE INDEX "RefreshToken_expiresAt_idx" ON "RefreshToken"("expiresAt");
CREATE UNIQUE INDEX "Trail_cityId_name_key" ON "Trail"("cityId", "name");
CREATE INDEX "Trail_cityId_idx" ON "Trail"("cityId");
CREATE UNIQUE INDEX "Territory_cityId_name_key" ON "Territory"("cityId", "name");
CREATE INDEX "Territory_cityId_idx" ON "Territory"("cityId");
CREATE INDEX "Territory_controlledByTeamId_idx" ON "Territory"("controlledByTeamId");
CREATE INDEX "Run_userId_createdAt_idx" ON "Run"("userId", "createdAt");
CREATE INDEX "Run_cityId_status_idx" ON "Run"("cityId", "status");
CREATE INDEX "Conquest_teamId_conqueredAt_idx" ON "Conquest"("teamId", "conqueredAt");
CREATE INDEX "Conquest_userId_conqueredAt_idx" ON "Conquest"("userId", "conqueredAt");
CREATE INDEX "Conquest_cityId_conqueredAt_idx" ON "Conquest"("cityId", "conqueredAt");
CREATE UNIQUE INDEX "Conquest_runId_trailId_key" ON "Conquest"("runId", "trailId");
CREATE UNIQUE INDEX "Conquest_runId_territoryId_key" ON "Conquest"("runId", "territoryId");
CREATE INDEX "UsageEvent_type_createdAt_idx" ON "UsageEvent"("type", "createdAt");
CREATE INDEX "UsageEvent_country_city_idx" ON "UsageEvent"("country", "city");
CREATE INDEX "UsageEvent_userId_createdAt_idx" ON "UsageEvent"("userId", "createdAt");

ALTER TABLE "User" ADD CONSTRAINT "User_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "RefreshToken" ADD CONSTRAINT "RefreshToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Trail" ADD CONSTRAINT "Trail_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Territory" ADD CONSTRAINT "Territory_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Territory" ADD CONSTRAINT "Territory_controlledByTeamId_fkey" FOREIGN KEY ("controlledByTeamId") REFERENCES "Team"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Run" ADD CONSTRAINT "Run_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Run" ADD CONSTRAINT "Run_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Conquest" ADD CONSTRAINT "Conquest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Conquest" ADD CONSTRAINT "Conquest_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Conquest" ADD CONSTRAINT "Conquest_trailId_fkey" FOREIGN KEY ("trailId") REFERENCES "Trail"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Conquest" ADD CONSTRAINT "Conquest_territoryId_fkey" FOREIGN KEY ("territoryId") REFERENCES "Territory"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Conquest" ADD CONSTRAINT "Conquest_runId_fkey" FOREIGN KEY ("runId") REFERENCES "Run"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Conquest" ADD CONSTRAINT "Conquest_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UsageEvent" ADD CONSTRAINT "UsageEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
