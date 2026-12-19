import "server-only";

import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { recordActivityInTransaction } from "@/lib/audit";
import {
  BusinessRuleError,
  ConflictError,
  NotFoundError,
} from "@/lib/errors";
import {
  DEFAULT_PAGE_SIZE,
  getPaginationMeta,
} from "@/lib/pagination";
import { assertPermission, PERMISSIONS } from "@/lib/permissions";
import type { Actor, StoredUserRole } from "@/types/domain";
import type {
  UserCreateInput,
  UserListQuery,
  UserStatusInput,
  UserUpdateInput,
} from "@/features/users/user.validation";

export type UserListItem = {
  id: string;
  name: string;
  email: string;
  role: StoredUserRole;
  isActive: boolean;
  createdAt: Date;
};

export type UserListResult = {
  items: UserListItem[];
  total: number;
  page: number;
  totalPages: number;
};

export type UserDetails = {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  email: string;
  role: StoredUserRole;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  emailVerified: boolean;
  driver: { id: string; driverLicenseNumber: string | null } | null;
  counts: {
    violationsRegistered: number;
    paymentsRecorded: number;
    refundsAuthorized: number;
  };
  history: {
    id: string;
    action: string;
    description: string;
    createdAt: Date;
    actorName: string | null;
  }[];
};

