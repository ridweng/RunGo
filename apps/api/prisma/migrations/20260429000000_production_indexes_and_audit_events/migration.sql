ALTER TYPE "UsageEventType" ADD VALUE IF NOT EXISTS 'ADMIN_ACCESS';
ALTER TYPE "UsageEventType" ADD VALUE IF NOT EXISTS 'CONQUEST_CREATED';

CREATE INDEX IF NOT EXISTS "User_country_idx" ON "User"("country");
CREATE INDEX IF NOT EXISTS "User_city_idx" ON "User"("city");
CREATE INDEX IF NOT EXISTS "User_teamId_idx" ON "User"("teamId");

CREATE INDEX IF NOT EXISTS "Run_userId_idx" ON "Run"("userId");
CREATE INDEX IF NOT EXISTS "Run_cityId_idx" ON "Run"("cityId");
CREATE INDEX IF NOT EXISTS "Run_status_idx" ON "Run"("status");
CREATE INDEX IF NOT EXISTS "Run_startedAt_idx" ON "Run"("startedAt");

CREATE INDEX IF NOT EXISTS "Conquest_teamId_idx" ON "Conquest"("teamId");
CREATE INDEX IF NOT EXISTS "Conquest_userId_idx" ON "Conquest"("userId");
CREATE INDEX IF NOT EXISTS "Conquest_cityId_idx" ON "Conquest"("cityId");
CREATE INDEX IF NOT EXISTS "Conquest_country_idx" ON "Conquest"("country");

CREATE INDEX IF NOT EXISTS "HealthConnection_userId_idx" ON "HealthConnection"("userId");

CREATE INDEX IF NOT EXISTS "UsageEvent_type_idx" ON "UsageEvent"("type");
CREATE INDEX IF NOT EXISTS "UsageEvent_country_idx" ON "UsageEvent"("country");
CREATE INDEX IF NOT EXISTS "UsageEvent_createdAt_idx" ON "UsageEvent"("createdAt");

