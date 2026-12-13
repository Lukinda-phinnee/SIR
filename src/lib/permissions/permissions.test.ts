import { describe, expect, it } from "vitest";
import {
  assertPermission,
  canAccessDriverRecord,
  getDriverScope,
  getPermissionsForRole,
  hasPermission,
  PERMISSIONS,
} from "@/lib/permissions";
import { AuthorizationError } from "@/lib/errors";
import type { Actor } from "@/types/domain";

const baseActor: Actor = {
  id: "user-driver-1",
  firstName: "Sarah",
  lastName: "Martin",
  email: "sarah@sigsir.local",
  role: "DRIVER",
  isActive: true,
  driverId: "driver-1",
};

describe("matrice de permissions", () => {
  it("accorde tous les droits administratifs à l'administrateur", () => {
    for (const permission of Object.values(PERMISSIONS)) {
      if (
        permission === PERMISSIONS.DRIVER_PORTAL ||
        permission === PERMISSIONS.PROFILE_READ_SELF ||
        permission === PERMISSIONS.INFRACTIONS_READ_SELF ||
        permission === PERMISSIONS.VEHICLES_READ_SELF ||
        permission === PERMISSIONS.PAYMENTS_READ_SELF
      ) {
        expect(hasPermission("ADMIN", permission)).toBe(false);
      } else {
        expect(hasPermission("ADMIN", permission)).toBe(true);
      }
    }
  });

  it("interdit à l'agent la gestion des utilisateurs et des paramètres", () => {
    expect(hasPermission("OFFICER", PERMISSIONS.INFRACTIONS_READ)).toBe(true);
    expect(hasPermission("OFFICER", PERMISSIONS.INFRACTIONS_CREATE)).toBe(true);
    expect(hasPermission("OFFICER", PERMISSIONS.USERS_MANAGE)).toBe(false);
    expect(hasPermission("OFFICER", PERMISSIONS.SETTINGS_MANAGE)).toBe(false);
    expect(hasPermission("OFFICER", PERMISSIONS.ACTIVITIES_READ)).toBe(false);
    expect(hasPermission("OFFICER", PERMISSIONS.CATEGORIES_MANAGE)).toBe(false);
    expect(hasPermission("OFFICER", PERMISSIONS.DRIVERS_CREATE)).toBe(false);
    expect(hasPermission("OFFICER", PERMISSIONS.DRIVERS_UPDATE)).toBe(false);
    expect(hasPermission("OFFICER", PERMISSIONS.VEHICLES_CREATE)).toBe(false);
    expect(hasPermission("OFFICER", PERMISSIONS.VEHICLES_UPDATE)).toBe(false);
    expect(hasPermission("OFFICER", PERMISSIONS.INFRACTIONS_UPDATE)).toBe(true);
    expect(hasPermission("OFFICER", PERMISSIONS.INFRACTIONS_CANCEL)).toBe(false);
    expect(hasPermission("OFFICER", PERMISSIONS.INFRACTIONS_DISPUTE)).toBe(false);
    expect(hasPermission("OFFICER", PERMISSIONS.PAYMENTS_READ)).toBe(true);
    expect(hasPermission("OFFICER", PERMISSIONS.PAYMENTS_CREATE)).toBe(true);
    expect(hasPermission("OFFICER", PERMISSIONS.PAYMENTS_REFUND)).toBe(false);
    expect(hasPermission("ADMIN", PERMISSIONS.PAYMENTS_REFUND)).toBe(true);
    // Les rapports et statistiques globales sont réservés aux administrateurs.
    expect(hasPermission("OFFICER", PERMISSIONS.REPORTS_READ)).toBe(false);
    expect(hasPermission("ADMIN", PERMISSIONS.REPORTS_READ)).toBe(true);
  });

  it("accorde à l'administrateur les opérations sensibles sur les infractions", () => {
    expect(hasPermission("ADMIN", PERMISSIONS.INFRACTIONS_UPDATE)).toBe(true);
    expect(hasPermission("ADMIN", PERMISSIONS.INFRACTIONS_CANCEL)).toBe(true);
    expect(hasPermission("ADMIN", PERMISSIONS.INFRACTIONS_DISPUTE)).toBe(true);
    expect(hasPermission("DRIVER", PERMISSIONS.INFRACTIONS_CREATE)).toBe(false);
    expect(hasPermission("DRIVER", PERMISSIONS.INFRACTIONS_UPDATE)).toBe(false);
    expect(hasPermission("DRIVER", PERMISSIONS.INFRACTIONS_CANCEL)).toBe(false);
    expect(hasPermission("DRIVER", PERMISSIONS.INFRACTIONS_DISPUTE)).toBe(false);
  });

  it("accorde à l'administrateur les écritures CRUD opérationnelles", () => {
    expect(hasPermission("ADMIN", PERMISSIONS.CATEGORIES_MANAGE)).toBe(true);
    expect(hasPermission("ADMIN", PERMISSIONS.DRIVERS_CREATE)).toBe(true);
    expect(hasPermission("ADMIN", PERMISSIONS.DRIVERS_UPDATE)).toBe(true);
    expect(hasPermission("ADMIN", PERMISSIONS.VEHICLES_CREATE)).toBe(true);
    expect(hasPermission("ADMIN", PERMISSIONS.VEHICLES_UPDATE)).toBe(true);
  });

  it("limite le conducteur à son propre périmètre", () => {
    expect(hasPermission("DRIVER", PERMISSIONS.DRIVER_PORTAL)).toBe(true);
    expect(hasPermission("DRIVER", PERMISSIONS.DASHBOARD_VIEW)).toBe(false);
    expect(hasPermission("DRIVER", PERMISSIONS.DRIVERS_READ)).toBe(false);
    expect(hasPermission("DRIVER", PERMISSIONS.USERS_MANAGE)).toBe(false);
  });

  it("lève une erreur d'autorisation explicite", () => {
    expect(() =>
      assertPermission("DRIVER", PERMISSIONS.USERS_MANAGE),
    ).toThrow(AuthorizationError);
    expect(() =>
      assertPermission("ADMIN", PERMISSIONS.USERS_MANAGE),
    ).not.toThrow();
  });

  it("ne retourne que les permissions du rôle demandé", () => {
    const driverPermissions = getPermissionsForRole("DRIVER");
    expect(driverPermissions).toContain(PERMISSIONS.DRIVER_PORTAL);
    expect(driverPermissions).not.toContain(PERMISSIONS.USERS_MANAGE);
  });
});

