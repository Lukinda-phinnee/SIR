import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { recordActivityInTransaction } from "@/lib/audit";
import {
  BusinessRuleError,
  ConflictError,
  NotFoundError,
} from "@/lib/errors";
import { assertPermission, hasPermission, PERMISSIONS } from "@/lib/permissions";
import {
  DEFAULT_PAGE_SIZE,
  getPaginationMeta,
} from "@/lib/pagination";
import {
  combineLocalDateAndTime,
  getLocalDateRange,
} from "@/lib/date-time";
import type {
  Actor,
  PaymentMethod,
  PaymentStatus,
  ViolationStatus,
} from "@/types/domain";
import type {
  ViolationCreateInput,
  ViolationEditInput,
  ViolationListQuery,
} from "@/features/violations/violation.validation";
import { generateViolationReference } from "@/features/violations/violation-reference";
import { calculatePaymentBalance } from "@/features/payments/payment-balance";
import { listSelectableCategories } from "@/features/violation-categories/category.service";
import type { DriverOption } from "@/features/drivers/driver.service";
import type { VehicleSelectionOption } from "@/features/vehicles/vehicle.service";
import { normalizePlate } from "@/features/vehicles/vehicle-utils";

export const ALLOWED_VIOLATION_TRANSITIONS: Record<
  ViolationStatus,
  readonly ViolationStatus[]
> = {
  PENDING: ["CANCELLED", "DISPUTED"],
  DISPUTED: ["PENDING", "CANCELLED"],
  PAID: [],
  CANCELLED: [],
};

export function canEditViolation(
  actor: Actor,
  violation: { officerId: string; status: ViolationStatus },
): boolean {
  if (!hasPermission(actor.role, PERMISSIONS.INFRACTIONS_UPDATE)) return false;
  if (!["PENDING", "DISPUTED"].includes(violation.status)) return false;
  if (actor.role === "ADMIN") return true;
  return actor.role === "OFFICER" && violation.officerId === actor.id;
}

export function isAllowedViolationTransition(
  from: ViolationStatus,
  to: ViolationStatus,
): boolean {
  return ALLOWED_VIOLATION_TRANSITIONS[from].includes(to);
}

export type ViolationListFilterOptions = {
  categories: { id: string; name: string }[];
  officers: { id: string; name: string }[];
};

export type ViolationListItem = {
  id: string;
  referenceNumber: string;
  driverName: string;
  driverLicenseNumber: string | null;
  vehicleRegistration: string;
  categoryName: string;
  violationDate: Date;
  location: string;
  fineAmount: string;
  status: ViolationStatus;
  officerName: string;
  paymentStatus: PaymentStatus | null;
  paymentReference: string | null;
  createdAt: Date;
};

export type ViolationListResult = {
  items: ViolationListItem[];
  total: number;
  page: number;
  totalPages: number;
};

export type ViolationHistoryItem = {
  id: string;
  action: string;
  description: string;
  createdAt: Date;
  actorName: string | null;
};

export type ViolationDetails = {
  id: string;
  referenceNumber: string;
  category: {
    id: string;
    name: string;
    description: string | null;
    currentFineAmount: string;
  };
  driver: {
    id: string;
    name: string;
    driverLicenseNumber: string | null;
    phone: string;
    address: string | null;
    accountEmail: string | null;
  };
  vehicle: {
    id: string;
    registrationNumber: string;
    make: string;
    model: string;
    color: string;
    vehicleType: string;
  };
  officer: {
    id: string;
    name: string;
    email: string;
  };
  violationDate: Date;
  location: string;
  description: string | null;
  evidencePhotoData: string[];
  fineAmountSnapshot: string;
  status: ViolationStatus;
  cancellationReason: string | null;
  disputeReason: string | null;
  createdAt: Date;
  updatedAt: Date;
  payment: {
    id: string;
    reference: string;
    amount: string;
    method: PaymentMethod;
    status: PaymentStatus;
    paymentDate: Date;
  } | null;
  payments: {
    id: string;
    reference: string;
    amount: string;
    method: PaymentMethod;
    status: PaymentStatus;
    paymentDate: Date;
  }[];
  balance: {
    fineAmount: string;
    paidAmount: string;
    refundedAmount: string;
    outstandingAmount: string;
  };
  history: ViolationHistoryItem[];
};

export type ViolationFormOptions = {
  drivers: DriverOption[];
  vehicles: VehicleSelectionOption[];
  vehicleCount: number;
  categories: {
    id: string;
    name: string;
    description: string | null;
    fineAmount: string;
  }[];
};

