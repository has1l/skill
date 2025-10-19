-- Update existing data first
UPDATE "SessionRequest" SET status = 'PENDING' WHERE status = 'AGREED' OR status = 'REJECTED';

-- Add new columns to SessionRequest
ALTER TABLE "SessionRequest" ADD COLUMN IF NOT EXISTS "skillId" INTEGER;
ALTER TABLE "SessionRequest" ADD COLUMN IF NOT EXISTS "message" TEXT;
ALTER TABLE "SessionRequest" ADD COLUMN IF NOT EXISTS "scheduledAt" TIMESTAMP(3);
ALTER TABLE "SessionRequest" ADD COLUMN IF NOT EXISTS "format" "SessionFormat";

-- Add new columns to Skill
ALTER TABLE "Skill" ADD COLUMN IF NOT EXISTS "city" TEXT;
ALTER TABLE "Skill" ADD COLUMN IF NOT EXISTS "online" BOOLEAN NOT NULL DEFAULT true;

-- Create new enum SessionFormat if it doesn't exist
DO $$ BEGIN
    CREATE TYPE "SessionFormat" AS ENUM ('ONLINE', 'OFFLINE');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Drop old enum values and add new ones
ALTER TYPE "SessionStatus" RENAME TO "SessionStatus_old";
CREATE TYPE "SessionStatus" AS ENUM ('PENDING', 'ASSIGNED', 'CONFIRMED', 'DECLINED', 'COMPLETED');
ALTER TABLE "SessionRequest" ALTER COLUMN "status" TYPE "SessionStatus" USING "status"::text::"SessionStatus";
DROP TYPE "SessionStatus_old";

-- Add foreign key constraint for skillId
ALTER TABLE "SessionRequest" ADD CONSTRAINT "SessionRequest_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE SET NULL ON UPDATE CASCADE;
