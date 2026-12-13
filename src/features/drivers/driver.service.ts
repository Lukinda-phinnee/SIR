import "server-only";

import { Prisma } from "@/generated/prisma/client";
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
import type {
  Actor,
  PaymentMethod,
  PaymentStatus,
  ViolationStatus,
} from "@/types/domain";
import type {
  DriverInput,
  DriverListQuery,
} from "@/features/drivers/driver.validation";
import { calculatePaymentBalance } from "@/features/payments/payment-balance";

export type LinkedAccount = {
  id: string;
  email: string;
  isActive: boolean;
};

export type DriverListItem = {
  id: string;
  firstName: string;
  lastName: string;
  driverLicenseNumber: string;
  phone: string;
  address: string | null;
  dateOfBirth: Date | null;
  account: LinkedAccount | null;
  vehicleCount: number;
  violationCount: number;
  pendingCount: number;
  pendingAmount: string;
  createdAt: Date;
  updatedAt: Date;
};

export type DriverListResult = {
  items: DriverListItem[];
  total: number;
  page: number;
  totalPages: number;
};

export type DriverVehicleItem = {
  id: string;
  registrationNumber: string;
  make: string;
  model: string;
  color: string;
  vehicleType: string;
};

export type DriverViolationItem = {
  id: string;
  referenceNumber: string;
  categoryName: string;
  plate: string;
  violationDate: Date;
  location: string;
  status: ViolationStatus;
  amount: string;
  paymentStatus: PaymentStatus | null;
  paymentMethod: PaymentMethod | null;
};

export type DriverDetails = DriverListItem & {
  vehicles: DriverVehicleItem[];
  violations: DriverViolationItem[];
};

export type DriverOption = {
  id: string;
  label: string;
  driverLicenseNumber: string;
};

type DriverWithNames = {
  firstName: string | null;
  lastName: string | null;
  driverLicenseNumber: string;
  user: { firstName: string; lastName: string } | null;
};

export function resolveDriverName(driver: DriverWithNames): string {
  if (driver.user) {
    return `${driver.user.firstName} ${driver.user.lastName}`.trim();
  }
  if (driver.firstName || driver.lastName) {
    return `${driver.firstName ?? ""} ${driver.lastName ?? ""}`.trim();
  }
  return `Conducteur ${driver.driverLicenseNumber}`;
}

function driverSearchWhere(q: string): Prisma.DriverWhereInput {
  if (!q) return {};

  return {
    OR: [
      { firstName: { contains: q, mode: "insensitive" } },
      { lastName: { contains: q, mode: "insensitive" } },
      { driverLicenseNumber: { contains: q, mode: "insensitive" } },
      { phone: { contains: q, mode: "insensitive" } },
      {
        user: {
          is: {
            OR: [
              { firstName: { contains: q, mode: "insensitive" } },
              { lastName: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
            ],
          },
        },
      },
    ],
  };
}

function accountWhere(
  account: DriverListQuery["compte"],
): Prisma.DriverWhereInput {
  if (account === "linked") return { userId: { not: null } };
  if (account === "unlinked") return { userId: null };
  return {};
}

export async function listDrivers(
  actor: Actor,
  query: DriverListQuery,
): Promise<DriverListResult> {
  assertPermission(actor.role, PERMISSIONS.DRIVERS_READ);

  const where: Prisma.DriverWhereInput = {
    AND: [driverSearchWhere(query.q), accountWhere(query.compte)],
  };

  const total = await prisma.driver.count({ where });
  const pagination = getPaginationMeta(total, query.page);
  const rows = await prisma.driver.findMany({
    where,
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    skip: pagination.skip,
    take: DEFAULT_PAGE_SIZE,
    select: {
      id: true,
      firstName: true,
      lastName: true,
      driverLicenseNumber: true,
      phone: true,
      address: true,
      dateOfBirth: true,
      createdAt: true,
      updatedAt: true,
      user: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          isActive: true,
        },
      },
      _count: { select: { vehicles: true, violations: true } },
    },
  });

  const driverIds = rows.map((driver) => driver.id);
  const pendingRows =
    driverIds.length > 0
      ? await prisma.violation.groupBy({
          by: ["driverId"],
          where: { driverId: { in: driverIds }, status: "PENDING" },
          _count: { _all: true },
          _sum: { fineAmountSnapshot: true },
        })
      : [];

  const pendingByDriver = new Map(
    pendingRows.map((row) => [
      row.driverId,
      {
        count: row._count._all,
        amount: row._sum.fineAmountSnapshot?.toFixed(2) ?? "0.00",
      },
    ]),
  );

  return {
    items: rows.map((driver) => {
      const pending = pendingByDriver.get(driver.id);
      return {
        id: driver.id,
        firstName:
          driver.user?.firstName ?? driver.firstName ?? "Conducteur",
        lastName: driver.user?.lastName ?? driver.lastName ?? "",
        driverLicenseNumber: driver.driverLicenseNumber,
        phone: driver.phone,
        address: driver.address,
        dateOfBirth: driver.dateOfBirth,
        account: driver.user
          ? {
              id: driver.user.id,
              email: driver.user.email,
              isActive: driver.user.isActive,
            }
          : null,
        vehicleCount: driver._count.vehicles,
        violationCount: driver._count.violations,
        pendingCount: pending?.count ?? 0,
        pendingAmount: pending?.amount ?? "0.00",
        createdAt: driver.createdAt,
        updatedAt: driver.updatedAt,
      };
    }),
    total,
    page: pagination.page,
    totalPages: pagination.totalPages,
  };
}

