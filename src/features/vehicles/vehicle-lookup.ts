import "server-only";

import { prisma } from "@/lib/db/prisma";
import { assertPermission, PERMISSIONS } from "@/lib/permissions";
import type { Actor } from "@/types/domain";
import { normalizePlate } from "./vehicle-utils";

export type VehicleLookupResult = {
  id: string;
  registrationNumber: string;
  make: string;
  model: string;
  color: string;
  vehicleType: string;
  ownerName: string | null;
  ownerPhone: string | null;
  violationCount: number;
  createdAt: Date;
};

export async function lookupVehicleByPlate(
  actor: Actor,
  rawPlate: string,
): Promise<VehicleLookupResult | null> {
  assertPermission(actor.role, PERMISSIONS.VEHICLES_READ);

  const plate = normalizePlate(rawPlate);
  if (!plate) return null;

  const vehicle = await prisma.vehicle.findUnique({
    where: { registrationNumber: plate },
    select: {
      id: true,
      registrationNumber: true,
      make: true,
      model: true,
      color: true,
      vehicleType: true,
      ownerName: true,
      ownerPhone: true,
      createdAt: true,
      _count: { select: { violations: true } },
    },
  });

  if (!vehicle) return null;

  return {
    id: vehicle.id,
    registrationNumber: vehicle.registrationNumber,
    make: vehicle.make,
    model: vehicle.model,
    color: vehicle.color,
    vehicleType: vehicle.vehicleType,
    ownerName: vehicle.ownerName,
    ownerPhone: vehicle.ownerPhone,
    violationCount: vehicle._count.violations,
    createdAt: vehicle.createdAt,
  };
}

export type VehiclePartialMatchResult = VehicleLookupResult & {
  matchType: "exact" | "partial";
};

export async function searchVehiclesByPlate(
  actor: Actor,
  rawPlate: string,
  limit = 10,
): Promise<VehiclePartialMatchResult[]> {
  assertPermission(actor.role, PERMISSIONS.VEHICLES_READ);

  const plate = normalizePlate(rawPlate);
  if (!plate) return [];

  const vehicles = await prisma.vehicle.findMany({
    where: {
      registrationNumber: {
        contains: plate,
        mode: "insensitive",
      },
    },
    orderBy: { registrationNumber: "asc" },
    take: limit,
    select: {
      id: true,
      registrationNumber: true,
      make: true,
      model: true,
      color: true,
      vehicleType: true,
      ownerName: true,
      ownerPhone: true,
      createdAt: true,
      _count: { select: { violations: true } },
    },
  });

  return vehicles.map((vehicle) => ({
    id: vehicle.id,
    registrationNumber: vehicle.registrationNumber,
    make: vehicle.make,
    model: vehicle.model,
    color: vehicle.color,
    vehicleType: vehicle.vehicleType,
    ownerName: vehicle.ownerName,
    ownerPhone: vehicle.ownerPhone,
    violationCount: vehicle._count.violations,
    createdAt: vehicle.createdAt,
    matchType: vehicle.registrationNumber === plate ? "exact" : "partial",
  }));
}
