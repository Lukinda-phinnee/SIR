import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { recordActivityInTransaction } from "@/lib/audit";
import {
  BusinessRuleError,
  ConflictError,
  NotFoundError,
} from "@/lib/errors";
import { assertPermission, PERMISSIONS } from "@/lib/permissions";
import {
  DEFAULT_PAGE_SIZE,
  getPaginationMeta,
} from "@/lib/pagination";
import type { Actor, ViolationStatus } from "@/types/domain";
import type {
  CategoryInput,
  CategoryListQuery,
} from "@/features/violation-categories/category.validation";

export type CategoryListItem = {
  id: string;
  name: string;
  description: string | null;
  fineAmount: string;
  isActive: boolean;
  violationCount: number;
  createdAt: Date;
  updatedAt: Date;
};

export type CategoryListResult = {
  items: CategoryListItem[];
  total: number;
  page: number;
  totalPages: number;
};

export type CategoryViolationItem = {
  id: string;
  referenceNumber: string;
  violationDate: Date;
  status: ViolationStatus;
  amount: string;
  plate: string;
  driverName: string;
};

export type CategoryDetails = CategoryListItem & {
  recentViolations: CategoryViolationItem[];
};

function categoryWhere(query: CategoryListQuery): Prisma.ViolationCategoryWhereInput {
  return {
    ...(query.q
      ? { name: { contains: query.q, mode: "insensitive" } }
      : {}),
    ...(query.statut === "active"
      ? { isActive: true }
      : query.statut === "inactive"
        ? { isActive: false }
        : {}),
  };
}

function driverDisplayName(driver: {
  firstName: string | null;
  lastName: string | null;
  driverLicenseNumber: string | null;
  user: { firstName: string; lastName: string } | null;
}): string {
  if (driver.user) {
    return `${driver.user.firstName} ${driver.user.lastName}`;
  }
  if (driver.firstName || driver.lastName) {
    return `${driver.firstName ?? ""} ${driver.lastName ?? ""}`.trim();
  }
  return driver.driverLicenseNumber ? `Permis ${driver.driverLicenseNumber}` : "Conducteur non référencé";
}

export async function listCategories(
  actor: Actor,
  query: CategoryListQuery,
): Promise<CategoryListResult> {
  assertPermission(actor.role, PERMISSIONS.CATEGORIES_READ);

  const where = categoryWhere(query);
  const total = await prisma.violationCategory.count({ where });
  const pagination = getPaginationMeta(total, query.page);
  const rows = await prisma.violationCategory.findMany({
    where,
    orderBy: { name: "asc" },
    skip: pagination.skip,
    take: DEFAULT_PAGE_SIZE,
    select: {
      id: true,
      name: true,
      description: true,
      fineAmount: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
      _count: { select: { violations: true } },
    },
  });

  return {
    items: rows.map((category) => ({
      id: category.id,
      name: category.name,
      description: category.description,
      fineAmount: category.fineAmount.toFixed(2),
      isActive: category.isActive,
      violationCount: category._count.violations,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt,
    })),
    total,
    page: pagination.page,
    totalPages: pagination.totalPages,
  };
}

export async function getCategoryDetails(
  actor: Actor,
  categoryId: string,
): Promise<CategoryDetails | null> {
  assertPermission(actor.role, PERMISSIONS.CATEGORIES_READ);

  const category = await prisma.violationCategory.findUnique({
    where: { id: categoryId },
    select: {
      id: true,
      name: true,
      description: true,
      fineAmount: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
      _count: { select: { violations: true } },
      violations: {
        orderBy: { violationDate: "desc" },
        take: 5,
        select: {
          id: true,
          referenceNumber: true,
          violationDate: true,
          status: true,
          fineAmountSnapshot: true,
          vehicle: { select: { registrationNumber: true } },
          driver: {
            select: {
              firstName: true,
              lastName: true,
              driverLicenseNumber: true,
              user: { select: { firstName: true, lastName: true } },
            },
          },
        },
      },
    },
  });

  if (!category) return null;

  return {
    id: category.id,
    name: category.name,
    description: category.description,
    fineAmount: category.fineAmount.toFixed(2),
    isActive: category.isActive,
    violationCount: category._count.violations,
    createdAt: category.createdAt,
    updatedAt: category.updatedAt,
    recentViolations: category.violations.map((violation) => ({
      id: violation.id,
      referenceNumber: violation.referenceNumber,
      violationDate: violation.violationDate,
      status: violation.status as ViolationStatus,
      amount: violation.fineAmountSnapshot.toFixed(2),
      plate: violation.vehicle.registrationNumber,
      driverName: driverDisplayName(violation.driver),
    })),
  };
}

export async function listSelectableCategories(
  actor: Actor,
): Promise<
  { id: string; name: string; description: string | null; fineAmount: string }[]