function driverDisplayName(driver: {
  firstName: string | null;
  lastName: string | null;
    driverLicenseNumber: string | null;
  user: { firstName: string; lastName: string } | null;
}): string {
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

function buildViolationWhere(query: ViolationListQuery): Prisma.ViolationWhereInput {
  const search: Prisma.ViolationWhereInput | null = query.q
    ? {
        OR: [
          {
            referenceNumber: {
              contains: query.q,
              mode: "insensitive",
            },
          },
          {
            driver: {
              OR: [
                {
                  firstName: {
                    contains: query.q,
                    mode: "insensitive",
                  },
                },
                {
                  lastName: {
                    contains: query.q,
                    mode: "insensitive",
                  },
                },
                {
                  driverLicenseNumber: {
                    contains: query.q,
                    mode: "insensitive",
                  },
                },
                {
                  user: {
                    is: {
                      OR: [
                        {
                          firstName: {
                            contains: query.q,
                            mode: "insensitive",
                          },
                        },
                        {
                          lastName: {
                            contains: query.q,
                            mode: "insensitive",
                          },
                        },
                      ],
                    },
                  },
                },
              ],
            },
          },
          {
            vehicle: {
              registrationNumber: {
                contains: query.q,
                mode: "insensitive",
              },
            },
          },
        ],
      }
    : null;

  const fromRange = query.du ? getLocalDateRange(query.du) : null;
  const toRange = query.au ? getLocalDateRange(query.au) : null;
  const dateFilter: Prisma.ViolationWhereInput =
    fromRange || toRange
      ? {
          violationDate: {
            ...(fromRange ? { gte: fromRange.start } : {}),
            ...(toRange ? { lt: toRange.endExclusive } : {}),
          },
        }
      : {};

  return {
    AND: [
      ...(search ? [search] : []),
      ...(query.categorie !== "all"
        ? [{ categoryId: query.categorie }]
        : []),
      ...(query.statut !== "all" ? [{ status: query.statut }] : []),
      ...(query.agent !== "all" ? [{ officerId: query.agent }] : []),
      dateFilter,
    ],
  };
}

export async function getViolationListFilterOptions(
  actor: Actor,
): Promise<ViolationListFilterOptions> {
  assertPermission(actor.role, PERMISSIONS.INFRACTIONS_READ);

  const [categories, officers] = await Promise.all([
    prisma.violationCategory.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.user.findMany({
      where:
        actor.role === "OFFICER"
          ? { id: actor.id }
          : { role: { in: ["ADMIN", "OFFICER"] } },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      select: { id: true, firstName: true, lastName: true },
    }),
  ]);

  return {
    categories,
    officers: officers.map((officer) => ({
      id: officer.id,
      name: `${officer.firstName} ${officer.lastName}`.trim(),
    })),
  };
}

export async function listViolations(
  actor: Actor,
  query: ViolationListQuery,
): Promise<ViolationListResult> {
  assertPermission(actor.role, PERMISSIONS.INFRACTIONS_READ);

  if (query.du && query.au) {
    const from = getLocalDateRange(query.du)?.start;
    const to = getLocalDateRange(query.au)?.endExclusive;
    if (from && to && from >= to) {
      throw new BusinessRuleError(
        "La date de début doit précéder la date de fin.",
      );
    }
  }

  const where: Prisma.ViolationWhereInput = {
    AND: [
      buildViolationWhere(query),
      ...(actor.role === "OFFICER" ? [{ officerId: actor.id }] : []),
    ],
  };
  const total = await prisma.violation.count({ where });
  const pagination = getPaginationMeta(total, query.page);
  const rows = await prisma.violation.findMany({
    where,
    orderBy: [{ violationDate: "desc" }, { createdAt: "desc" }],
    skip: pagination.skip,
    take: DEFAULT_PAGE_SIZE,
    select: {
      id: true,
      referenceNumber: true,
      violationDate: true,
      location: true,
      fineAmountSnapshot: true,
      status: true,
      createdAt: true,
      category: { select: { name: true } },
      vehicle: { select: { registrationNumber: true } },
      driver: {
        select: {
          firstName: true,
          lastName: true,
          driverLicenseNumber: true,
          user: { select: { firstName: true, lastName: true } },
        },
      },
      officer: { select: { firstName: true, lastName: true } },
      payments: {
        orderBy: { paymentDate: "desc" },
        take: 1,
        select: { status: true, paymentReference: true },
      },
    },
  });

  return {
    items: rows.map((violation) => ({
      id: violation.id,
      referenceNumber: violation.referenceNumber,
      driverName: driverDisplayName(violation.driver),
      driverLicenseNumber: violation.driver.driverLicenseNumber,
      vehicleRegistration: violation.vehicle.registrationNumber,
      categoryName: violation.category.name,
      violationDate: violation.violationDate,
      location: violation.location,
      fineAmount: violation.fineAmountSnapshot.toFixed(2),
      status: violation.status as ViolationStatus,
      officerName: `${violation.officer.firstName} ${violation.officer.lastName}`.trim(),
      paymentStatus: hasPermission(actor.role, PERMISSIONS.PAYMENTS_READ)
        ? (violation.payments[0]?.status as PaymentStatus | undefined) ?? null
        : null,
      paymentReference: hasPermission(actor.role, PERMISSIONS.PAYMENTS_READ)
        ? violation.payments[0]?.paymentReference ?? null
        : null,
      createdAt: violation.createdAt,
    })),
    total,
    page: pagination.page,
    totalPages: pagination.totalPages,
  };
}

export async function getViolationDetails(
  actor: Actor,
  violationId: string,
): Promise<ViolationDetails | null> {
  assertPermission(actor.role, PERMISSIONS.INFRACTIONS_READ);

  const violation = await prisma.violation.findUnique({
    where: { id: violationId },
    select: {
      id: true,
      officerId: true,
      referenceNumber: true,
      violationDate: true,
      location: true,
      description: true,
      evidencePhotoData: true,
      fineAmountSnapshot: true,
      status: true,
      cancellationReason: true,
      disputeReason: true,
      createdAt: true,
      updatedAt: true,
      category: {
        select: { id: true, name: true, description: true, fineAmount: true },
      },
      driver: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          driverLicenseNumber: true,
          phone: true,
          address: true,
          user: { select: { firstName: true, lastName: true, email: true } },
        },
      },
      vehicle: {
        select: {
          id: true,
          registrationNumber: true,
          make: true,
          model: true,
          color: true,
          vehicleType: true,
        },
      },
      officer: {
        select: { id: true, firstName: true, lastName: true, email: true },
      },
      payments: {
        orderBy: { paymentDate: "desc" },
        select: {
          id: true,
          paymentReference: true,
          amount: true,
          paymentMethod: true,
          status: true,
          paymentDate: true,
        },
      },
    },
  });

  if (!violation) return null;
  if (actor.role === "OFFICER" && violation.officerId !== actor.id) return null;

  const activity = await prisma.activityLog.findMany({
    where: { entityType: "Violation", entityId: violationId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      action: true,
      description: true,
      createdAt: true,
      user: { select: { firstName: true, lastName: true } },
    },
  });

  const payments = hasPermission(actor.role, PERMISSIONS.PAYMENTS_READ)
    ? violation.payments.map((payment) => ({
    id: payment.id,
    reference: payment.paymentReference,
    amount: payment.amount.toFixed(2),
    method: payment.paymentMethod as PaymentMethod,
    status: payment.status as PaymentStatus,
    paymentDate: payment.paymentDate,
      }))
    : [];
  const balance = calculatePaymentBalance(
    violation.fineAmountSnapshot,
    violation.payments,
  );

  return {
    id: violation.id,
    referenceNumber: violation.referenceNumber,
    category: {
      id: violation.category.id,
      name: violation.category.name,
      description: violation.category.description,
      currentFineAmount: violation.category.fineAmount.toFixed(2),
    },
    driver: {
      id: violation.driver.id,
      name: driverDisplayName(violation.driver),
      driverLicenseNumber: violation.driver.driverLicenseNumber,
      phone: violation.driver.phone,
      address: violation.driver.address,
      accountEmail: violation.driver.user?.email ?? null,
    },
    vehicle: {
      id: violation.vehicle.id,
      registrationNumber: violation.vehicle.registrationNumber,
      make: violation.vehicle.make,
      model: violation.vehicle.model,
      color: violation.vehicle.color,
      vehicleType: violation.vehicle.vehicleType,
    },
    officer: {
      id: violation.officer.id,
      name: `${violation.officer.firstName} ${violation.officer.lastName}`.trim(),
      email: violation.officer.email,
    },
    violationDate: violation.violationDate,
    location: violation.location,
    description: violation.description,
    evidencePhotoData: violation.evidencePhotoData,
    fineAmountSnapshot: violation.fineAmountSnapshot.toFixed(2),
    status: violation.status as ViolationStatus,
    cancellationReason: violation.cancellationReason,
    disputeReason: violation.disputeReason,
    createdAt: violation.createdAt,
    updatedAt: violation.updatedAt,
    payment: payments[0] ?? null,
    payments,
    balance: {
      fineAmount: balance.fineAmount.toFixed(2),
      paidAmount: balance.paidAmount.toFixed(2),
      refundedAmount: balance.refundedAmount.toFixed(2),
      outstandingAmount: balance.outstandingAmount.toFixed(2),
    },
    history: activity.map((entry) => ({
      id: entry.id,
      action: entry.action,
      description: entry.description,
      createdAt: entry.createdAt,
      actorName: entry.user
        ? `${entry.user.firstName} ${entry.user.lastName}`.trim()
        : null,
    })),
  };
}

