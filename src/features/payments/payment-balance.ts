import "server-only";

import { Prisma } from "@/generated/prisma/client";
import type { PaymentStatus, ViolationStatus } from "@/types/domain";

/**
 * Politique comptable Phase 2C.
 *
 * - Le solde restant est calculé exclusivement à partir du tarif figé de
 *   l'infraction et des paiements COMPLETED. Un remboursement fait passer le
 *   paiement à REFUNDED : il n'est donc plus compté comme encaissement.
 * - Les remboursements sont TOTAUX. Un paiement ne peut être remboursé qu'une
 *   fois, via un enregistrement PaymentRefund distinct. Aucun remboursement
 *   partiel n'est autorisé dans cette phase.
 * - Aucun ajustement manuel n'est pris en compte : le solde est toujours
 *   `tarif figé - paiements COMPLETED`.
 */
export const PAYMENT_POLICY = {
  refunds: "Remboursement total uniquement, sur décision d'un administrateur.",
  adjustments:
    "Aucun ajustement manuel n'est autorisé : seul le tarif figé et les paiements validés comptent.",
  disputed:
    "Une infraction contestée ne peut pas recevoir de paiement tant que la contestation n'est pas clôturée.",
} as const;

export type PaymentAmountRow = {
  amount: Prisma.Decimal | string;
  status: PaymentStatus;
};

export type PaymentBalance = {
  fineAmount: Prisma.Decimal;
  paidAmount: Prisma.Decimal;
  refundedAmount: Prisma.Decimal;
  outstandingAmount: Prisma.Decimal;
  isPartiallyPaid: boolean;
  isFullyPaid: boolean;
};

/**
 * Calcul monétaire exact, sans arithmétique flottante. Toutes les valeurs
 * manipulées par l'application sont des Decimal(12,2).
 */
export function calculatePaymentBalance(
  fineAmount: Prisma.Decimal | string,
  payments: readonly PaymentAmountRow[],
): PaymentBalance {
  const fine = new Prisma.Decimal(fineAmount);

  let paid = new Prisma.Decimal(0);
  let refunded = new Prisma.Decimal(0);

  for (const payment of payments) {
    const amount = new Prisma.Decimal(payment.amount);
    if (payment.status === "COMPLETED") paid = paid.plus(amount);
    if (payment.status === "REFUNDED") refunded = refunded.plus(amount);
  }

  const outstanding = Prisma.Decimal.max(fine.minus(paid), 0);

  return {
    fineAmount: fine,
    paidAmount: paid,
    refundedAmount: refunded,
    outstandingAmount: outstanding,
    isPartiallyPaid: paid.greaterThan(0) && outstanding.greaterThan(0),
    isFullyPaid: outstanding.lessThanOrEqualTo(0) && fine.greaterThan(0),
  };
}

/**
 * Le statut PAID n'est jamais choisi par un utilisateur : il est dérivé du
 * solde. Une infraction annulée ou contestée conserve son statut métier.
 */
export function deriveViolationStatus(
  currentStatus: ViolationStatus,
  outstandingAmount: Prisma.Decimal,
): ViolationStatus {
  if (currentStatus === "CANCELLED" || currentStatus === "DISPUTED") {
    return currentStatus;
  }
  return outstandingAmount.lessThanOrEqualTo(0) ? "PAID" : "PENDING";
}

export function formatDecimal(value: Prisma.Decimal): string {
  return value.toFixed(2);
}
