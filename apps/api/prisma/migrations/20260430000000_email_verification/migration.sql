ALTER TABLE "User"
  ADD COLUMN "emailVerified" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "emailVerifiedAt" TIMESTAMP(3),
  ADD COLUMN "emailVerificationTokenHash" TEXT,
  ADD COLUMN "emailVerificationTokenExpiresAt" TIMESTAMP(3);

UPDATE "User"
SET "emailVerified" = true,
    "emailVerifiedAt" = COALESCE("lastLoginAt", "createdAt")
WHERE "role" = 'ADMIN';

CREATE INDEX "User_emailVerificationTokenHash_idx" ON "User"("emailVerificationTokenHash");