export async function searchDriversForViolation(query: string): Promise<DriverOption[]> {
  const term = query.trim();
  if (term.length < 2) return [];

  const drivers = await prisma.driver.findMany({
    where: {
      OR: [
        { firstName: { contains: term, mode: "insensitive" } },
        { lastName: { contains: term, mode: "insensitive" } },
        { driverLicenseNumber: { contains: term, mode: "insensitive" } },
        { phone: { contains: term, mode: "insensitive" } },
        { nationalIdNumber: { contains: term, mode: "insensitive" } },
        { user: { is: { OR: [
          { firstName: { contains: term, mode: "insensitive" } },
          { lastName: { contains: term, mode: "insensitive" } },
        ] } } },
      ],
    },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    take: 8,
    select: {
      id: true, firstName: true, lastName: true, driverLicenseNumber: true, phone: true,
      user: { select: { firstName: true, lastName: true } },
    },
  });

  return drivers.map((driver) => ({
    id: driver.id,
    label: driver.user
      ? `${driver.user.firstName} ${driver.user.lastName}`.trim()
      : `${driver.firstName ?? ""} ${driver.lastName ?? ""}`.trim() || `Conducteur ${driver.driverLicenseNumber ?? "non référencé"}`,
    driverLicenseNumber: driver.driverLicenseNumber,
    phone: driver.phone,
  }));
}