function fullName(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`.trim();
}

function isUniqueConstraintError(error: unknown): boolean {
  return (error as { code?: string }).code === "P2002";
}

function duplicateEmailError(): ConflictError {
  return new ConflictError(
    "Un compte existe déjà avec cette adresse e-mail.",
  );
}

export async function listUsers(
  actor: Actor,
  query: UserListQuery,
): Promise<UserListResult> {
  assertPermission(actor.role, PERMISSIONS.USERS_MANAGE);

  const where: Prisma.UserWhereInput = query.q
    ? {
        OR: [
          { name: { contains: query.q, mode: "insensitive" } },
          { firstName: { contains: query.q, mode: "insensitive" } },
          { lastName: { contains: query.q, mode: "insensitive" } },
          { email: { contains: query.q, mode: "insensitive" } },
        ],
      }
    : {};

  const total = await prisma.user.count({ where });
  const pagination = getPaginationMeta(total, query.page);
  const rows = await prisma.user.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { name: "asc" }],
    skip: pagination.skip,
    take: DEFAULT_PAGE_SIZE,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  return {
    items: rows.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role as StoredUserRole,
      isActive: user.isActive,
      createdAt: user.createdAt,
    })),
    total,
    page: pagination.page,
    totalPages: pagination.totalPages,
  };
}

export async function getUserDetails(
  actor: Actor,
  userId: string,
): Promise<UserDetails | null> {
  assertPermission(actor.role, PERMISSIONS.USERS_MANAGE);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      firstName: true,
      lastName: true,
      email: true,
      role: true,
      isActive: true,
      emailVerified: true,
      createdAt: true,
      updatedAt: true,
      driver: {
        select: { id: true, driverLicenseNumber: true },
      },
      _count: {
        select: {
          violationsRegistered: true,
          paymentsRecorded: true,
          refundsAuthorized: true,
        },
      },
    },
  });

  if (!user) return null;

  const history = await prisma.activityLog.findMany({
    where: { entityType: "User", entityId: user.id },
    orderBy: { createdAt: "desc" },
    take: 25,
    select: {
      id: true,
      action: true,
      description: true,
      createdAt: true,
      user: { select: { firstName: true, lastName: true } },
    },
  });

  return {
    id: user.id,
    name: user.name,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role as StoredUserRole,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    emailVerified: user.emailVerified,
    driver: user.driver,
    counts: user._count,
    history: history.map((entry) => ({
      id: entry.id,
      action: entry.action,
      description: entry.description,
      createdAt: entry.createdAt,
      actorName: entry.user
        ? fullName(entry.user.firstName, entry.user.lastName)
        : null,
    })),
  };
}

export async function createManagedUser(
  actor: Actor,
  input: UserCreateInput,
): Promise<{ id: string }> {
  assertPermission(actor.role, PERMISSIONS.USERS_MANAGE);

  const email = input.email.toLowerCase();
  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) throw duplicateEmailError();

  // Le mot de passe est haché par l'implémentation Better Auth : aucun mot de
  // passe en clair n'est écrit, et le compte credential reste compatible avec
  // la connexion e-mail / mot de passe existante.
  const passwordHash = await hashPassword(input.password);
  const name = fullName(input.firstName, input.lastName);

  try {
    return await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name,
          firstName: input.firstName,
          lastName: input.lastName,
          email,
          emailVerified: false,
          role: input.role,
          isActive: true,
        },
        select: { id: true },
      });

      await tx.account.create({
        data: {
          id: randomUUID(),
          accountId: user.id,
          providerId: "credential",
          userId: user.id,
          password: passwordHash,
        },
      });

      await recordActivityInTransaction(tx, {
        userId: actor.id,
        action: "USER_CREATED",
        entityType: "User",
        entityId: user.id,
        description: `Création du compte ${email} avec le rôle ${input.role}.`,
      });

      return { id: user.id };
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) throw duplicateEmailError();
    throw error;
  }
}

export async function updateManagedUser(
  actor: Actor,
  input: UserUpdateInput,
): Promise<{ changed: boolean }> {
  assertPermission(actor.role, PERMISSIONS.USERS_MANAGE);

  if (input.userId === actor.id && input.role !== "ADMIN") {
    throw new BusinessRuleError(
      "Vous ne pouvez pas retirer vos propres droits d'administration.",
    );
  }

  return prisma.$transaction(async (tx) => {
    const current = await tx.user.findUnique({
      where: { id: input.userId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
      },
    });

    if (!current) throw new NotFoundError("Utilisateur introuvable.");

    if (current.role === "DRIVER") {
      throw new BusinessRuleError(
        "Ce compte conducteur historique est conservé sans accès applicatif. Créez un compte interne distinct si nécessaire.",
      );
    }

    const name = fullName(input.firstName, input.lastName);
    const nameChanged =
      current.firstName !== input.firstName ||
      current.lastName !== input.lastName;
    const roleChanged = current.role !== input.role;
    const changed = nameChanged || roleChanged;

    if (!changed) return { changed: false };

    await tx.user.update({
      where: { id: current.id },
      data: {
        firstName: input.firstName,
        lastName: input.lastName,
        name,
        role: input.role,
      },
    });

    if (nameChanged) {
      await recordActivityInTransaction(tx, {
        userId: actor.id,
        action: "USER_UPDATED",
        entityType: "User",
        entityId: current.id,
        description: `Identité du compte mise à jour : « ${fullName(current.firstName, current.lastName)} » devient « ${name} ».`,
      });
    }

    if (roleChanged) {
      await recordActivityInTransaction(tx, {
        userId: actor.id,
        action: "USER_ROLE_CHANGED",
        entityType: "User",
        entityId: current.id,
        description: `Rôle modifié de ${current.role} vers ${input.role} pour le compte ${name}.`,
      });
    }

    return { changed: true };
  });
}

export async function setManagedUserActive(
  actor: Actor,
  input: UserStatusInput,
): Promise<{ changed: boolean }> {
  assertPermission(actor.role, PERMISSIONS.USERS_MANAGE);

  if (input.userId === actor.id && !input.isActive) {
    throw new BusinessRuleError(
      "Vous ne pouvez pas désactiver votre propre compte.",
    );
  }

  return prisma.$transaction(async (tx) => {
    const current = await tx.user.findUnique({
      where: { id: input.userId },
      select: {
        id: true,
        name: true,
        role: true,
        isActive: true,
      },
    });

    if (!current) throw new NotFoundError("Utilisateur introuvable.");

    if (current.isActive === input.isActive) {
      return { changed: false };
    }

    await tx.user.update({
      where: { id: current.id },
      data: { isActive: input.isActive },
    });

    if (!input.isActive) {
      // Une désactivation prend effet immédiatement : les sessions existantes
      // sont révoquées en plus du contrôle d'activité fait à chaque requête.
      await tx.session.deleteMany({ where: { userId: current.id } });
    }

    await recordActivityInTransaction(tx, {
      userId: actor.id,
      action: input.isActive ? "USER_ACTIVATED" : "USER_DEACTIVATED",
      entityType: "User",
      entityId: current.id,
      description: input.isActive
        ? `Compte ${current.name} (${current.role}) réactivé.`
        : `Compte ${current.name} (${current.role}) désactivé et sessions révoquées.`,
    });

    return { changed: true };
  });
}
