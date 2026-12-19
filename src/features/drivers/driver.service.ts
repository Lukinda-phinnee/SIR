import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { recordActivityInTransaction } from "@/lib/audit";
import { ConflictError, NotFoundError } from "@/lib/errors";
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
  driverLicenseNumber: string | null;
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
  nationalIdNumber: string | null;
  photoData: string | null;
  idCardPhotoData: string | null;
  vehicles: DriverVehicleItem[];
  violations: DriverViolationItem[];
};

export type DriverOption = {
  id: string;
  label: string;
  driverLicenseNumber: string | null;
  phone: string;
};

type DriverWithNames = {
  firstName: string | null;
  lastName: string | null;
  driverLicenseNumber: string | null;
  user: { firstName: string; lastName: string } | null;
};

export function resolveDriverName(driver: DriverWithNames): string {
  if (driver.user) {
    return `${driver.user.firstName} ${driver.user.lastName}`.trim();
  }
  if (driver.firstName || driver.lastName) {
    return `${driver.firstName ?? ""} ${driver.lastName ?? ""}`.trim();
  }
  return driver.driverLicenseNumber
    ? `Conducteur ${driver.driverLicenseNumber}`
    : "Conducteur non référencé";
}

function driverSearchWhere(q: string): Prisma.DriverWhereInput {
  if (!q) return {};

  return {
    OR: [
      { firstName: { contains: q, mode: "insensitive" } },
      { lastName: { contains: q, mode: "insensitive" } },
      { driverLicenseNumber: { contains: q, mode: "insensitive" } },
      { nationalIdNumber: { contains: q, mode: "insensitive" } },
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
      _count: { select: { violations: true } },
    },
  });

  const driverIds = rows.map((driver) => driver.id);
  const drivenVehicleRows = driverIds.length > 0
    ? await prisma.violation.findMany({
        where: { driverId: { in: driverIds } },
        distinct: ["driverId", "vehicleId"],
        select: { driverId: true, vehicleId: true },
      })
    : [];
  const vehiclesByDriver = new Map<string, Set<string>>();
  for (const row of drivenVehicleRows) {
    const vehicles = vehiclesByDriver.get(row.driverId) ?? new Set<string>();
    vehicles.add(row.vehicleId);
    vehiclesByDriver.set(row.driverId, vehicles);
  }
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
        vehicleCount: vehiclesByDriver.get(driver.id)?.size ?? 0,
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
      phone: true,
      user: { select: { firstName: true, lastName: true } },
    },
  });

  return drivers.map((driver) => ({
    id: driver.id,
    label: resolveDriverName(driver),
    driverLicenseNumber: driver.driverLicenseNumber,
    phone: driver.phone,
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
      nationalIdNumber: true,
      photoData: true,
      idCardPhotoData: true,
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

  const drivenVehicles = await prisma.vehicle.findMany({
    where: { violations: { some: { driverId } } },
    orderBy: { registrationNumber: "asc" },
    select: {
      id: true,
      registrationNumber: true,
      make: true,
      model: true,
      color: true,
      vehicleType: true,
    },
  });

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
    nationalIdNumber: driver.nationalIdNumber,
    photoData: driver.photoData,
    idCardPhotoData: driver.idCardPhotoData,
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
    vehicleCount: drivenVehicles.length,
    violationCount: driver.violations.length,
    pendingCount: pending.length,
    pendingAmount: pendingAmount.toFixed(2),
    createdAt: driver.createdAt,
    updatedAt: driver.updatedAt,
    vehicles: drivenVehicles,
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
          nationalIdNumber: input.nationalIdNumber,
          ...(input.photoData ? { photoData: input.photoData } : {}),
          ...(input.idCardPhotoData ? { idCardPhotoData: input.idCardPhotoData } : {}),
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
          nationalIdNumber: input.nationalIdNumber,
          ...(input.photoData ? { photoData: input.photoData } : {}),
          ...(input.idCardPhotoData ? { idCardPhotoData: input.idCardPhotoData } : {}),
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