export async function getViolationFormOptions(
  actor: Actor,
  initialDriverId?: string,
  initialVehicleId?: string,
): Promise<ViolationFormOptions> {
  assertPermission(actor.role, PERMISSIONS.INFRACTIONS_CREATE);

  const [drivers, vehicles, vehicleCount, categories] = await Promise.all([
    initialDriverId
      ? prisma.driver.findUnique({
          where: { id: initialDriverId },
          select: { id: true, firstName: true, lastName: true, driverLicenseNumber: true, phone: true, user: { select: { firstName: true, lastName: true } } },
        }).then((driver) => driver ? [{
          id: driver.id,
          label: driver.user ? `${driver.user.firstName} ${driver.user.lastName}`.trim() : `${driver.firstName ?? ""} ${driver.lastName ?? ""}`.trim() || `Conducteur ${driver.driverLicenseNumber ?? "non référencé"}`,
          driverLicenseNumber: driver.driverLicenseNumber,
          phone: driver.phone,
        }] : [])
      : Promise.resolve([]),
    initialVehicleId
      ? prisma.vehicle.findUnique({
          where: { id: initialVehicleId },
          select: { id: true, registrationNumber: true, make: true, model: true, color: true, vehicleType: true, ownerName: true, ownerPhone: true },
        }).then((vehicle) => vehicle ? [{ ...vehicle, vehicleType: vehicle.vehicleType as VehicleSelectionOption["vehicleType"] }] : [])
      : Promise.resolve([]),
    prisma.vehicle.count(),
    listSelectableCategories(actor),
  ]);

  return { drivers, vehicles, vehicleCount, categories };
}

export async function searchVehiclesForViolation(query: string): Promise<VehicleSelectionOption[]> {
  const term = query.trim();
  if (term.length < 2) return [];
  const plateTerm = normalizePlate(term);

  const vehicles = await prisma.vehicle.findMany({
    where: { OR: [
      { registrationNumber: { contains: plateTerm, mode: "insensitive" } },
      { make: { contains: term, mode: "insensitive" } },
      { model: { contains: term, mode: "insensitive" } },
      { ownerName: { contains: term, mode: "insensitive" } },
      { ownerPhone: { contains: term, mode: "insensitive" } },
    ] },
    orderBy: { registrationNumber: "asc" },
    take: 8,
    select: { id: true, registrationNumber: true, make: true, model: true, color: true, vehicleType: true, ownerName: true, ownerPhone: true },
  });

  return vehicles.map((vehicle) => ({ ...vehicle, vehicleType: vehicle.vehicleType as VehicleSelectionOption["vehicleType"] }));
}

