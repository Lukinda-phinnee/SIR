import "server-only";



import type { Prisma } from "@/generated/prisma/client";

import { prisma } from "@/lib/db/prisma";

import { recordActivityInTransaction } from "@/lib/audit";

import { ConflictError, NotFoundError } from "@/lib/errors";

import { assertPermission, PERMISSIONS } from "@/lib/permissions";

import {

  DEFAULT_PAGE_SIZE,

  getPaginationMeta,

} from "@/lib/pagination";

import type { Actor, VehicleType, ViolationStatus } from "@/types/domain";

import type {

  VehicleInput,

  VehicleListQuery,

} from "@/features/vehicles/vehicle.validation";



export type VehicleListItem = {

  id: string;

  registrationNumber: string;

  make: string;

  model: string;

  color: string;

  vehicleType: VehicleType;

  ownerName: string | null;

  ownerPhone: string | null;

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

  ownerIdNumber: string | null;
  plateType: string | null;

  registrationPlace: string | null;

  chassisNumber: string | null;

  manufacturingYear: number | null;

  certificateReference: string | null;

  registrationDate: Date | null;

  documentNotes: string | null;

  habitualDriverId: string | null;

  habitualDriver: { firstName: string | null; lastName: string | null; driverLicenseNumber: string | null } | null;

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

      { ownerName: { contains: query.q, mode: "insensitive" as const } },

      { ownerPhone: { contains: query.q, mode: "insensitive" as const } },

        ],

      }

    : {};



  return {

    AND: [

      search,

      query.type === "all" ? {} : { vehicleType: query.type },

      query.proprietaire

        ? { ownerName: { contains: query.proprietaire, mode: "insensitive" as const } }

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

  ownerName: true,

  ownerPhone: true,

  createdAt: true,

  updatedAt: true,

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

      ownerName: vehicle.ownerName,

      ownerPhone: vehicle.ownerPhone,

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

      ownerIdNumber: true,
      plateType: true, registrationPlace: true, chassisNumber: true, manufacturingYear: true,

      certificateReference: true, registrationDate: true, documentNotes: true, habitualDriverId: true,

      habitualDriver: { select: { firstName: true, lastName: true, driverLicenseNumber: true } },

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

    ownerName: vehicle.ownerName,

    ownerPhone: vehicle.ownerPhone,

    violationCount: vehicle._count.violations,

    createdAt: vehicle.createdAt,

    updatedAt: vehicle.updatedAt,

    ownerIdNumber: vehicle.ownerIdNumber,
    plateType: vehicle.plateType, registrationPlace: vehicle.registrationPlace,

    chassisNumber: vehicle.chassisNumber, manufacturingYear: vehicle.manufacturingYear,

    certificateReference: vehicle.certificateReference, registrationDate: vehicle.registrationDate,

    documentNotes: vehicle.documentNotes, habitualDriverId: vehicle.habitualDriverId,

    habitualDriver: vehicle.habitualDriver,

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

  ownerName: string | null;

  ownerPhone: string | null;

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

      ownerName: true,

      ownerPhone: true,

    },

  });



  return vehicles.map((vehicle) => ({

    id: vehicle.id,

    registrationNumber: vehicle.registrationNumber,

    make: vehicle.make,

    model: vehicle.model,

    color: vehicle.color,

    vehicleType: vehicle.vehicleType as VehicleType,

    ownerName: vehicle.ownerName,

    ownerPhone: vehicle.ownerPhone,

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



export async function createVehicle(

  actor: Actor,

  input: VehicleInput,

): Promise<{ id: string }> {

  assertPermission(actor.role, PERMISSIONS.VEHICLES_CREATE);

  await assertRegistrationAvailable(input.registrationNumber);



  try {

    return await prisma.$transaction(async (tx) => {

      const vehicle = await tx.vehicle.create({

        data: {

          registrationNumber: input.registrationNumber,

          make: input.make,

          model: input.model,

          color: input.color,

          vehicleType: input.vehicleType,

          ownerName: input.ownerName,

          ownerPhone: input.ownerPhone || null,
          ownerIdNumber: input.ownerIdNumber || null,

          plateType: input.plateType ?? null, registrationPlace: input.registrationPlace || null,

          chassisNumber: input.chassisNumber || null, manufacturingYear: input.manufacturingYear ? Number(input.manufacturingYear) : null,

          certificateReference: input.certificateReference || null,

          registrationDate: input.registrationDate ? new Date(input.registrationDate) : null,

          documentNotes: input.documentNotes || null, habitualDriverId: input.habitualDriverId || null,

        },

        select: {

          id: true,

          registrationNumber: true,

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



  await assertRegistrationAvailable(input.registrationNumber, vehicleId);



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

          ownerName: input.ownerName,

          ownerPhone: input.ownerPhone || null,
          ownerIdNumber: input.ownerIdNumber || null,

          plateType: input.plateType ?? null, registrationPlace: input.registrationPlace || null,

          chassisNumber: input.chassisNumber || null, manufacturingYear: input.manufacturingYear ? Number(input.manufacturingYear) : null,

          certificateReference: input.certificateReference || null,

          registrationDate: input.registrationDate ? new Date(input.registrationDate) : null,

          documentNotes: input.documentNotes || null, habitualDriverId: input.habitualDriverId || null,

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

