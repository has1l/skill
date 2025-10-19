-- Create SessionFormat enum if it doesn't exist
DO $$ BEGIN
    CREATE TYPE "SessionFormat" AS ENUM ('ONLINE', 'OFFLINE');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Update SessionStatus enum - add new values first
ALTER TYPE "SessionStatus" ADD VALUE IF NOT EXISTS 'ASSIGNED';
ALTER TYPE "SessionStatus" ADD VALUE IF NOT EXISTS 'CONFIRMED';
ALTER TYPE "SessionStatus" ADD VALUE IF NOT EXISTS 'DECLINED';

-- Now update existing data to use new status values
UPDATE "SessionRequest" SET status = 'PENDING' WHERE status = 'AGREED';
UPDATE "SessionRequest" SET status = 'DECLINED' WHERE status = 'REJECTED';

-- Add new columns to SessionRequest
ALTER TABLE "SessionRequest" ADD COLUMN IF NOT EXISTS "skillId" INTEGER;
ALTER TABLE "SessionRequest" ADD COLUMN IF NOT EXISTS "message" TEXT;
ALTER TABLE "SessionRequest" ADD COLUMN IF NOT EXISTS "scheduledAt" TIMESTAMP(3);
ALTER TABLE "SessionRequest" ADD COLUMN IF NOT EXISTS "format" "SessionFormat";

-- Add new columns to Skill
ALTER TABLE "Skill" ADD COLUMN IF NOT EXISTS "city" TEXT;
ALTER TABLE "Skill" ADD COLUMN IF NOT EXISTS "online" BOOLEAN NOT NULL DEFAULT true;

-- Add foreign key constraint for skillId
ALTER TABLE "SessionRequest" ADD CONSTRAINT "SessionRequest_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE SET NULL ON UPDATE CASCADE;
