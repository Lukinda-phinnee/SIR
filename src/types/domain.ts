/**
 * Types métier partagés entre le serveur et l'interface.
 * Ils restent indépendants du client Prisma pour ne jamais l'importer
 * dans un composant client.
 */

export const ROLES = ["ADMIN", "OFFICER", "FINANCE"] as const;
export type Role = (typeof ROLES)[number];
export type StoredUserRole = Role | "DRIVER";

export function isInternalRole(value: string): value is Role {
  return ROLES.some((role) => role === value);
}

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
  "SUV",
  "PICKUP",
  "MINIBUS",
  "TAXI",
  "MOTOR_TRICYCLE",
  "BICYCLE",
  "TRICYCLE",
  "SCOOTER",
  "TRACTOR",
  "TRAILER",
  "SEMITRAILER",
  "AGRICULTURAL",
  "SPECIAL_PURPOSE",
  "CONSTRUCTION",
  "AMBULANCE",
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
  FINANCE: "Agent financier",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  ADMIN: "Accès administratif complet et configuration du système.",
  OFFICER: "Enregistrement des infractions et gestion opérationnelle.",
  FINANCE: "Consultation des amendes et gestion des enregistrements de paiement.",
};

export const STORED_USER_ROLE_LABELS: Record<StoredUserRole, string> = {
  ...ROLE_LABELS,
  DRIVER: "Compte conducteur historique (connexion désactivée)",
};

export const VIOLATION_STATUS_LABELS: Record<ViolationStatus, string> = {
  PENDING: "Émise — paiement en attente",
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
  SUV: "SUV / 4×4",
  PICKUP: "Pick-up",
  MINIBUS: "Minibus / taxi-bus",
  TAXI: "Taxi",
  MOTOR_TRICYCLE: "Tricycle motorisé",
  BICYCLE: "Vélo",
  TRICYCLE: "Tricycle non motorisé",
  SCOOTER: "Scooter",
  TRACTOR: "Tracteur routier",
  TRAILER: "Remorque",
  SEMITRAILER: "Semi-remorque",
  AGRICULTURAL: "Tracteur agricole",
  SPECIAL_PURPOSE: "Véhicule spécial",
  CONSTRUCTION: "Engin de chantier",
  AMBULANCE: "Ambulance",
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
