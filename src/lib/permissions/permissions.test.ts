import { describe, expect, it } from "vitest";
import {
  assertPermission,
  getPermissionsForRole,
  hasPermission,
  PERMISSIONS,
} from "@/lib/permissions";
import { AuthorizationError } from "@/lib/errors";
import { isInternalRole } from "@/types/domain";

describe("role permission matrix", () => {
  it("keeps authentication limited to internal application roles", () => {
    expect(isInternalRole("ADMIN")).toBe(true);
    expect(isInternalRole("OFFICER")).toBe(true);
    expect(isInternalRole("FINANCE")).toBe(true);
    expect(isInternalRole("DRIVER")).toBe(false);
  });

  it("gives administrators system oversight", () => {
    for (const permission of Object.values(PERMISSIONS)) {
      expect(hasPermission("ADMIN", permission)).toBe(true);
    }
  });

  it("allows officers operational work without payment access", () => {
    for (const permission of [
      PERMISSIONS.INFRACTIONS_READ,
      PERMISSIONS.INFRACTIONS_CREATE,
      PERMISSIONS.DRIVERS_READ,
      PERMISSIONS.DRIVERS_CREATE,
      PERMISSIONS.DRIVERS_UPDATE,
      PERMISSIONS.VEHICLES_READ,
      PERMISSIONS.VEHICLES_CREATE,
      PERMISSIONS.VEHICLES_UPDATE,
      PERMISSIONS.ACTIVITIES_READ,
    ]) expect(hasPermission("OFFICER", permission)).toBe(true);
    for (const permission of [
      PERMISSIONS.PAYMENTS_READ,
      PERMISSIONS.PAYMENTS_CREATE,
      PERMISSIONS.PAYMENTS_REFUND,
    ]) expect(hasPermission("OFFICER", permission)).toBe(false);
  });

  it("allows finance payment work without violation or administration access", () => {
    expect(hasPermission("FINANCE", PERMISSIONS.PAYMENTS_READ)).toBe(true);
    expect(hasPermission("FINANCE", PERMISSIONS.PAYMENTS_CREATE)).toBe(true);
    expect(hasPermission("FINANCE", PERMISSIONS.FINES_READ)).toBe(true);
    for (const permission of [
      PERMISSIONS.INFRACTIONS_READ,
      PERMISSIONS.INFRACTIONS_CREATE,
      PERMISSIONS.CATEGORIES_MANAGE,
      PERMISSIONS.USERS_MANAGE,
      PERMISSIONS.REPORTS_READ,
      PERMISSIONS.PAYMENTS_REFUND,
    ]) expect(hasPermission("FINANCE", permission)).toBe(false);
  });

  it("throws on denied permission checks", () => {
    expect(() => assertPermission("OFFICER", PERMISSIONS.PAYMENTS_CREATE))
      .toThrow(AuthorizationError);
    expect(() => assertPermission("FINANCE", PERMISSIONS.INFRACTIONS_CREATE))
      .toThrow(AuthorizationError);
    expect(getPermissionsForRole("FINANCE")).toContain(PERMISSIONS.PAYMENTS_CREATE);
  });
});
