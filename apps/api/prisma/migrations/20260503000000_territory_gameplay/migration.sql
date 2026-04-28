CREATE TYPE "TerritoryStatus" AS ENUM ('NEUTRAL', 'OWNED_BY_MY_TEAM', 'OWNED_BY_ENEMY', 'CONTESTED', 'VULNERABLE', 'CAPTURING', 'PROTECTED_COOLDOWN');
CREATE TYPE "TerritoryEventType" AS ENUM ('CLAIM', 'STEAL', 'REINFORCE', 'CONTEST', 'DECAY');

ALTER TABLE "Trail" ADD COLUMN "ownerTeamId" UUID;
ALTER TABLE "Trail" ADD COLUMN "controlStrength" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Trail" ADD COLUMN "status" "TerritoryStatus" NOT NULL DEFAULT 'NEUTRAL';
ALTER TABLE "Trail" ADD COLUMN "lastCapturedAt" TIMESTAMP(3);
ALTER TABLE "Trail" ADD COLUMN "lastReinforcedAt" TIMESTAMP(3);
ALTER TABLE "Trail" ADD COLUMN "protectionExpiresAt" TIMESTAMP(3);
ALTER TABLE "Trail" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE "Territory" ADD COLUMN "controlStrength" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Territory" ADD COLUMN "status" "TerritoryStatus" NOT NULL DEFAULT 'NEUTRAL';
ALTER TABLE "Territory" ADD COLUMN "holdSeconds" INTEGER NOT NULL DEFAULT 30;
ALTER TABLE "Territory" ADD COLUMN "lastCapturedAt" TIMESTAMP(3);
ALTER TABLE "Territory" ADD COLUMN "lastReinforcedAt" TIMESTAMP(3);
ALTER TABLE "Territory" ADD COLUMN "protectionExpiresAt" TIMESTAMP(3);

CREATE TABLE "TerritoryCell" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "cityId" UUID NOT NULL,
  "h3Index" TEXT,
  "gridKey" TEXT NOT NULL,
  "centerLat" DOUBLE PRECISION NOT NULL,
  "centerLng" DOUBLE PRECISION NOT NULL,
  "polygonGeoJson" JSONB NOT NULL,
  "ownerTeamId" UUID,
  "controlStrength" INTEGER NOT NULL DEFAULT 0,
  "status" "TerritoryStatus" NOT NULL DEFAULT 'NEUTRAL',
  "lastCapturedAt" TIMESTAMP(3),
  "lastReinforcedAt" TIMESTAMP(3),
  "protectionExpiresAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TerritoryCell_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "TerritoryEvent" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL,
  "teamId" UUID NOT NULL,
  "territoryCellId" UUID,
  "trailId" UUID,
  "territoryId" UUID,
  "runId" UUID NOT NULL,
  "type" "TerritoryEventType" NOT NULL,
  "previousOwnerTeamId" UUID,
  "newOwnerTeamId" UUID,
  "pointsAwarded" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TerritoryEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CaptureRuleConfig" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "cityId" UUID,
  "hexClaimRadiusMeters" INTEGER NOT NULL DEFAULT 100,
  "zoneHoldSeconds" INTEGER NOT NULL DEFAULT 30,
  "trailCompletionThreshold" DOUBLE PRECISION NOT NULL DEFAULT 0.7,
  "stealThreshold" INTEGER NOT NULL DEFAULT 60,
  "decayHours" INTEGER NOT NULL DEFAULT 24,
  "cooldownMinutes" INTEGER NOT NULL DEFAULT 15,
  "vulnerabilityHours" INTEGER NOT NULL DEFAULT 72,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CaptureRuleConfig_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SuspiciousActivity" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL,
  "runId" UUID,
  "reason" TEXT NOT NULL,
  "severity" TEXT NOT NULL,
  "metadataJson" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SuspiciousActivity_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TerritoryCell_cityId_gridKey_key" ON "TerritoryCell"("cityId", "gridKey");