export async function registerViolation(
  actor: Actor,
  input: ViolationCreateInput,
): Promise<{ id: string; created: boolean }> {
  assertPermission(actor.role, PERMISSIONS.INFRACTIONS_CREATE);

  const existing = await prisma.violation.findUnique({
    where: { idempotencyKey: input.idempotencyKey },
    select: { id: true, officerId: true },
  });

  if (existing) {
    if (existing.officerId !== actor.id) {
      throw new ConflictError(
        "Cette clé d'idempotence appartient à une autre opération.",
      );
    }
    return { id: existing.id, created: false };
  }

  const [existingDriver, vehicle, category] = await Promise.all([
    input.driverId ? prisma.driver.findUnique({
      where: { id: input.driverId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        driverLicenseNumber: true,
        user: { select: { firstName: true, lastName: true } },
      },
    }) : Promise.resolve(null),
    prisma.vehicle.findUnique({
      where: { id: input.vehicleId },
      select: { id: true, registrationNumber: true },
    }),
    prisma.violationCategory.findUnique({
      where: { id: input.categoryId },
      select: { id: true, name: true, isActive: true, fineAmount: true },
    }),
  ]);

  if (!vehicle) {
    throw new BusinessRuleError("Le véhicule sélectionné n'existe pas.");
  }
  if (input.driverId && !existingDriver) {
    throw new BusinessRuleError("Le conducteur sélectionné n'existe pas.");
  }
  if (!category || !category.isActive) {
    throw new BusinessRuleError(
      "La catégorie sélectionnée est introuvable ou inactive.",
    );
  }

  const violationDate = combineLocalDateAndTime(input.date, input.time);
  if (!violationDate) {
    throw new BusinessRuleError("La date et l'heure sont invalides.");
  }
  if (violationDate > new Date(Date.now() + 5 * 60 * 1000)) {
    throw new BusinessRuleError(
      "La date de l'infraction ne peut pas être dans le futur.",
    );
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const referenceNumber = generateViolationReference();

    try {
      const result = await prisma.$transaction(async (tx) => {
        const driver = existingDriver ?? await tx.driver.create({
          data: {
            firstName: input.driverFirstName ?? null,
            lastName: input.driverLastName ?? null,
            phone: input.driverPhone ?? "",
            driverLicenseNumber: input.driverLicenseNumber || null,
          },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            driverLicenseNumber: true,
            user: { select: { firstName: true, lastName: true } },
          },
        });
        const violation = await tx.violation.create({
          data: {
            referenceNumber,
            idempotencyKey: input.idempotencyKey,
            driverId: driver.id,
            vehicleId: vehicle.id,
            categoryId: category.id,
            officerId: actor.id,
            violationDate,
            location: input.location,
            description: input.description,
            evidencePhotoData: input.evidencePhotoData ?? [],
            fineAmountSnapshot: category.fineAmount,
            status: "PENDING",
          },
          select: { id: true, referenceNumber: true },
        });

        await recordActivityInTransaction(tx, {
          userId: actor.id,
          action: "VIOLATION_CREATED",
          entityType: "Violation",
          entityId: violation.id,
          description: `Enregistrement de l'infraction ${violation.referenceNumber} pour ${driverDisplayName(driver)} (${vehicle.registrationNumber}).`,
        });

        return { id: violation.id, created: true as const };
      });

      return result;
    } catch (error) {
      if ((error as { code?: string }).code !== "P2002") throw error;

      const byKey = await prisma.violation.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
        select: { id: true, officerId: true },
      });

      if (byKey) {
        if (byKey.officerId !== actor.id) {
          throw new ConflictError(
            "Cette clé d'idempotence appartient à une autre opération.",
          );
        }
        return { id: byKey.id, created: false };
      }

      const target = (error as { meta?: { target?: unknown } }).meta?.target;
      const targetFields = Array.isArray(target)
        ? target.map(String)
        : [String(target ?? "")];

      if (!targetFields.some((field) => field.includes("referenceNumber"))) {
        throw new ConflictError(
          "L'infraction n'a pas pu être enregistrée en raison d'un conflit de données.",
        );
      }
    }
  }

  throw new ConflictError(
    "Impossible de générer une référence unique. Veuillez réessayer.",
  );
}

