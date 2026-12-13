-- AlterTable
ALTER TABLE "Violation" ADD COLUMN     "cancellationReason" TEXT,
ADD COLUMN     "disputeReason" TEXT,
ADD COLUMN     "idempotencyKey" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Violation_idempotencyKey_key" ON "Violation"("idempotencyKey");

-- CreateIndex
CREATE INDEX "Violation_officerId_violationDate_idx" ON "Violation"("officerId", "violationDate");
