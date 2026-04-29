CREATE TYPE "LocationSource" AS ENUM ('REAL', 'SIMULATED');

ALTER TABLE "User"
ADD COLUMN "canUseDevGpsSimulator" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "Run"
ADD COLUMN "locationSource" "LocationSource" NOT NULL DEFAULT 'REAL',
ADD COLUMN "isDevSimulated" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX "Run_locationSource_idx" ON "Run"("locationSource");
CREATE INDEX "Run_isDevSimulated_idx" ON "Run"("isDevSimulated");