describe("cloisonnement des dossiers conducteurs", () => {
  const driverRecord = { id: "driver-1", userId: "user-driver-1" };
  const otherRecord = { id: "driver-2", userId: "user-driver-2" };

  it("autorise un agent et un administrateur à consulter un dossier opérationnel", () => {
    expect(
      canAccessDriverRecord(
        { ...baseActor, role: "OFFICER", driverId: null },
        driverRecord,
      ),
    ).toBe(true);
    expect(
      canAccessDriverRecord(
        { ...baseActor, role: "ADMIN", driverId: null },
        driverRecord,
      ),
    ).toBe(true);
  });

  it("autorise un conducteur uniquement sur son dossier", () => {
    expect(canAccessDriverRecord(baseActor, driverRecord)).toBe(true);
    expect(canAccessDriverRecord(baseActor, otherRecord)).toBe(false);
    expect(
      canAccessDriverRecord(
        { ...baseActor, id: "user-driver-2" },
        driverRecord,
      ),
    ).toBe(false);
  });

  it("ne produit un périmètre personnel que pour un conducteur rattaché", () => {
    expect(getDriverScope(baseActor)).toEqual({
      userId: "user-driver-1",
      driverId: "driver-1",
    });
    expect(
      getDriverScope({ ...baseActor, role: "ADMIN", driverId: null }),
    ).toBeNull();
    expect(
      getDriverScope({ ...baseActor, driverId: null }),
    ).toBeNull();
  });
});
