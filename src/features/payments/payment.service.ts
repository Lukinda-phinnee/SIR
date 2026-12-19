import "server-only";

import { Prisma } from "@/generated/prisma/client";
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
import { getLocalDateRange } from "@/lib/date-time";
import type {
  Actor,
  PaymentMethod,
  PaymentStatus,
  ViolationStatus,
} from "@/types/domain";
import {
  calculatePaymentBalance,
  deriveViolationStatus,
  PAYMENT_POLICY,
} from "@/features/payments/payment-balance";
import {
  generatePaymentReference,
  generateRefundReference,
} from "@/features/payments/payment-reference";
import type {
  PaymentCreateInput,
  PaymentListQuery,
  PaymentRefundInput,
} from "@/features/payments/payment.validation";

const PAYMENT_PAGE_SIZE = DEFAULT_PAGE_SIZE;

export type PaymentListItem = {
  id: string;
  reference: string;
  violationReference: string;
  driverName: string;
  driverLicenseNumber: string | null;
  vehicleRegistration: string;
  amount: string;
  method: PaymentMethod;
  status: PaymentStatus;
  paymentDate: Date;
  recordedByName: string;
};

export type PaymentListResult = {
  items: PaymentListItem[];
  total: number;
  page: number;
  totalPages: number;
};

export type PaymentHistoryItem = {
  id: string;
  reference: string;
  amount: string;
  method: PaymentMethod;
  status: PaymentStatus;
  paymentDate: Date;
  notes: string | null;
  recordedByName: string;
};

export type PaymentPreview = {
  violationId: string;
  violationReference: string;
  violationStatus: ViolationStatus;
  categoryName: string;
  violationDate: Date;
  driverName: string;
  driverLicenseNumber: string | null;
  vehicleRegistration: string;
  fineAmount: string;
  paidAmount: string;
  refundedAmount: string;
  outstandingAmount: string;
  canPay: boolean;
  blockReason: string | null;
  payments: PaymentHistoryItem[];
};

