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
import type { Actor, VehicleType, ViolationStatus } from "@/types/domain";
import { resolveDriverName } from "@/features/drivers/driver.service";
import type {
  VehicleInput,
  VehicleListQuery,
} from "@/features/vehicles/vehicle.validation";

export type VehicleDriverSummary = {
  id: string;
  name: string;
  driverLicenseNumber: string;
  accountEmail: string | null;
};

export type VehicleListItem = {
  id: string;
  registrationNumber: string;
  make: string;
  model: string;
  color: string;
  vehicleType: VehicleType;
  driver: VehicleDriverSummary;
  violationCount: number;
  createdAt: Date;
  updatedAt: Date;
};

export type VehicleListResult = {
  items: VehicleListItem[];
  total: number;
  page: number;
  totalPages: number;
};

export type VehicleViolationItem = {
  id: string;
  referenceNumber: string;
  categoryName: string;
  violationDate: Date;
  location: string;
  status: ViolationStatus;
  amount: string;
};

export type VehicleDetails = VehicleListItem & {
  violations: VehicleViolationItem[];
};

function vehicleWhere(query: VehicleListQuery): Prisma.VehicleWhereInput {
  const search = query.q
    ? {
        OR: [
          {
            registrationNumber: {
              contains: query.q,
              mode: "insensitive" as const,
            },
          },
          { make: { contains: query.q, mode: "insensitive" as const } },
          { model: { contains: query.q, mode: "insensitive" as const } },
        ],
      }
    : {};

  return {
    AND: [
      search,
      query.type === "all" ? {} : { vehicleType: query.type },
      query.conducteur && query.conducteur !== "all"
        ? { driverId: query.conducteur }
        : {},
    ],
  };
}

const vehicleSelect = {
  id: true,
  registrationNumber: true,
  make: true,
  model: true,
  color: true,
  vehicleType: true,
  createdAt: true,
  updatedAt: true,
  driver: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      driverLicenseNumber: true,
      user: { select: { firstName: true, lastName: true, email: true } },
    },
  },
  _count: { select: { violations: true } },
} satisfies Prisma.VehicleSelect;

export async function listVehicles(
  actor: Actor,
  query: VehicleListQuery,
): Promise<VehicleListResult> {
  assertPermission(actor.role, PERMISSIONS.VEHICLES_READ);

  const where = vehicleWhere(query);
  const total = await prisma.vehicle.count({ where });
  const pagination = getPaginationMeta(total, query.page);
  const rows = await prisma.vehicle.findMany({
    where,
    orderBy: { registrationNumber: "asc" },
    skip: pagination.skip,
    take: DEFAULT_PAGE_SIZE,
    select: vehicleSelect,
  });

  return {
    items: rows.map((vehicle) => ({
      id: vehicle.id,
      registrationNumber: vehicle.registrationNumber,
      make: vehicle.make,
      model: vehicle.model,
      color: vehicle.color,
      vehicleType: vehicle.vehicleType as VehicleType,
      driver: {
        id: vehicle.driver.id,
        name: resolveDriverName(vehicle.driver),
        driverLicenseNumber: vehicle.driver.driverLicenseNumber,
        accountEmail: vehicle.driver.user?.email ?? null,
      },
      violationCount: vehicle._count.violations,
      createdAt: vehicle.createdAt,
      updatedAt: vehicle.updatedAt,
    })),
    total,
    page: pagination.page,
    totalPages: pagination.totalPages,
  };
}

export async function getVehicleDetails(
  actor: Actor,
  vehicleId: string,
): Promise<VehicleDetails | null> {
  assertPermission(actor.role, PERMISSIONS.VEHICLES_READ);

  const vehicle = await prisma.vehicle.findUnique({
    where: { id: vehicleId },
    select: {
      ...vehicleSelect,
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
        },
      },
    },
  });

  if (!vehicle) return null;

  return {
    id: vehicle.id,
    registrationNumber: vehicle.registrationNumber,
    make: vehicle.make,
    model: vehicle.model,
    color: vehicle.color,
    vehicleType: vehicle.vehicleType as VehicleType,
    driver: {
      id: vehicle.driver.id,
      name: resolveDriverName(vehicle.driver),
      driverLicenseNumber: vehicle.driver.driverLicenseNumber,
      accountEmail: vehicle.driver.user?.email ?? null,
    },
    violationCount: vehicle._count.violations,
    createdAt: vehicle.createdAt,
    updatedAt: vehicle.updatedAt,
    violations: vehicle.violations.map((violation) => ({
      id: violation.id,
      referenceNumber: violation.referenceNumber,
      categoryName: violation.category.name,
      violationDate: violation.violationDate,
      location: violation.location,
      status: violation.status as ViolationStatus,
      amount: violation.fineAmountSnapshot.toFixed(2),
    })),
  };
}

