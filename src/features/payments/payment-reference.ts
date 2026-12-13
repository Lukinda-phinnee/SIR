import { randomBytes } from "node:crypto";
import { APPLICATION_TIME_ZONE } from "@/lib/date-time";

/**
 * Référence de paiement générée exclusivement côté serveur, protégée par une
 * contrainte unique PostgreSQL. Le navigateur ne peut jamais la choisir.
 */
export function generatePaymentReference(now: Date = new Date()): string {
  const year = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    timeZone: APPLICATION_TIME_ZONE,
  }).format(now);

  const suffix = randomBytes(5).toString("hex").toUpperCase();
  return `PAY-${year}-${suffix}`;
}

/** Référence de remboursement, distincte de la référence du paiement. */
export function generateRefundReference(now: Date = new Date()): string {
  const year = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    timeZone: APPLICATION_TIME_ZONE,
  }).format(now);

  const suffix = randomBytes(5).toString("hex").toUpperCase();
  return `REF-${year}-${suffix}`;
}
