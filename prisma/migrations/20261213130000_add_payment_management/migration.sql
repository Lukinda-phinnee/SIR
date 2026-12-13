-- Phase 2C — gestion des paiements
--
-- 1. Une infraction peut désormais recevoir plusieurs paiements (paiements
--    partiels), d'où la suppression de la contrainte unique sur violationId.
-- 2. Chaque paiement conserve l'agent qui l'a enregistré, une clé
--    d'idempotence unique et des notes facultatives.
-- 3. Les remboursements sont des enregistrements distincts : le paiement
--    d'origine n'est jamais supprimé ni réécrit.

-- DropIndex
DROP INDEX "Payment_violationId_key";

-- AlterTable : colonnes ajoutées nullables pour permettre le remplissage des
-- 8 paiements existants avant de passer les colonnes en NOT NULL.
ALTER TABLE "Payment"
ADD COLUMN     "idempotencyKey" TEXT,
ADD COLUMN     "notes" TEXT,
ADD COLUMN     "recordedById" TEXT,
ADD COLUMN     "updatedAt" TIMESTAMPTZ(3),
ALTER COLUMN "status" SET DEFAULT 'COMPLETED',
ALTER COLUMN "paymentDate" SET DEFAULT CURRENT_TIMESTAMP;

-- Backfill : les paiements historiques ont été enregistrés par l'agent
-- auteur de l'infraction. Aucune donnée financière n'est modifiée.
UPDATE "Payment" AS p
SET "recordedById" = v."officerId",
    "updatedAt" = p."createdAt"
FROM "Violation" AS v
WHERE p."violationId" = v."id";

ALTER TABLE "Payment"
ALTER COLUMN "recordedById" SET NOT NULL,
ALTER COLUMN "updatedAt" SET NOT NULL;

-- CreateTable
CREATE TABLE "PaymentRefund" (
    "id" TEXT NOT NULL,
    "refundReference" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "reason" TEXT NOT NULL,
    "authorizedById" TEXT NOT NULL,
    "idempotencyKey" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaymentRefund_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PaymentRefund_refundReference_key" ON "PaymentRefund"("refundReference");
CREATE UNIQUE INDEX "PaymentRefund_paymentId_key" ON "PaymentRefund"("paymentId");
CREATE UNIQUE INDEX "PaymentRefund_idempotencyKey_key" ON "PaymentRefund"("idempotencyKey");
CREATE INDEX "PaymentRefund_authorizedById_idx" ON "PaymentRefund"("authorizedById");
CREATE INDEX "PaymentRefund_createdAt_idx" ON "PaymentRefund"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_idempotencyKey_key" ON "Payment"("idempotencyKey");
CREATE INDEX "Payment_violationId_status_idx" ON "Payment"("violationId", "status");
CREATE INDEX "Payment_recordedById_idx" ON "Payment"("recordedById");

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PaymentRefund" ADD CONSTRAINT "PaymentRefund_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PaymentRefund" ADD CONSTRAINT "PaymentRefund_authorizedById_fkey" FOREIGN KEY ("authorizedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