export async function updateViolationDetails(
  actor: Actor,
  violationId: string,
  input: ViolationEditInput,
): Promise<void> {
  assertPermission(actor.role, PERMISSIONS.INFRACTIONS_UPDATE);

  const violation = await prisma.violation.findUnique({
    where: { id: violationId },
    select: {
      id: true,
      referenceNumber: true,
      officerId: true,
      status: true,
    },
  });

  if (!violation) throw new NotFoundError("Infraction introuvable.");

  if (
    !canEditViolation(actor, {
      officerId: violation.officerId,
      status: violation.status as ViolationStatus,
    })
  ) {
    throw new BusinessRuleError(
      "Vous n'êtes pas autorisé à modifier cette infraction.",
    );
  }

  const violationDate = combineLocalDateAndTime(input.date, input.time);
  if (!violationDate) {
    throw new BusinessRuleError("La date et l'heure sont invalides.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.violation.update({
      where: { id: violationId },
      data: {
        violationDate,
        location: input.location,
        description: input.description,
      },
    });

    await recordActivityInTransaction(tx, {
      userId: actor.id,
      action: "VIOLATION_UPDATED",
      entityType: "Violation",
      entityId: violationId,
      description: `Modification de l'infraction ${violation.referenceNumber} (date, lieu ou observations).`,
    });
  });
}

async function getViolationForStatusChange(
  violationId: string,
  fromStatuses: ViolationStatus[],
): Promise<{ id: string; referenceNumber: string; status: ViolationStatus }> {
  const violation = await prisma.violation.findUnique({
    where: { id: violationId },
    select: { id: true, referenceNumber: true, status: true },
  });

  if (!violation) throw new NotFoundError("Infraction introuvable.");

  const status = violation.status as ViolationStatus;
  if (!fromStatuses.includes(status)) {
    throw new BusinessRuleError(
      "Cette opération n'est pas autorisée pour le statut actuel de l'infraction.",
    );
  }

  return { ...violation, status };
}

export async function cancelViolation(
  actor: Actor,
  violationId: string,
  reason: string,
): Promise<void> {
  assertPermission(actor.role, PERMISSIONS.INFRACTIONS_CANCEL);

  const violation = await getViolationForStatusChange(violationId, [
    "PENDING",
    "DISPUTED",
  ]);
  if (!isAllowedViolationTransition(violation.status, "CANCELLED")) {
    throw new BusinessRuleError("Transition de statut invalide.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.violation.update({
      where: { id: violationId },
      data: { status: "CANCELLED", cancellationReason: reason },
    });
    await recordActivityInTransaction(tx, {
      userId: actor.id,
      action: "VIOLATION_CANCELLED",
      entityType: "Violation",
      entityId: violationId,
      description: `Annulation de l'infraction ${violation.referenceNumber}. Motif : ${reason}`,
    });
  });
}

export async function disputeViolation(
  actor: Actor,
  violationId: string,
  reason: string,
): Promise<void> {
  assertPermission(actor.role, PERMISSIONS.INFRACTIONS_DISPUTE);

  const violation = await getViolationForStatusChange(violationId, ["PENDING"]);
  if (!isAllowedViolationTransition(violation.status, "DISPUTED")) {
    throw new BusinessRuleError("Transition de statut invalide.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.violation.update({
      where: { id: violationId },
      data: { status: "DISPUTED", disputeReason: reason },
    });
    await recordActivityInTransaction(tx, {
      userId: actor.id,
      action: "VIOLATION_DISPUTED",
      entityType: "Violation",
      entityId: violationId,
      description: `Infraction ${violation.referenceNumber} contestée. Motif : ${reason}`,
    });
  });
}

export async function resolveViolationDispute(
  actor: Actor,
  violationId: string,
  reason: string,
): Promise<void> {
  assertPermission(actor.role, PERMISSIONS.INFRACTIONS_DISPUTE);

  const violation = await getViolationForStatusChange(violationId, ["DISPUTED"]);
  if (!isAllowedViolationTransition(violation.status, "PENDING")) {
    throw new BusinessRuleError("Transition de statut invalide.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.violation.update({
      where: { id: violationId },
      data: { status: "PENDING" },
    });
    await recordActivityInTransaction(tx, {
      userId: actor.id,
      action: "VIOLATION_STATUS_CHANGED",
      entityType: "Violation",
      entityId: violationId,
      description: `Contestation de l'infraction ${violation.referenceNumber} clôturée. Note : ${reason}`,
    });
  });
}
