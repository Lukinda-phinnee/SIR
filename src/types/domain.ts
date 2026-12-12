/**
 * Types métier partagés entre le serveur et l'interface.
 * Ils restent indépendants du client Prisma pour ne jamais l'importer
 * dans un composant client.
 */

export const ROLES = ["ADMIN", "OFFICER", "DRIVER"] as const;
export type Role = (typeof ROLES)[number];

export const VIOLATION_STATUSES = [
  "PENDING",
  "PAID",
  "CANCELLED",
  "DISPUTED",
] as const;
export type ViolationStatus = (typeof VIOLATION_STATUSES)[number];

export const PAYMENT_STATUSES = [
  "PENDING",
  "COMPLETED",
  "FAILED",
  "REFUNDED",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_METHODS = [
  "CASH",
  "CARD",
  "MOBILE_MONEY",
  "BANK_TRANSFER",
] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const VEHICLE_TYPES = [
  "CAR",
  "MOTORCYCLE",
  "VAN",
  "TRUCK",
  "BUS",
  "OTHER",
] as const;
export type VehicleType = (typeof VEHICLE_TYPES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Administrateur",
  OFFICER: "Agent",
  DRIVER: "Conducteur",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  ADMIN: "Accès administratif complet et configuration du système.",
  OFFICER: "Enregistrement et consultation des infractions opérationnelles.",
  DRIVER: "Accès limité à ses propres données de conducteur.",
};

export const VIOLATION_STATUS_LABELS: Record<ViolationStatus, string> = {
  PENDING: "En attente",
  PAID: "Payée",
  CANCELLED: "Annulée",
  DISPUTED: "Contestée",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: "En attente",
  COMPLETED: "Effectué",
  FAILED: "Échoué",
  REFUNDED: "Remboursé",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: "Espèces",
  CARD: "Carte bancaire",
  MOBILE_MONEY: "Mobile money",
  BANK_TRANSFER: "Virement",
};

export const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  CAR: "Voiture",
  MOTORCYCLE: "Moto",
  VAN: "Fourgonnette",
  TRUCK: "Camion",
  BUS: "Bus",
  OTHER: "Autre",
};

export type Actor = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: Role;
  isActive: boolean;
  driverId: string | null;
};

export type DriverScope = {
  userId: string;
  driverId: string;
};

export function getActorFullName(
  actor: Pick<Actor, "firstName" | "lastName">,
): string {
  return `${actor.firstName} ${actor.lastName}`.trim();
}

export function getActorInitials(
  actor: Pick<Actor, "firstName" | "lastName">,
): string {
  const first = actor.firstName.trim().charAt(0);
  const last = actor.lastName.trim().charAt(0);
  return `${first}${last}`.toUpperCase() || "SI";
}
