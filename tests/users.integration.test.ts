import "dotenv/config";

import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/audit", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/audit")>();
  return {
    ...actual,
    recordActivityInTransaction: vi.fn(actual.recordActivityInTransaction),
  };
});

import { verifyPassword } from "better-auth/crypto";
import { prisma } from "@/lib/db/prisma";
import {
  AuthorizationError,
  BusinessRuleError,
  ConflictError,
} from "@/lib/errors";
import type { Actor } from "@/types/domain";
import { recordActivityInTransaction } from "@/lib/audit";
import {
  createManagedUser,
  getUserDetails,
  listUsers,
  setManagedUserActive,
  updateManagedUser,
} from "@/features/users/user.service";
import type { UserCreateInput } from "@/features/users/user.validation";

const hasTestDatabase = Boolean(process.env.TEST_DATABASE_URL);

describe.skipIf(!hasTestDatabase)("gestion des comptes utilisateurs", () => {
  const suffix = randomUUID().slice(0, 8).toUpperCase();
  const actorIds: string[] = [];
  const createdUserIds: string[] = [];

  let admin: Actor;
  let officer: Actor;

  async function createActor(
    role: "ADMIN" | "OFFICER",
    label: string,
  ): Promise<Actor> {
    const id = `usr-${role.toLowerCase()}-${suffix}-${label}`;
    const email = `${id.toLowerCase()}@sigsir.test`;
    await prisma.user.create({
      data: {
        id,
        name: `${label} ${role}`,
        firstName: label,
        lastName: `Compte${suffix}`,
        email,
        role,
        isActive: true,
      },
    });
    actorIds.push(id);
    return {
      id,
      firstName: label,
      lastName: `Compte${suffix}`,
      email,
      role,
      isActive: true,
    };
  }

  function userInput(
    label: string,
    overrides: Partial<UserCreateInput> = {},
  ): UserCreateInput {
    return {
      firstName: "Amina",
      lastName: `Kabila${label}`,
      email: `usr-${label.toLowerCase()}-${suffix}@sigsir.test`,
      password: "MotDePasse123",
      confirmPassword: "MotDePasse123",
      role: "OFFICER",
      ...overrides,
    };
  }

  async function createTarget(label: string): Promise<string> {
    const created = await createManagedUser(admin, userInput(label));
    createdUserIds.push(created.id);
    return created.id;
  }

  beforeAll(async () => {
    await prisma.$connect();
    admin = await createActor("ADMIN", "Admin");
    officer = await createActor("OFFICER", "Agent");
  });

  afterAll(async () => {
    const userIds = [...actorIds, ...createdUserIds];
    await prisma.activityLog.deleteMany({
      where: {
        OR: [
          { userId: { in: userIds } },
          { entityId: { in: createdUserIds } },
        ],
      },
    });
    await prisma.session.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.account.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.$disconnect();
  });

  it("crée un compte actif, hache le mot de passe et journalise USER_CREATED", async () => {
    const input = userInput("Creation");
    const created = await createManagedUser(admin, input);
    createdUserIds.push(created.id);

    const user = await prisma.user.findUniqueOrThrow({
      where: { id: created.id },
    });
    expect(user.name).toBe("Amina KabilaCreation");
    expect(user.email).toBe(input.email.toLowerCase());
    expect(user.role).toBe("OFFICER");
    expect(user.isActive).toBe(true);

    const account = await prisma.account.findFirstOrThrow({
      where: { userId: created.id, providerId: "credential" },
    });
    expect(account.accountId).toBe(created.id);
    expect(account.password).not.toBe(input.password);
    expect(account.password?.length).toBeGreaterThan(20);
    await expect(
      verifyPassword({
        hash: account.password ?? "",
        password: input.password,
      }),
    ).resolves.toBe(true);

    const audit = await prisma.activityLog.findFirst({
      where: {
        action: "USER_CREATED",
        entityType: "User",
        entityId: created.id,
        userId: admin.id,
      },
    });
    expect(audit).not.toBeNull();
  });

  it("attribue le rôle Finance par une opération administrateur", async () => {
    const input = userInput("Finance", { role: "FINANCE" });
    const created = await createManagedUser(admin, input);
    createdUserIds.push(created.id);

    const stored = await prisma.user.findUniqueOrThrow({
      where: { id: created.id },
      select: { role: true },
    });
    expect(stored.role).toBe("FINANCE");
  });

  it("refuse un e-mail déjà utilisé, sans tenir compte de la casse", async () => {
    const input = userInput("Doublon");
    const created = await createManagedUser(admin, input);
    createdUserIds.push(created.id);

    await expect(
      createManagedUser(admin, {
        ...input,
        email: input.email.toUpperCase(),
      }),
    ).rejects.toBeInstanceOf(ConflictError);

    expect(
      await prisma.user.count({
        where: { email: input.email.toLowerCase() },
      }),
    ).toBe(1);
  });

  it("modifie l'identité et le rôle avec deux événements d'audit", async () => {
    const userId = await createTarget("Modification");

    const result = await updateManagedUser(admin, {
      userId,
      firstName: "Patrick",
      lastName: "Ilunga",
      role: "ADMIN",
    });
    expect(result.changed).toBe(true);

    const updated = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(updated.name).toBe("Patrick Ilunga");
    expect(updated.role).toBe("ADMIN");

    const actions = await prisma.activityLog.findMany({
      where: {
        entityType: "User",
        entityId: userId,
        action: { in: ["USER_UPDATED", "USER_ROLE_CHANGED"] },
      },
      orderBy: { createdAt: "asc" },
    });
    expect(actions.map((entry) => entry.action).sort()).toEqual([
      "USER_ROLE_CHANGED",
      "USER_UPDATED",
    ]);

    const noop = await updateManagedUser(admin, {
      userId,
      firstName: "Patrick",
      lastName: "Ilunga",
      role: "ADMIN",
    });
    expect(noop.changed).toBe(false);
  });

  it("empêche un administrateur de retirer ses propres droits", async () => {
    await expect(
      updateManagedUser(admin, {
        userId: admin.id,
        firstName: admin.firstName,
        lastName: admin.lastName,
        role: "OFFICER",
      }),
    ).rejects.toBeInstanceOf(BusinessRuleError);

    const stored = await prisma.user.findUniqueOrThrow({
      where: { id: admin.id },
    });
    expect(stored.role).toBe("ADMIN");
  });

  it("désactive un compte, révoque ses sessions et journalise l'événement", async () => {
    const userId = await createTarget("Desactivation");
    await prisma.session.create({
      data: {
        id: `usr-session-${suffix}-${randomUUID()}`,
        token: `usr-token-${suffix}-${randomUUID()}`,
        userId,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });

    const result = await setManagedUserActive(admin, {
      userId,
      isActive: false,
    });
    expect(result.changed).toBe(true);

    const stored = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(stored.isActive).toBe(false);
    expect(await prisma.session.count({ where: { userId } })).toBe(0);

    const audit = await prisma.activityLog.findFirst({
      where: {
        action: "USER_DEACTIVATED",
        entityType: "User",
        entityId: userId,
        userId: admin.id,
      },
    });
    expect(audit).not.toBeNull();

    const reactivated = await setManagedUserActive(admin, {
      userId,
      isActive: true,
    });
    expect(reactivated.changed).toBe(true);
    expect(
      await prisma.activityLog.count({
        where: { action: "USER_ACTIVATED", entityId: userId },
      }),
    ).toBe(1);
  });

  it("empêche un administrateur de désactiver son propre compte", async () => {
    await expect(
      setManagedUserActive(admin, { userId: admin.id, isActive: false }),
    ).rejects.toBeInstanceOf(BusinessRuleError);

    const stored = await prisma.user.findUniqueOrThrow({
      where: { id: admin.id },
    });
    expect(stored.isActive).toBe(true);
  });

  it("refuse toutes les opérations à un agent non administrateur", async () => {
    await expect(
      createManagedUser(officer, userInput("Interdit")),
    ).rejects.toBeInstanceOf(AuthorizationError);
    await expect(
      listUsers(officer, { q: "", page: 1 }),
    ).rejects.toBeInstanceOf(AuthorizationError);
    await expect(
      getUserDetails(officer, admin.id),
    ).rejects.toBeInstanceOf(AuthorizationError);
    await expect(
      updateManagedUser(officer, {
        userId: admin.id,
        firstName: "Autre",
        lastName: "Nom",
        role: "ADMIN",
      }),
    ).rejects.toBeInstanceOf(AuthorizationError);
    await expect(
      setManagedUserActive(officer, { userId: admin.id, isActive: false }),
    ).rejects.toBeInstanceOf(AuthorizationError);
  });

  it("recherche et pagine les comptes", async () => {
    const userId = await createTarget("Recherche");
    const result = await listUsers(admin, { q: "Recherche", page: 1 });

    expect(result.items.some((user) => user.id === userId)).toBe(true);
    expect(result.total).toBeGreaterThanOrEqual(1);
    expect(result.page).toBe(1);

    const details = await getUserDetails(admin, userId);
    expect(details?.email).toBe(
      `usr-recherche-${suffix}@sigsir.test`.toLowerCase(),
    );
  });

  it("annule la création si le journal d'audit échoue", async () => {
    const input = userInput("AuditEchec");
    vi.mocked(recordActivityInTransaction).mockRejectedValueOnce(
      new Error("Simulation d'échec du journal d'audit utilisateur"),
    );

    await expect(createManagedUser(admin, input)).rejects.toThrow(
      /journal d'audit/i,
    );

    expect(await prisma.user.count({ where: { email: input.email } })).toBe(0);
  });
});
