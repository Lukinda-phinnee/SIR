-- Add the Finance application role without rewriting historical user rows.
ALTER TYPE "Role" ADD VALUE 'FINANCE';

-- New users must always receive an explicitly assigned internal role.
ALTER TABLE "User" ALTER COLUMN "role" DROP DEFAULT;
