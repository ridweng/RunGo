CREATE TYPE "TeamInviteStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'EXPIRED');

ALTER TABLE "User" ADD COLUMN "name" TEXT NOT NULL DEFAULT '';
UPDATE "User" SET "name" = "username" WHERE "name" = '';

CREATE TABLE "TeamInvite" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "teamId" UUID NOT NULL,
  "invitedByUserId" UUID NOT NULL,
  "invitedEmail" TEXT NOT NULL,
  "invitedUserId" UUID,
  "status" "TeamInviteStatus" NOT NULL DEFAULT 'PENDING',
  "tokenHash" TEXT,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "acceptedAt" TIMESTAMP(3),
  "declinedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "TeamInvite_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TeamInvite_teamId_invitedEmail_status_key" ON "TeamInvite"("teamId", "invitedEmail", "status");
CREATE INDEX "TeamInvite_teamId_idx" ON "TeamInvite"("teamId");
CREATE INDEX "TeamInvite_invitedByUserId_idx" ON "TeamInvite"("invitedByUserId");
CREATE INDEX "TeamInvite_invitedEmail_idx" ON "TeamInvite"("invitedEmail");
CREATE INDEX "TeamInvite_invitedUserId_idx" ON "TeamInvite"("invitedUserId");
CREATE INDEX "TeamInvite_status_idx" ON "TeamInvite"("status");
CREATE INDEX "TeamInvite_expiresAt_idx" ON "TeamInvite"("expiresAt");

ALTER TABLE "TeamInvite" ADD CONSTRAINT "TeamInvite_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TeamInvite" ADD CONSTRAINT "TeamInvite_invitedByUserId_fkey" FOREIGN KEY ("invitedByUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TeamInvite" ADD CONSTRAINT "TeamInvite_invitedUserId_fkey" FOREIGN KEY ("invitedUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