CREATE INDEX "TerritoryCell_cityId_idx" ON "TerritoryCell"("cityId");
CREATE INDEX "TerritoryCell_ownerTeamId_idx" ON "TerritoryCell"("ownerTeamId");
CREATE INDEX "TerritoryCell_status_idx" ON "TerritoryCell"("status");
CREATE INDEX "TerritoryCell_h3Index_idx" ON "TerritoryCell"("h3Index");
CREATE INDEX "TerritoryCell_gridKey_idx" ON "TerritoryCell"("gridKey");
CREATE INDEX "TerritoryCell_lastReinforcedAt_idx" ON "TerritoryCell"("lastReinforcedAt");
CREATE INDEX "TerritoryEvent_runId_idx" ON "TerritoryEvent"("runId");
CREATE INDEX "TerritoryEvent_userId_idx" ON "TerritoryEvent"("userId");
CREATE INDEX "TerritoryEvent_teamId_idx" ON "TerritoryEvent"("teamId");
CREATE INDEX "TerritoryEvent_createdAt_idx" ON "TerritoryEvent"("createdAt");
CREATE INDEX "TerritoryEvent_territoryCellId_idx" ON "TerritoryEvent"("territoryCellId");
CREATE INDEX "TerritoryEvent_trailId_idx" ON "TerritoryEvent"("trailId");
CREATE INDEX "TerritoryEvent_territoryId_idx" ON "TerritoryEvent"("territoryId");
CREATE INDEX "TerritoryEvent_type_idx" ON "TerritoryEvent"("type");
CREATE INDEX "CaptureRuleConfig_cityId_idx" ON "CaptureRuleConfig"("cityId");
CREATE INDEX "SuspiciousActivity_runId_idx" ON "SuspiciousActivity"("runId");
CREATE INDEX "SuspiciousActivity_userId_idx" ON "SuspiciousActivity"("userId");
CREATE INDEX "SuspiciousActivity_createdAt_idx" ON "SuspiciousActivity"("createdAt");
CREATE INDEX "Trail_ownerTeamId_idx" ON "Trail"("ownerTeamId");
CREATE INDEX "Trail_status_idx" ON "Trail"("status");
CREATE INDEX "Trail_lastReinforcedAt_idx" ON "Trail"("lastReinforcedAt");
CREATE INDEX "Territory_status_idx" ON "Territory"("status");
CREATE INDEX "Territory_lastReinforcedAt_idx" ON "Territory"("lastReinforcedAt");

ALTER TABLE "Trail" ADD CONSTRAINT "Trail_ownerTeamId_fkey" FOREIGN KEY ("ownerTeamId") REFERENCES "Team"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "TerritoryCell" ADD CONSTRAINT "TerritoryCell_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TerritoryCell" ADD CONSTRAINT "TerritoryCell_ownerTeamId_fkey" FOREIGN KEY ("ownerTeamId") REFERENCES "Team"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "TerritoryEvent" ADD CONSTRAINT "TerritoryEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TerritoryEvent" ADD CONSTRAINT "TerritoryEvent_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TerritoryEvent" ADD CONSTRAINT "TerritoryEvent_territoryCellId_fkey" FOREIGN KEY ("territoryCellId") REFERENCES "TerritoryCell"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "TerritoryEvent" ADD CONSTRAINT "TerritoryEvent_trailId_fkey" FOREIGN KEY ("trailId") REFERENCES "Trail"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "TerritoryEvent" ADD CONSTRAINT "TerritoryEvent_territoryId_fkey" FOREIGN KEY ("territoryId") REFERENCES "Territory"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "TerritoryEvent" ADD CONSTRAINT "TerritoryEvent_runId_fkey" FOREIGN KEY ("runId") REFERENCES "Run"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CaptureRuleConfig" ADD CONSTRAINT "CaptureRuleConfig_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SuspiciousActivity" ADD CONSTRAINT "SuspiciousActivity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SuspiciousActivity" ADD CONSTRAINT "SuspiciousActivity_runId_fkey" FOREIGN KEY ("runId") REFERENCES "Run"("id") ON DELETE SET NULL ON UPDATE CASCADE;