export async function getDriverOptions(actor: Actor): Promise<DriverOption[]> {
  assertPermission(actor.role, PERMISSIONS.DRIVERS_READ);

  const drivers = await prisma.driver.findMany({
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    select: {
      id: true,
      firstName: true,
      lastName: true,
      driverLicenseNumber: true,
      user: { select: { firstName: true, lastName: true } },
    },
  });

  return drivers.map((driver) => ({
    id: driver.id,
    label: resolveDriverName(driver),
    driverLicenseNumber: driver.driverLicenseNumber,
  }));
}

export async function getDriverDetails(
  actor: Actor,
  driverId: string,
): Promise<DriverDetails | null> {
  assertPermission(actor.role, PERMISSIONS.DRIVERS_READ);

  const driver = await prisma.driver.findUnique({
    where: { id: driverId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      driverLicenseNumber: true,
      phone: true,
      address: true,
      dateOfBirth: true,
      createdAt: true,
      updatedAt: true,
      user: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          isActive: true,
        },
      },
      vehicles: {
        orderBy: { registrationNumber: "asc" },
        select: {
          id: true,
          registrationNumber: true,
          make: true,
          model: true,
          color: true,
          vehicleType: true,
        },
      },
      violations: {
        orderBy: { violationDate: "desc" },
        select: {
          id: true,
          referenceNumber: true,
          violationDate: true,
          location: true,
          status: true,
          fineAmountSnapshot: true,
          category: { select: { name: true } },
          vehicle: { select: { registrationNumber: true } },
          payments: {
            orderBy: { paymentDate: "desc" },
            take: 1,
            select: { amount: true, status: true, paymentMethod: true },
          },
        },
      },
    },
  });

  if (!driver) return null;

  const pending = driver.violations.filter(
    (violation) => violation.status === "PENDING",
  );
  const pendingAmount = pending.reduce(
    (sum, violation) =>
      sum.plus(
        calculatePaymentBalance(
          violation.fineAmountSnapshot,
          violation.payments,
        ).outstandingAmount,
      ),
    new Prisma.Decimal(0),
  );

  return {
    id: driver.id,
    firstName: driver.user?.firstName ?? driver.firstName ?? "Conducteur",
    lastName: driver.user?.lastName ?? driver.lastName ?? "",
    driverLicenseNumber: driver.driverLicenseNumber,
    phone: driver.phone,
    address: driver.address,
    dateOfBirth: driver.dateOfBirth,
    account: driver.user
      ? {
          id: driver.user.id,
          email: driver.user.email,
          isActive: driver.user.isActive,
        }
      : null,
    vehicleCount: driver.vehicles.length,
    violationCount: driver.violations.length,
    pendingCount: pending.length,
    pendingAmount: pendingAmount.toFixed(2),
    createdAt: driver.createdAt,
    updatedAt: driver.updatedAt,
    vehicles: driver.vehicles,
    violations: driver.violations.map((violation) => ({
      id: violation.id,
      referenceNumber: violation.referenceNumber,
      categoryName: violation.category.name,
      plate: violation.vehicle.registrationNumber,
      violationDate: violation.violationDate,
      location: violation.location,
      status: violation.status as ViolationStatus,
      amount: violation.fineAmountSnapshot.toFixed(2),
      paymentStatus:
        (violation.payments[0]?.status as PaymentStatus | undefined) ?? null,
      paymentMethod:
        (violation.payments[0]?.paymentMethod as PaymentMethod | undefined) ??
        null,
    })),
  };
}

async function assertLicenceAvailable(
  driverLicenseNumber: string,
  excludeId?: string,
): Promise<void> {
  const existing = await prisma.driver.findFirst({
    where: {
      driverLicenseNumber: {
        equals: driverLicenseNumber,
        mode: "insensitive",
      },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true },
  });

  if (existing) {
    throw new ConflictError("Ce numéro de permis est déjà enregistré.");
  }
}