export type VehicleSelectionOption = {
  id: string;
  registrationNumber: string;
  make: string;
  model: string;
  color: string;
  vehicleType: VehicleType;
  driver: {
    id: string;
    name: string;
    driverLicenseNumber: string;
    phone: string;
  };
};

export async function listVehicleSelectionOptions(
  actor: Actor,
): Promise<VehicleSelectionOption[]> {
  assertPermission(actor.role, PERMISSIONS.VEHICLES_READ);

  const vehicles = await prisma.vehicle.findMany({
    orderBy: { registrationNumber: "asc" },
    select: {
      id: true,
      registrationNumber: true,
      make: true,
      model: true,
      color: true,
      vehicleType: true,
      driver: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          driverLicenseNumber: true,
          phone: true,
          user: { select: { firstName: true, lastName: true } },
        },
      },
    },
  });

  return vehicles.map((vehicle) => ({
    id: vehicle.id,
    registrationNumber: vehicle.registrationNumber,
    make: vehicle.make,
    model: vehicle.model,
    color: vehicle.color,
    vehicleType: vehicle.vehicleType as VehicleType,
    driver: {
      id: vehicle.driver.id,
      name: resolveDriverName(vehicle.driver),
      driverLicenseNumber: vehicle.driver.driverLicenseNumber,
      phone: vehicle.driver.phone,
    },
  }));
}

async function assertRegistrationAvailable(
  registrationNumber: string,
  excludeId?: string,
): Promise<void> {
  const existing = await prisma.vehicle.findFirst({
    where: {
      registrationNumber: {
        equals: registrationNumber,
        mode: "insensitive",
      },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true },
  });

  if (existing) {
    throw new ConflictError(
      "Cette immatriculation est déjà enregistrée sur un autre véhicule.",
    );
  }
}

async function assertDriverExists(driverId: string): Promise<void> {
  const driver = await prisma.driver.findUnique({
    where: { id: driverId },
    select: { id: true },
  });

  if (!driver) {
    throw new BusinessRuleError(
      "Le conducteur sélectionné est introuvable.",
    );
  }
}

export async function createVehicle(
  actor: Actor,
  input: VehicleInput,
): Promise<{ id: string }> {
  assertPermission(actor.role, PERMISSIONS.VEHICLES_CREATE);
  await Promise.all([
    assertRegistrationAvailable(input.registrationNumber),
    assertDriverExists(input.driverId),
  ]);

  try {
    return await prisma.$transaction(async (tx) => {
      const vehicle = await tx.vehicle.create({
        data: {
          registrationNumber: input.registrationNumber,
          make: input.make,
          model: input.model,
          color: input.color,
          vehicleType: input.vehicleType,
          driverId: input.driverId,
        },
        select: {
          id: true,
          registrationNumber: true,
          driverId: true,
        },
      });

      await recordActivityInTransaction(tx, {
        userId: actor.id,
        action: "VEHICLE_CREATED",
        entityType: "Vehicle",
        entityId: vehicle.id,
        description: `Création du véhicule ${vehicle.registrationNumber}.`,
      });

      return { id: vehicle.id };
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      throw new ConflictError(
        "Cette immatriculation est déjà enregistrée sur un autre véhicule.",
      );
    }
    throw error;
  }
}

export async function updateVehicle(
  actor: Actor,
  vehicleId: string,
  input: VehicleInput,
): Promise<void> {
  assertPermission(actor.role, PERMISSIONS.VEHICLES_UPDATE);

  const existing = await prisma.vehicle.findUnique({
    where: { id: vehicleId },
    select: { id: true },
  });

  if (!existing) throw new NotFoundError("Véhicule introuvable.");

  await Promise.all([
    assertRegistrationAvailable(input.registrationNumber, vehicleId),
    assertDriverExists(input.driverId),
  ]);

  try {
    await prisma.$transaction(async (tx) => {
      const vehicle = await tx.vehicle.update({
        where: { id: vehicleId },
        data: {
          registrationNumber: input.registrationNumber,
          make: input.make,
          model: input.model,
          color: input.color,
          vehicleType: input.vehicleType,
          driverId: input.driverId,
        },
        select: { registrationNumber: true },
      });

      await recordActivityInTransaction(tx, {
        userId: actor.id,
        action: "VEHICLE_UPDATED",
        entityType: "Vehicle",
        entityId: vehicleId,
        description: `Modification du véhicule ${vehicle.registrationNumber}.`,
      });
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      throw new ConflictError(
        "Cette immatriculation est déjà enregistrée sur un autre véhicule.",
      );
    }
    throw error;
  }
}