> {
  assertPermission(actor.role, PERMISSIONS.CATEGORIES_READ);

  const categories = await prisma.violationCategory.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      description: true,
      fineAmount: true,
    },
  });

  return categories.map((category) => ({
    id: category.id,
    name: category.name,
    description: category.description,
    fineAmount: category.fineAmount.toFixed(2),
  }));
}

async function assertNameAvailable(
  name: string,
  excludeId?: string,
): Promise<void> {
  const existing = await prisma.violationCategory.findFirst({
    where: {
      name: { equals: name, mode: "insensitive" },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true },
  });

  if (existing) {
    throw new ConflictError("Une catégorie porte déjà ce nom.");
  }
}

export async function createCategory(
  actor: Actor,
  input: CategoryInput,
): Promise<{ id: string }> {
  assertPermission(actor.role, PERMISSIONS.CATEGORIES_MANAGE);
  await assertNameAvailable(input.name);

  try {
    return await prisma.$transaction(async (tx) => {
      const category = await tx.violationCategory.create({
        data: {
          name: input.name,
          description: input.description,
          fineAmount: input.fineAmount,
        },
        select: { id: true, name: true },
      });

      await recordActivityInTransaction(tx, {
        userId: actor.id,
        action: "CATEGORY_CREATED",
        entityType: "ViolationCategory",
        entityId: category.id,
        description: `Création de la catégorie « ${category.name} ».`,
      });

      return { id: category.id };
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      throw new ConflictError("Une catégorie porte déjà ce nom.");
    }
    throw error;
  }
}

export async function updateCategory(
  actor: Actor,
  categoryId: string,
  input: CategoryInput,
): Promise<void> {
  assertPermission(actor.role, PERMISSIONS.CATEGORIES_MANAGE);

  const existing = await prisma.violationCategory.findUnique({
    where: { id: categoryId },
    select: { id: true, name: true },
  });

  if (!existing) throw new NotFoundError("Catégorie introuvable.");

  await assertNameAvailable(input.name, categoryId);

  try {
    await prisma.$transaction(async (tx) => {
      const category = await tx.violationCategory.update({
        where: { id: categoryId },
        data: {
          name: input.name,
          description: input.description,
          fineAmount: input.fineAmount,
        },
        select: { name: true },
      });

      await recordActivityInTransaction(tx, {
        userId: actor.id,
        action: "CATEGORY_UPDATED",
        entityType: "ViolationCategory",
        entityId: categoryId,
        description: `Modification de la catégorie « ${category.name} ».`,
      });
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      throw new ConflictError("Une catégorie porte déjà ce nom.");
    }
    throw error;
  }
}

export async function setCategoryActive(
  actor: Actor,
  categoryId: string,
  isActive: boolean,
): Promise<void> {
  assertPermission(actor.role, PERMISSIONS.CATEGORIES_MANAGE);

  const existing = await prisma.violationCategory.findUnique({
    where: { id: categoryId },
    select: { id: true, name: true, isActive: true },
  });

  if (!existing) throw new NotFoundError("Catégorie introuvable.");
  if (existing.isActive === isActive) return;

  await prisma.$transaction(async (tx) => {
    await tx.violationCategory.update({
      where: { id: categoryId },
      data: { isActive },
    });

    await recordActivityInTransaction(tx, {
      userId: actor.id,
      action: isActive ? "CATEGORY_ACTIVATED" : "CATEGORY_DEACTIVATED",
      entityType: "ViolationCategory",
      entityId: categoryId,
      description: `${isActive ? "Activation" : "Désactivation"} de la catégorie « ${existing.name} ».`,
    });
  });
}

export async function deleteCategory(
  actor: Actor,
  categoryId: string,
): Promise<void> {
  assertPermission(actor.role, PERMISSIONS.CATEGORIES_MANAGE);

  const category = await prisma.violationCategory.findUnique({
    where: { id: categoryId },
    select: {
      id: true,
      name: true,
      _count: { select: { violations: true } },
    },
  });

  if (!category) throw new NotFoundError("Catégorie introuvable.");
  if (category._count.violations > 0) {
    throw new BusinessRuleError(
      "Cette catégorie possède des infractions historiques et ne peut pas être supprimée. Désactivez-la à la place.",
    );
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.violationCategory.delete({ where: { id: categoryId } });
      await recordActivityInTransaction(tx, {
        userId: actor.id,
        action: "CATEGORY_DELETED",
        entityType: "ViolationCategory",
        entityId: categoryId,
        description: `Suppression de la catégorie « ${category.name} ».`,
      });
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P2003") {
      throw new BusinessRuleError(
        "Cette catégorie est référencée par des données historiques et ne peut pas être supprimée.",
      );
    }
    throw error;
  }
}
