import { randomBytes } from "node:crypto";
import { APPLICATION_TIME_ZONE } from "@/lib/date-time";

/**
 * Référence non séquentielle, difficile à deviner et protégée par une
 * contrainte unique PostgreSQL. La génération serveur est la seule autorité.
 */
export function generateViolationReference(now: Date = new Date()): string {
  const year = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    timeZone: APPLICATION_TIME_ZONE,
  }).format(now);

  const suffix = randomBytes(5).toString("hex").toUpperCase();
  return `INF-${year}-${suffix}`;
}
