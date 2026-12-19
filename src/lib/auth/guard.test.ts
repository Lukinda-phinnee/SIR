import { beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ role: "DRIVER", active: true }));
const findUnique = vi.hoisted(() => vi.fn());
const getSession = vi.hoisted(() => vi.fn());

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return { ...actual, cache: (fn: unknown) => fn };
});
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({
  redirect: (destination: string) => { throw new Error(`REDIRECT:${destination}`); },
}));
vi.mock("@/lib/auth/server", () => ({ auth: { api: { getSession } } }));
vi.mock("@/lib/db/prisma", () => ({ prisma: { user: { findUnique } } }));

import {
  getCurrentActor,
  requireActionPermission,
  requirePagePermission,
} from "@/lib/auth/guard";
import { AuthorizationError } from "@/lib/errors";
import { PERMISSIONS } from "@/lib/permissions";

describe("server session authorization", () => {
  beforeEach(() => {
    session.role = "DRIVER";
    session.active = true;
    getSession.mockResolvedValue({ user: { id: "historical-driver" } });
    findUnique.mockImplementation(async () => ({
      id: "historical-driver",
      firstName: "Amina",
      lastName: "Test",
      email: "driver@example.test",
      role: session.role,
      isActive: session.active,
    }));
  });

  it("rejects a pre-existing DRIVER session for actor and protected page access", async () => {
    expect(await getCurrentActor()).toBeNull();
    await expect(requirePagePermission(PERMISSIONS.DASHBOARD_VIEW))
      .rejects.toThrow("REDIRECT:/login");
  });

  it("rejects direct protected actions from a pre-existing DRIVER session", async () => {
    await expect(requireActionPermission(PERMISSIONS.PAYMENTS_CREATE))
      .rejects.toBeInstanceOf(AuthorizationError);
  });

  it("retains authentication for active internal roles and blocks inactive users", async () => {
    session.role = "FINANCE";
    expect((await getCurrentActor())?.role).toBe("FINANCE");
    session.active = false;
    expect(await getCurrentActor()).toBeNull();
  });

  it("blocks officer payment pages at the server guard", async () => {
    session.role = "OFFICER";
    await expect(requirePagePermission(PERMISSIONS.PAYMENTS_READ))
      .rejects.toThrow("REDIRECT:/acces-refuse");
  });

  it("blocks finance violation pages at the server guard", async () => {
    session.role = "FINANCE";
    await expect(requirePagePermission(PERMISSIONS.INFRACTIONS_READ))
      .rejects.toThrow("REDIRECT:/acces-refuse");
  });
});
