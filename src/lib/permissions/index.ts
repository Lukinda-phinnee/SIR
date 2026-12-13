import { AuthorizationError } from "@/lib/errors";
import type { Actor, DriverScope, Role } from "@/types/domain";

export const PERMISSIONS = {
  DASHBOARD_VIEW: "dashboard:view",

  INFRACTIONS_READ: "infractions:read",
  INFRACTIONS_CREATE: "infractions:create",
  INFRACTIONS_UPDATE: "infractions:update",
  INFRACTIONS_CANCEL: "infractions:cancel",
  INFRACTIONS_DISPUTE: "infractions:dispute",

  DRIVERS_READ: "drivers:read",
  DRIVERS_CREATE: "drivers:create",
  DRIVERS_UPDATE: "drivers:update",

  VEHICLES_READ: "vehicles:read",
  VEHICLES_CREATE: "vehicles:create",
  VEHICLES_UPDATE: "vehicles:update",

  CATEGORIES_READ: "categories:read",
  CATEGORIES_MANAGE: "categories:manage",

  FINES_READ: "fines:read",
  PAYMENTS_READ: "payments:read",
  PAYMENTS_CREATE: "payments:create",
  PAYMENTS_REFUND: "payments:refund",

  REPORTS_READ: "reports:read",
  USERS_MANAGE: "users:manage",
  ACTIVITIES_READ: "activities:read",
  SETTINGS_MANAGE: "settings:manage",

  DRIVER_PORTAL: "driver:portal",
  PROFILE_READ_SELF: "profile:read:self",
  INFRACTIONS_READ_SELF: "infractions:read:self",
  VEHICLES_READ_SELF: "vehicles:read:self",
  PAYMENTS_READ_SELF: "payments:read:self",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const PERMISSION_LABELS: Record<Permission, string> = {
  [PERMISSIONS.DASHBOARD_VIEW]: "Consulter le tableau de bord",
  [PERMISSIONS.INFRACTIONS_READ]: "Consulter les infractions",
  [PERMISSIONS.INFRACTIONS_CREATE]: "Enregistrer une infraction",
  [PERMISSIONS.INFRACTIONS_UPDATE]: "Modifier une infraction",
  [PERMISSIONS.INFRACTIONS_CANCEL]: "Annuler une infraction",
  [PERMISSIONS.INFRACTIONS_DISPUTE]: "Gérer les contestations",
  [PERMISSIONS.DRIVERS_READ]: "Consulter les conducteurs",
  [PERMISSIONS.DRIVERS_CREATE]: "Créer un conducteur",
  [PERMISSIONS.DRIVERS_UPDATE]: "Modifier un conducteur",
  [PERMISSIONS.VEHICLES_READ]: "Consulter les véhicules",
  [PERMISSIONS.VEHICLES_CREATE]: "Enregistrer un véhicule",
  [PERMISSIONS.VEHICLES_UPDATE]: "Modifier un véhicule",
  [PERMISSIONS.CATEGORIES_READ]: "Consulter les types d'infractions",
  [PERMISSIONS.CATEGORIES_MANAGE]: "Gérer les types et tarifs",
  [PERMISSIONS.FINES_READ]: "Consulter les amendes",
  [PERMISSIONS.PAYMENTS_READ]: "Consulter les paiements",
  [PERMISSIONS.PAYMENTS_CREATE]: "Enregistrer un paiement",
  [PERMISSIONS.PAYMENTS_REFUND]: "Rembourser un paiement",
  [PERMISSIONS.REPORTS_READ]: "Consulter les rapports",
  [PERMISSIONS.USERS_MANAGE]: "Gérer les utilisateurs et rôles",
  [PERMISSIONS.ACTIVITIES_READ]: "Consulter le journal d'activités",
  [PERMISSIONS.SETTINGS_MANAGE]: "Gérer les paramètres du système",
  [PERMISSIONS.DRIVER_PORTAL]: "Accéder à l'espace conducteur",
  [PERMISSIONS.PROFILE_READ_SELF]: "Consulter son profil",
  [PERMISSIONS.INFRACTIONS_READ_SELF]: "Consulter ses propres infractions",
  [PERMISSIONS.VEHICLES_READ_SELF]: "Consulter ses propres véhicules",
  [PERMISSIONS.PAYMENTS_READ_SELF]: "Consulter ses propres paiements",
};

const DRIVER_SELF_PERMISSIONS: ReadonlySet<Permission> = new Set<Permission>([
  PERMISSIONS.DRIVER_PORTAL,
  PERMISSIONS.PROFILE_READ_SELF,
  PERMISSIONS.INFRACTIONS_READ_SELF,
  PERMISSIONS.VEHICLES_READ_SELF,
  PERMISSIONS.PAYMENTS_READ_SELF,
]);

const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  // L'administrateur possède tous les droits administratifs, mais pas
  // l'accès « self » réservé au portail personnel du conducteur.
  ADMIN: new Set(
    Object.values(PERMISSIONS).filter(
      (permission) => !DRIVER_SELF_PERMISSIONS.has(permission),
    ),
  ),
  OFFICER: new Set<Permission>([
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.INFRACTIONS_READ,
    PERMISSIONS.INFRACTIONS_CREATE,
    PERMISSIONS.INFRACTIONS_UPDATE,
    PERMISSIONS.DRIVERS_READ,
    PERMISSIONS.VEHICLES_READ,
    PERMISSIONS.CATEGORIES_READ,
    PERMISSIONS.FINES_READ,
    PERMISSIONS.PAYMENTS_READ,
    PERMISSIONS.PAYMENTS_CREATE,
    // Les rapports et statistiques globales sont réservés aux administrateurs.
  ]),
  DRIVER: new Set<Permission>([
    PERMISSIONS.DRIVER_PORTAL,
    PERMISSIONS.PROFILE_READ_SELF,
    PERMISSIONS.INFRACTIONS_READ_SELF,
    PERMISSIONS.VEHICLES_READ_SELF,
    PERMISSIONS.PAYMENTS_READ_SELF,
  ]),
};

export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].has(permission);
}

export function getPermissionsForRole(role: Role): Permission[] {
  return [...ROLE_PERMISSIONS[role]];
}

export function assertPermission(
  role: Role,
  permission: Permission,
): void {
  if (!hasPermission(role, permission)) {
    throw new AuthorizationError();
  }
}

/**
 * Un conducteur n'accède qu'à son propre dossier.
 * Un agent ou un administrateur peut consulter les dossiers opérationnels.
 */
export function canAccessDriverRecord(
  actor: Pick<Actor, "id" | "role" | "driverId">,
  driver: { id: string; userId: string | null },
): boolean {
  if (actor.role === "ADMIN") return hasPermission(actor.role, PERMISSIONS.DRIVERS_READ);
  if (actor.role === "OFFICER") {
    return hasPermission(actor.role, PERMISSIONS.DRIVERS_READ);
  }

  return (
    actor.role === "DRIVER" &&
    driver.id === actor.driverId &&
    driver.userId === actor.id
  );
}

export function getDriverScope(actor: Actor): DriverScope | null {
  if (actor.role !== "DRIVER" || !actor.driverId) return null;
  return { userId: actor.id, driverId: actor.driverId };
}