export type PaymentDetails = PaymentPreview & {
  id: string;
  reference: string;
  amount: string;
  method: PaymentMethod;
  status: PaymentStatus;
  paymentDate: Date;
  notes: string | null;
  recordedBy: { id: string; name: string; email: string };
  createdAt: Date;
  refund: {
    id: string;
    reference: string;
    amount: string;
    reason: string;
    createdAt: Date;
    authorizedByName: string;
  } | null;
  history: {
    id: string;
    action: string;
    description: string;
    createdAt: Date;
    actorName: string | null;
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
  return `Conducteur ${driver.driverLicenseNumber}`;
}

function userDisplayName(user: { firstName: string; lastName: string }): string {
  return `${user.firstName} ${user.lastName}`.trim();
}

function buildPaymentWhere(query: PaymentListQuery): Prisma.PaymentWhereInput {
  const search: Prisma.PaymentWhereInput | null = query.q
    ? {
        OR: [
          {
            paymentReference: {
              contains: query.q,
              mode: "insensitive",
            },
          },
          {
            violation: {
              referenceNumber: {
                contains: query.q,
                mode: "insensitive",
              },
            },
          },
          {
            violation: {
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
          },
          {
            violation: {
              vehicle: {
                registrationNumber: {
                  contains: query.q,
                  mode: "insensitive",
                },
              },
            },
          },
        ],
      }
    : null;

  const fromRange = query.du ? getLocalDateRange(query.du) : null;
  const toRange = query.au ? getLocalDateRange(query.au) : null;
  const dateFilter: Prisma.PaymentWhereInput =
    fromRange || toRange
      ? {
          paymentDate: {
            ...(fromRange ? { gte: fromRange.start } : {}),
            ...(toRange ? { lt: toRange.endExclusive } : {}),
          },
        }
      : {};

  return {
    AND: [
      ...(search ? [search] : []),
      ...(query.methode !== "all" ? [{ paymentMethod: query.methode }] : []),
      ...(query.statut !== "all" ? [{ status: query.statut }] : []),
      dateFilter,
    ],
  };
}

export async function listPayments(
  actor: Actor,
  query: PaymentListQuery,
): Promise<PaymentListResult> {
  assertPermission(actor.role, PERMISSIONS.PAYMENTS_READ);

  if (query.du && query.au) {
    const from = getLocalDateRange(query.du)?.start;
    const to = getLocalDateRange(query.au)?.endExclusive;
    if (from && to && from >= to) {
      throw new BusinessRuleError(
        "La date de début doit précéder la date de fin.",
      );
    }
  }

  const where = buildPaymentWhere(query);
  const total = await prisma.payment.count({ where });
  const pagination = getPaginationMeta(total, query.page);
  const rows = await prisma.payment.findMany({
    where,
    orderBy: [{ paymentDate: "desc" }, { createdAt: "desc" }],
    skip: pagination.skip,
    take: PAYMENT_PAGE_SIZE,
    select: {
      id: true,
      paymentReference: true,
      amount: true,
      paymentMethod: true,
      status: true,
      paymentDate: true,
      recordedBy: { select: { firstName: true, lastName: true } },
      violation: {
        select: {
          referenceNumber: true,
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

  return {
    items: rows.map((payment) => ({
      id: payment.id,
      reference: payment.paymentReference,
      violationReference: payment.violation.referenceNumber,
      driverName: driverDisplayName(payment.violation.driver),
      driverLicenseNumber: payment.violation.driver.driverLicenseNumber,
      vehicleRegistration:
        payment.violation.vehicle.registrationNumber,
      amount: payment.amount.toFixed(2),
      method: payment.paymentMethod as PaymentMethod,
      status: payment.status as PaymentStatus,
      paymentDate: payment.paymentDate,
      recordedByName: userDisplayName(payment.recordedBy),
    })),
    total,
    page: pagination.page,
    totalPages: pagination.totalPages,
  };
}

type PreviewSource = {
  id: string;
  referenceNumber: string;
  status: ViolationStatus;
  violationDate: Date;
  fineAmountSnapshot: Prisma.Decimal;
  category: { name: string };
  vehicle: { registrationNumber: string };
  driver: {
    firstName: string | null;
    lastName: string | null;
    driverLicenseNumber: string | null;
    user: { firstName: string; lastName: string } | null;
  };
  payments: {
    id: string;
    paymentReference: string;
    amount: Prisma.Decimal;
    paymentMethod: PaymentMethod;
    status: PaymentStatus;
    paymentDate: Date;
    notes: string | null;
    recordedBy: { firstName: string; lastName: string };
  }[];
};

function buildPreview(violation: PreviewSource): PaymentPreview {
  const balance = calculatePaymentBalance(
    violation.fineAmountSnapshot,
    violation.payments,
  );

  let blockReason: string | null = null;
  if (violation.status === "CANCELLED") {
    blockReason =
      "Cette infraction est annulée : aucun paiement ne peut être enregistré.";
  } else if (violation.status === "DISPUTED") {
    blockReason = PAYMENT_POLICY.disputed;
  } else if (balance.outstandingAmount.lessThanOrEqualTo(0)) {
    blockReason = "Cette infraction est déjà intégralement payée.";
  }

  return {
    violationId: violation.id,
    violationReference: violation.referenceNumber,
    violationStatus: violation.status,
    categoryName: violation.category.name,
    violationDate: violation.violationDate,
    driverName: driverDisplayName(violation.driver),
    driverLicenseNumber: violation.driver.driverLicenseNumber,
    vehicleRegistration: violation.vehicle.registrationNumber,
    fineAmount: balance.fineAmount.toFixed(2),
    paidAmount: balance.paidAmount.toFixed(2),
    refundedAmount: balance.refundedAmount.toFixed(2),
    outstandingAmount: balance.outstandingAmount.toFixed(2),
    canPay: blockReason === null,
    blockReason,
    payments: violation.payments
      .filter(
        (payment) =>
          payment.status === "COMPLETED" || payment.status === "REFUNDED",
      )
      .map((payment) => ({
        id: payment.id,
        reference: payment.paymentReference,
        amount: payment.amount.toFixed(2),
        method: payment.paymentMethod as PaymentMethod,
        status: payment.status as PaymentStatus,
        paymentDate: payment.paymentDate,
        notes: payment.notes,
        recordedByName: userDisplayName(payment.recordedBy),
      })),
  };
}

const previewSelect = {
  id: true,
  referenceNumber: true,
  status: true,
  violationDate: true,
  fineAmountSnapshot: true,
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
  payments: {
    orderBy: { paymentDate: "desc" },
    select: {
      id: true,
      paymentReference: true,
      amount: true,
      paymentMethod: true,
      status: true,
      paymentDate: true,
      notes: true,
      recordedBy: { select: { firstName: true, lastName: true } },
    },
  },
} as const;

export async function getPaymentRegistrationPreview(
  actor: Actor,
  violationReference: string,
): Promise<PaymentPreview> {
  assertPermission(actor.role, PERMISSIONS.PAYMENTS_CREATE);

  const violation = await prisma.violation.findUnique({
    where: { referenceNumber: violationReference.trim().toUpperCase() },
    select: previewSelect,
  });

  if (!violation) {
    throw new NotFoundError(
      "Aucune infraction ne correspond à cette référence.",
    );
  }

  return buildPreview(violation as PreviewSource);
}

export async function getPaymentDetails(
  actor: Actor,
  paymentId: string,
): Promise<PaymentDetails | null> {
  assertPermission(actor.role, PERMISSIONS.PAYMENTS_READ);

  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    select: {
      id: true,
      paymentReference: true,
      amount: true,
      paymentMethod: true,
      status: true,
      paymentDate: true,
      notes: true,
      createdAt: true,
      recordedBy: {
        select: { id: true, firstName: true, lastName: true, email: true },
      },
      refund: {
        select: {
          id: true,
          refundReference: true,
          amount: true,
          reason: true,
          createdAt: true,
          authorizedBy: {
            select: { firstName: true, lastName: true },
          },
        },
      },
      violation: {
        select: previewSelect,
      },
    },
  });

  if (!payment) return null;

  const preview = buildPreview(payment.violation as PreviewSource);

  const history = await prisma.activityLog.findMany({
    where: { entityType: "Payment", entityId: payment.id },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      action: true,
      description: true,
      createdAt: true,
      user: { select: { firstName: true, lastName: true } },
    },
  });

  return {
    ...preview,
    id: payment.id,
    reference: payment.paymentReference,
    amount: payment.amount.toFixed(2),
    method: payment.paymentMethod as PaymentMethod,
    status: payment.status as PaymentStatus,
    paymentDate: payment.paymentDate,
    notes: payment.notes,
    recordedBy: {
      id: payment.recordedBy.id,
      name: userDisplayName(payment.recordedBy),
      email: payment.recordedBy.email,
    },
    createdAt: payment.createdAt,
    refund: payment.refund
      ? {
          id: payment.refund.id,
          reference: payment.refund.refundReference,
          amount: payment.refund.amount.toFixed(2),
          reason: payment.refund.reason,
          createdAt: payment.refund.createdAt,
          authorizedByName: userDisplayName(
            payment.refund.authorizedBy,
          ),
        }
      : null,
    history: history.map((entry) => ({
      id: entry.id,
      action: entry.action,
      description: entry.description,
      createdAt: entry.createdAt,
      actorName: entry.user ? userDisplayName(entry.user) : null,
    })),
  };
}

type LockedViolationRow = { id: string };

/**
 * Les transactions de paiement attendent un verrou de ligne PostgreSQL.
 * Sur une base distante (Neon), ce délai peut dépasser la limite Prisma par
 * défaut de 5 s sous charge ; l'attente reste bornée et la transaction échoue
 * proprement au-delà.
 */
const PAYMENT_TRANSACTION_OPTIONS = {
  maxWait: 10_000,
  timeout: 20_000,
} as const;

async function lockViolationByReference(
  tx: Prisma.TransactionClient,
  reference: string,
): Promise<string | null> {
  const rows = await tx.$queryRaw<LockedViolationRow[]>`
    SELECT "id" FROM "Violation"
    WHERE UPPER("referenceNumber") = ${reference.toUpperCase()}
    FOR UPDATE
  `;
  return rows[0]?.id ?? null;
}

async function lockViolationById(
  tx: Prisma.TransactionClient,
  violationId: string,
): Promise<string | null> {
  const rows = await tx.$queryRaw<LockedViolationRow[]>`
    SELECT "id" FROM "Violation" WHERE "id" = ${violationId} FOR UPDATE
  `;
  return rows[0]?.id ?? null;
}

async function lockPayment(
  tx: Prisma.TransactionClient,
  paymentId: string,
): Promise<string | null> {
  const rows = await tx.$queryRaw<LockedViolationRow[]>`
    SELECT "id" FROM "Payment" WHERE "id" = ${paymentId} FOR UPDATE
  `;
  return rows[0]?.id ?? null;
}

function isUniqueConstraintError(error: unknown): boolean {
  return (error as { code?: string }).code === "P2002";
}

function uniqueTargets(error: unknown): string[] {
  const target = (error as { meta?: { target?: unknown } }).meta?.target;
  if (Array.isArray(target)) return target.map(String);
  return [String(target ?? "")];
}

export async function registerPayment(
  actor: Actor,
  input: PaymentCreateInput,
): Promise<{ id: string; violationId: string; created: boolean }> {
  assertPermission(actor.role, PERMISSIONS.PAYMENTS_CREATE);

  const amount = new Prisma.Decimal(input.amount);
  if (amount.lessThanOrEqualTo(0)) {
    throw new BusinessRuleError("Le montant doit être strictement positif.");
  }

  const existing = await prisma.payment.findUnique({
    where: { idempotencyKey: input.idempotencyKey },
    select: { id: true, violationId: true, recordedById: true },
  });

  if (existing) {
    if (existing.recordedById !== actor.id) {
      throw new ConflictError(
        "Cette clé d'idempotence appartient à une autre opération.",
      );
    }
    return {
      id: existing.id,
      violationId: existing.violationId,
      created: false,
    };
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const paymentReference = generatePaymentReference();

    try {
      return await prisma.$transaction(
        async (tx) => {
          // Verrou de ligne : sérialise les paiements concurrents sur la même
          // infraction et garantit un solde calculé après le dernier commit.
          const violationId = await lockViolationByReference(
            tx,
            input.violationReference,
          );

          if (!violationId) {
            throw new NotFoundError(
              "Aucune infraction ne correspond à cette référence.",
            );
          }

          const duplicate = await tx.payment.findUnique({
            where: { idempotencyKey: input.idempotencyKey },
            select: { id: true, violationId: true, recordedById: true },
          });

          if (duplicate) {
            if (duplicate.recordedById !== actor.id) {
              throw new ConflictError(
                "Cette clé d'idempotence appartient à une autre opération.",
              );
            }
            return {
              id: duplicate.id,
              violationId: duplicate.violationId,
              created: false as const,
            };
          }

          const violation = await tx.violation.findUnique({
            where: { id: violationId },
            select: {
              id: true,
              referenceNumber: true,
              status: true,
              fineAmountSnapshot: true,
              payments: {
                select: { amount: true, status: true },
              },
            },
          });

          if (!violation) {
            throw new NotFoundError("Infraction introuvable.");
          }

          if (violation.status === "CANCELLED") {
            throw new BusinessRuleError(
              "Une infraction annulée ne peut pas recevoir de paiement.",
            );
          }

          if (violation.status === "DISPUTED") {
            throw new BusinessRuleError(PAYMENT_POLICY.disputed);
          }

          const balance = calculatePaymentBalance(
            violation.fineAmountSnapshot,
            violation.payments,
          );

          if (balance.outstandingAmount.lessThanOrEqualTo(0)) {
            throw new BusinessRuleError(
              "Cette infraction est déjà intégralement payée.",
            );
          }

          if (amount.greaterThan(balance.outstandingAmount)) {
            throw new BusinessRuleError(
              `Le montant dépasse le solde restant de ${balance.outstandingAmount.toFixed(2)} EUR.`,
            );
          }

          const payment = await tx.payment.create({
            data: {
              violationId: violation.id,
              amount,
              paymentReference,
              paymentMethod: input.paymentMethod,
              status: "COMPLETED",
              paymentDate: new Date(),
              recordedById: actor.id,
              notes: input.notes,
              idempotencyKey: input.idempotencyKey,
            },
            select: { id: true, paymentReference: true },
          });

          const nextOutstanding = balance.outstandingAmount.minus(amount);
          const nextStatus = deriveViolationStatus(
            violation.status as ViolationStatus,
            nextOutstanding,
          );

          if (nextStatus !== violation.status) {
            await tx.violation.update({
              where: { id: violation.id },
              data: { status: nextStatus },
            });
          }

          await recordActivityInTransaction(tx, {
            userId: actor.id,
            action: "PAYMENT_CREATED",
            entityType: "Payment",
            entityId: payment.id,
            description: `Paiement ${payment.paymentReference} de ${amount.toFixed(2)} EUR enregistré sur l'infraction ${violation.referenceNumber}. Solde restant : ${nextOutstanding.toFixed(2)} EUR.`,
          });

          if (nextStatus !== violation.status) {
            await recordActivityInTransaction(tx, {
              userId: actor.id,
              action: "VIOLATION_STATUS_CHANGED",
              entityType: "Violation",
              entityId: violation.id,
              description: `Infraction ${violation.referenceNumber} passée automatiquement au statut ${nextStatus} après le paiement ${payment.paymentReference}.`,
            });
          }

          return {
            id: payment.id,
            violationId: violation.id,
            created: true as const,
          };
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
          timeout: PAYMENT_TRANSACTION_OPTIONS.timeout,
          maxWait: PAYMENT_TRANSACTION_OPTIONS.maxWait,
        },
      );
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error;

      const byKey = await prisma.payment.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
        select: { id: true, violationId: true, recordedById: true },
      });

      if (byKey) {
        if (byKey.recordedById !== actor.id) {
          throw new ConflictError(
            "Cette clé d'idempotence appartient à une autre opération.",
          );
        }
        return {
          id: byKey.id,
          violationId: byKey.violationId,
          created: false,
        };
      }

      if (
        uniqueTargets(error).some((field) =>
          field.toLowerCase().includes("paymentreference"),
        )
      ) {
        continue;
      }

      throw new ConflictError(
        "Le paiement n'a pas pu être enregistré en raison d'un conflit de données.",
      );
    }
  }

  throw new ConflictError(
    "Impossible de générer une référence de paiement unique. Veuillez réessayer.",
  );
}

export async function refundPayment(
  actor: Actor,
  input: PaymentRefundInput,
): Promise<{
  id: string;
  paymentId: string;
  violationId: string;
  created: boolean;
}> {
  assertPermission(actor.role, PERMISSIONS.PAYMENTS_REFUND);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const refundReference = generateRefundReference();

    try {
      return await prisma.$transaction(
        async (tx) => {
          // Même ordre de verrouillage que registerPayment : l'infraction
          // d'abord, puis le paiement. Cela sérialise paiements et
          // remboursements concurrents sur une même infraction.
          const initial = await tx.payment.findUnique({
            where: { id: input.paymentId },
            select: { violationId: true },
          });

          if (!initial) {
            throw new NotFoundError("Paiement introuvable.");
          }

          const violationId = await lockViolationById(
            tx,
            initial.violationId,
          );

          if (!violationId) {
            throw new NotFoundError("Infraction introuvable.");
          }

          const paymentId = await lockPayment(tx, input.paymentId);

          if (!paymentId) {
            throw new NotFoundError("Paiement introuvable.");
          }

          const existing = await tx.paymentRefund.findFirst({
            where: {
              OR: [
                { paymentId },
                { idempotencyKey: input.idempotencyKey },
              ],
            },
            select: {
              id: true,
              paymentId: true,
              idempotencyKey: true,
              payment: { select: { violationId: true } },
            },
          });

          if (existing) {
            if (
              existing.paymentId === paymentId &&
              existing.idempotencyKey === input.idempotencyKey
            ) {
              return {
                id: existing.id,
                paymentId: existing.paymentId,
                violationId: existing.payment.violationId,
                created: false as const,
              };
            }
            throw new ConflictError(
              "Ce paiement a déjà fait l'objet d'un remboursement.",
            );
          }

          const payment = await tx.payment.findUnique({
            where: { id: paymentId },
            select: {
              id: true,
              paymentReference: true,
              amount: true,
              status: true,
              violationId: true,
              violation: {
                select: {
                  id: true,
                  referenceNumber: true,
                  status: true,
                  fineAmountSnapshot: true,
                },
              },
            },
          });

          if (!payment) throw new NotFoundError("Paiement introuvable.");

          if (payment.status !== "COMPLETED") {
            throw new BusinessRuleError(
              "Seul un paiement effectué peut être remboursé.",
            );
          }

          const refund = await tx.paymentRefund.create({
            data: {
              paymentId: payment.id,
              refundReference,
              amount: payment.amount,
              reason: input.reason,
              authorizedById: actor.id,
              idempotencyKey: input.idempotencyKey,
            },
            select: { id: true, refundReference: true },
          });

          await tx.payment.update({
            where: { id: payment.id },
            data: { status: "REFUNDED" },
          });

          // Relit les paiements APRÈS le passage à REFUNDED : le
          // remboursement ne doit plus compter dans le solde restant.
          const remainingPayments = await tx.payment.findMany({
            where: { violationId: payment.violation.id },
            select: { amount: true, status: true },
          });

          const balance = calculatePaymentBalance(
            payment.violation.fineAmountSnapshot,
            remainingPayments,
          );
          const nextStatus = deriveViolationStatus(
            payment.violation.status as ViolationStatus,
            balance.outstandingAmount,
          );

          if (nextStatus !== payment.violation.status) {
            await tx.violation.update({
              where: { id: payment.violation.id },
              data: { status: nextStatus },
            });
          }

          await recordActivityInTransaction(tx, {
            userId: actor.id,
            action: "PAYMENT_REFUNDED",
            entityType: "Payment",
            entityId: payment.id,
            description: `Remboursement ${refund.refundReference} de ${payment.amount.toFixed(2)} EUR pour le paiement ${payment.paymentReference}. Motif : ${input.reason}`,
          });

          if (nextStatus !== payment.violation.status) {
            await recordActivityInTransaction(tx, {
              userId: actor.id,
              action: "VIOLATION_STATUS_CHANGED",
              entityType: "Violation",
              entityId: payment.violation.id,
              description: `Infraction ${payment.violation.referenceNumber} repassée au statut ${nextStatus} après le remboursement ${refund.refundReference}.`,
            });
          }

          return {
            id: refund.id,
            paymentId: payment.id,
            violationId: payment.violation.id,
            created: true as const,
          };
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
          timeout: PAYMENT_TRANSACTION_OPTIONS.timeout,
          maxWait: PAYMENT_TRANSACTION_OPTIONS.maxWait,
        },
      );
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error;

      const byPayment = await prisma.paymentRefund.findUnique({
        where: { paymentId: input.paymentId },
        select: {
          id: true,
          idempotencyKey: true,
          payment: { select: { violationId: true } },
        },
      });

      if (byPayment) {
        if (byPayment.idempotencyKey === input.idempotencyKey) {
          return {
            id: byPayment.id,
            paymentId: input.paymentId,
            violationId: byPayment.payment.violationId,
            created: false,
          };
        }
        throw new ConflictError(
          "Ce paiement a déjà fait l'objet d'un remboursement.",
        );
      }

      if (
        uniqueTargets(error).some((field) =>
          field.toLowerCase().includes("refundreference"),
        )
      ) {
        continue;
      }

      throw new ConflictError(
        "Le remboursement n'a pas pu être enregistré en raison d'un conflit de données.",
      );
    }
  }

  throw new ConflictError(
    "Impossible de générer une référence de remboursement unique. Veuillez réessayer.",
  );
}