export async function createDriver(
  actor: Actor,
  input: DriverInput,
): Promise<{ id: string }> {
  assertPermission(actor.role, PERMISSIONS.DRIVERS_CREATE);
  await assertLicenceAvailable(input.driverLicenseNumber);

  try {
    return await prisma.$transaction(async (tx) => {
      const driver = await tx.driver.create({
        data: {
          firstName: input.firstName,
          lastName: input.lastName,
          driverLicenseNumber: input.driverLicenseNumber,
          phone: input.phone,
          address: input.address,
          dateOfBirth: input.dateOfBirth
            ? new Date(`${input.dateOfBirth}T00:00:00.000Z`)
            : null,
        },
        select: { id: true, firstName: true, lastName: true },
      });

      await recordActivityInTransaction(tx, {
        userId: actor.id,
        action: "DRIVER_CREATED",
        entityType: "Driver",
        entityId: driver.id,
        description: `Création du conducteur ${driver.firstName} ${driver.lastName}.`,
      });

      return { id: driver.id };
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      throw new ConflictError("Ce numéro de permis est déjà enregistré.");
    }
    throw error;
  }
}

export async function updateDriver(
  actor: Actor,
  driverId: string,
  input: DriverInput,
): Promise<void> {
  assertPermission(actor.role, PERMISSIONS.DRIVERS_UPDATE);

  const existing = await prisma.driver.findUnique({
    where: { id: driverId },
    select: { id: true, userId: true },
  });

  if (!existing) throw new NotFoundError("Conducteur introuvable.");
  await assertLicenceAvailable(input.driverLicenseNumber, driverId);

  try {
    await prisma.$transaction(async (tx) => {
      await tx.driver.update({
        where: { id: driverId },
        data: {
          firstName: input.firstName,
          lastName: input.lastName,
          driverLicenseNumber: input.driverLicenseNumber,
          phone: input.phone,
          address: input.address,
          dateOfBirth: input.dateOfBirth
            ? new Date(`${input.dateOfBirth}T00:00:00.000Z`)
            : null,
        },
      });

      if (existing.userId) {
        await tx.user.update({
          where: { id: existing.userId },
          data: {
            firstName: input.firstName,
            lastName: input.lastName,
            name: `${input.firstName} ${input.lastName}`,
          },
        });
      }

      await recordActivityInTransaction(tx, {
        userId: actor.id,
        action: "DRIVER_UPDATED",
        entityType: "Driver",
        entityId: driverId,
        description: `Modification du conducteur ${input.firstName} ${input.lastName} (permis ${input.driverLicenseNumber}).`,
      });
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      throw new ConflictError("Ce numéro de permis est déjà enregistré.");
    }
    throw error;
  }
}

export async function linkDriverAccount(
  actor: Actor,
  driverId: string,
  email: string,
): Promise<void> {
  assertPermission(actor.role, PERMISSIONS.DRIVERS_UPDATE);

  await prisma.$transaction(async (tx) => {
    const driver = await tx.driver.findUnique({
      where: { id: driverId },
      select: { id: true, userId: true, firstName: true, lastName: true },
    });

    if (!driver) throw new NotFoundError("Conducteur introuvable.");
    if (driver.userId) {
      throw new BusinessRuleError(
        "Ce conducteur est déjà lié à un compte portail.",
      );
    }

    const user = await tx.user.findUnique({
      where: { email },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        isActive: true,
        driver: { select: { id: true } },
      },
    });

    if (!user) {
      throw new BusinessRuleError(
        "Aucun compte utilisateur ne correspond à cette adresse e-mail.",
      );
    }
    if (user.role !== "DRIVER") {
      throw new BusinessRuleError(
        "Seul un compte de rôle Conducteur peut être lié à un dossier conducteur.",
      );
    }
    if (!user.isActive) {
      throw new BusinessRuleError(
        "Ce compte portail est désactivé. Réactivez-le avant de le lier.",
      );
    }
    if (user.driver) {
      throw new ConflictError(
        "Ce compte portail est déjà lié à un autre dossier conducteur.",
      );
    }

    await tx.driver.update({
      where: { id: driverId },
      data: {
        userId: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
      },
    });

    await recordActivityInTransaction(tx, {
      userId: actor.id,
      action: "DRIVER_ACCOUNT_LINKED",
      entityType: "Driver",
      entityId: driverId,
      description: `Liaison du conducteur ${user.firstName} ${user.lastName} au compte ${user.email}.`,
    });
  });
}
