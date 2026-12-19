import "server-only";

import {
  calculatePaymentBalance,
  formatDecimal,
} from "@/features/payments/payment-balance";
import { Prisma } from "@/generated/prisma/client";
import { getLocalDateRange } from "@/lib/date-time";
import { prisma } from "@/lib/db/prisma";
import { AuthorizationError, BusinessRuleError } from "@/lib/errors";
import { formatDateInput, formatMonthLabel } from "@/lib/format";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import {
  PAYMENT_METHOD_LABELS,
  VIOLATION_STATUSES,
  VIOLATION_STATUS_LABELS,
  type Actor,
  type PaymentStatus,
  type ViolationStatus,
} from "@/types/domain";
import type { ReportCsvRow } from "./report.csv";
import type { ReportFilters } from "./report.validation";

/** Nombre de lignes affichées dans les tableaux « récents ». */
export const RECENT_REPORT_LIMIT = 8;

/** Fenêtre maximale du graphique d'encaissements, en mois. */
export const MAX_TREND_MONTHS = 12;

export type ReportStatusCount = {
  status: ViolationStatus;
  label: string;
  count: number;
};

export type ReportCategoryStat = {
  id: string;
  name: string;
  count: number;
  percentage: number;
};

export type ReportTrendPoint = {
  /** Clé « AAAA-MM ». */
  key: string;
  label: string;
  amount: string;
  count: number;
};

export type ReportViolationRow = Omit<ReportCsvRow, "violationDate"> & {
  id: string;
  status: ViolationStatus;
  violationDate: Date;
};

export type ReportPaymentRow = {
  id: string;
  paymentReference: string;
  paymentDate: Date;
  amount: string;
  methodLabel: string;
  status: PaymentStatus;
  driverName: string;
  violationId: string;
  violationReferenceNumber: string;
};

export type ReportMetrics = {
  /** Toutes les infractions de la période, filtre de statut inclus. */
  totalViolations: number;
  /** Amendes émises hors infractions annulées. */
  totalFines: string;
  /** Encaissements réalisés hors paiements remboursés. */
  totalCollected: string;
  /** Reste à recouvrer : amendes actives − encaissements. */
  totalOutstanding: string;
  /** Nombre de paiements effectués (hors remboursés). */
  completedPayments: number;
  statusCounts: ReportStatusCount[];
  paidCount: number;
  /** Infractions en attente ayant reçu au moins un paiement partiel. */
  partiallyPaidCount: number;
  /** Infractions en attente sans aucun encaissement. */
  pendingCount: number;
  disputedCount: number;
  cancelledCount: number;
};

export type ReportTrend = {
  points: ReportTrendPoint[];
  total: string;
  months: number;
};

export type ReportOverview = {
  metrics: ReportMetrics;
  categories: ReportCategoryStat[];
  trend: ReportTrend;
  recentViolations: ReportViolationRow[];
  recentPayments: ReportPaymentRow[];
};

export type ReportFilterOptions = {
  categories: { id: string; name: string; isActive: boolean }[];
};

/**
 * Seul un administrateur actif disposant de REPORTS_READ peut consulter les
 * rapports. L'autorisation est vérifiée ici, donc valable pour la page
 * comme pour l'export CSV (aucune dépendance à la navigation).
 */
export function assertReportAccess(actor: Actor): void {
  if (!actor.isActive || actor.role !== "ADMIN") {
    throw new AuthorizationError("Accès réservé aux administrateurs.");
  }

  if (!hasPermission(actor.role, PERMISSIONS.REPORTS_READ)) {
    throw new AuthorizationError("Accès réservé aux administrateurs.");
  }
}

/**
 * Condition de date appliquée aux infractions : bornes locales incluses
 * (du 00:00 au lendemain 00:00 exclu) comme dans les autres filtres du site.
 */
function buildDateCondition(
  filters: ReportFilters,
): Prisma.ViolationWhereInput {
  const from = filters.du ? getLocalDateRange(filters.du) : null;
  const to = filters.au ? getLocalDateRange(filters.au) : null;

  if (filters.du && !from) {
    throw new BusinessRuleError("La date de début est invalide.");
  }

  if (filters.au && !to) {
    throw new BusinessRuleError("La date de fin est invalide.");
  }

  if (from && to && from.start >= to.endExclusive) {
    throw new BusinessRuleError(
      "La date de début doit précéder la date de fin.",
    );
  }

  if (!from && !to) {
    return {};
  }

  return {
    violationDate: {
      ...(from ? { gte: from.start } : {}),
      ...(to ? { lt: to.endExclusive } : {}),
    },
  };
}

export function buildReportWhere(
  filters: ReportFilters,
): Prisma.ViolationWhereInput {
  const conditions: Prisma.ViolationWhereInput[] = [
    buildDateCondition(filters),
  ];

  if (filters.categorie !== "all") {
    conditions.push({ categoryId: filters.categorie });
  }

  if (filters.statut !== "all") {
    conditions.push({ status: filters.statut });
  }

  return { AND: conditions };
}

const violationRowSelect = {
  id: true,
  referenceNumber: true,
  violationDate: true,
  status: true,
  location: true,
  fineAmountSnapshot: true,
  category: { select: { name: true } },
  driver: {
    select: {
      firstName: true,
      lastName: true,
      driverLicenseNumber: true,
      user: { select: { firstName: true, lastName: true } },
    },
  },
  vehicle: { select: { registrationNumber: true } },
  payments: { select: { amount: true, status: true } },
} satisfies Prisma.ViolationSelect;

const paymentRowSelect = {
  id: true,
  paymentReference: true,
  paymentDate: true,
  amount: true,
  status: true,
  paymentMethod: true,
  violation: {
    select: {
      id: true,
      referenceNumber: true,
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
} satisfies Prisma.PaymentSelect;

function describeDriver(driver: {
  firstName: string | null;
  lastName: string | null;
  driverLicenseNumber: string | null;
  user: { firstName: string; lastName: string } | null;
}): string {
  if (driver.user) {
    return `${driver.user.firstName} ${driver.user.lastName}`.trim();
  }

  const name = [driver.firstName, driver.lastName]
    .filter((part): part is string => Boolean(part))
    .join(" ")
    .trim();

  return name || `Conducteur ${driver.driverLicenseNumber ?? "non référencé"}`;
}

/**
 * Une infraction annulée ne génère ni amende ni encaissement dans les
 * rapports : ses montants sont donc ramenés à zéro ligne par ligne pour que
 * la somme du CSV corresponde exactement aux indicateurs.
 */
function toReportRow(
  violation: Prisma.ViolationGetPayload<{ select: typeof violationRowSelect }>,
): ReportViolationRow {
  const isCancelled = violation.status === "CANCELLED";
  const balance = calculatePaymentBalance(
    violation.fineAmountSnapshot,
    violation.payments,
  );

  return {
    id: violation.id,
    referenceNumber: violation.referenceNumber,
    violationDate: violation.violationDate,
    categoryName: violation.category.name,
    statusLabel: VIOLATION_STATUS_LABELS[violation.status],
    status: violation.status,
    driverName: describeDriver(violation.driver),
    driverLicenseNumber: violation.driver.driverLicenseNumber ?? "Non renseigné",
    vehicleRegistration: violation.vehicle.registrationNumber,
    location: violation.location,
    fineAmount: isCancelled
      ? "0.00"
      : formatDecimal(violation.fineAmountSnapshot),
    collectedAmount: isCancelled ? "0.00" : formatDecimal(balance.paidAmount),
    outstandingAmount: isCancelled
      ? "0.00"
      : formatDecimal(balance.outstandingAmount),
  };
}

function toPaymentRow(
  payment: Prisma.PaymentGetPayload<{ select: typeof paymentRowSelect }>,
): ReportPaymentRow {
  return {
    id: payment.id,
    paymentReference: payment.paymentReference,
    paymentDate: payment.paymentDate,
    amount: formatDecimal(payment.amount),
    methodLabel: PAYMENT_METHOD_LABELS[payment.paymentMethod],
    status: payment.status,
    driverName: describeDriver(payment.violation.driver),
    violationId: payment.violation.id,
    violationReferenceNumber: payment.violation.referenceNumber,
  };
}

function startOfUtcMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

function addUtcMonths(date: Date, months: number): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1),
  );
}

function monthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Premier jour du mois d'une date ISO locale (AAAA-MM-JJ), en UTC. */
function monthStartFromIsoDate(isoDate: string): Date {
  const [year, month] = isoDate.split("-").map(Number);

  return new Date(Date.UTC(year, month - 1, 1));
}

/**
 * Fenêtre du graphique d'encaissements : les mois couverts par la période,
 * plafonnés à MAX_TREND_MONTHS et alignés sur le dernier mois sélectionné.
 */
function buildTrendWindow(filters: ReportFilters): {
  start: Date;
  endExclusive: Date;
  months: { key: string; label: string; start: Date }[];
} {
  const to = filters.au ? getLocalDateRange(filters.au) : null;

  const endExclusive = to
    ? to.endExclusive
    : addUtcMonths(startOfUtcMonth(new Date()), 1);
  const lastMonthStart = filters.au
    ? monthStartFromIsoDate(filters.au)
    : startOfUtcMonth(new Date());
  const earliestAllowed = addUtcMonths(lastMonthStart, -(MAX_TREND_MONTHS - 1));
  const requestedStart = filters.du
    ? monthStartFromIsoDate(filters.du)
    : earliestAllowed;
  const firstMonthStart =
    requestedStart.getTime() < earliestAllowed.getTime()
      ? earliestAllowed
      : requestedStart;

  const months: { key: string; label: string; start: Date }[] = [];

  for (
    let cursor = firstMonthStart;
    cursor.getTime() <= lastMonthStart.getTime();
    cursor = addUtcMonths(cursor, 1)
  ) {
    months.push({
      key: monthKey(cursor),
      label: formatMonthLabel(cursor),
      start: cursor,
    });
  }

  return {
    start: firstMonthStart,
    endExclusive,
    months,
  };
}

export async function getReportFilterOptions(
  actor: Actor,
): Promise<ReportFilterOptions> {
  assertReportAccess(actor);

  const categories = await prisma.violationCategory.findMany({
    orderBy: [{ name: "asc" }],
    select: { id: true, name: true, isActive: true },
  });

  return { categories };
}

export async function getReportOverview(
  actor: Actor,
  filters: ReportFilters,
): Promise<ReportOverview> {
  assertReportAccess(actor);

  const where = buildReportWhere(filters);
  // La répartition par statut ignore le filtre de statut : elle décrit la
  // population sélectionnée (période + catégorie) et sert de lecture d'ensemble.
  const distributionWhere = buildReportWhere({ ...filters, statut: "all" });
  const activeViolationWhere: Prisma.ViolationWhereInput = {
    AND: [where, { status: { not: "CANCELLED" } }],
  };
  const trendWindow = buildTrendWindow(filters);

  const [
    totalViolations,
    activeAmounts,
    collectedAmounts,
    statusGroups,
    partiallyPaidCount,
    categoryGroups,
    recentViolations,
    recentPayments,
    trendPayments,
  ] = await Promise.all([
    prisma.violation.count({ where }),
    prisma.violation.aggregate({
      where: activeViolationWhere,
      _sum: { fineAmountSnapshot: true },
    }),
    prisma.payment.aggregate({
      where: { status: "COMPLETED", violation: activeViolationWhere },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.violation.groupBy({
      by: ["status"],
      where: distributionWhere,
      _count: { _all: true },
    }),
    prisma.violation.count({
      where: {
        AND: [
          distributionWhere,
          { status: "PENDING" },
          { payments: { some: { status: "COMPLETED" } } },
        ],
      },
    }),
    prisma.violationCategory.findMany({
      select: {
        id: true,
        name: true,
        _count: { select: { violations: { where } } },
      },
    }),
    prisma.violation.findMany({
      where,
      orderBy: [{ violationDate: "desc" }, { createdAt: "desc" }],
      take: RECENT_REPORT_LIMIT,
      select: violationRowSelect,
    }),
    prisma.payment.findMany({
      where: { violation: where },
      orderBy: [{ paymentDate: "desc" }, { createdAt: "desc" }],
      take: RECENT_REPORT_LIMIT,
      select: paymentRowSelect,
    }),
    prisma.payment.findMany({
      where: {
        status: "COMPLETED",
        violation: activeViolationWhere,
        paymentDate: {
          gte: trendWindow.start,
          lt: trendWindow.endExclusive,
        },
      },
      select: { amount: true, paymentDate: true },
    }),
  ]);

  const totalFines = new Prisma.Decimal(
    activeAmounts._sum.fineAmountSnapshot ?? 0,
  );
  const totalCollected = new Prisma.Decimal(collectedAmounts._sum.amount ?? 0);
  const totalOutstanding = Prisma.Decimal.max(
    totalFines.minus(totalCollected),
    0,
  );

  const countsByStatus = new Map<ViolationStatus, number>(
    statusGroups.map((group) => [group.status, group._count._all]),
  );
  const statusCounts: ReportStatusCount[] = VIOLATION_STATUSES.map(
    (status) => ({
      status,
      label: VIOLATION_STATUS_LABELS[status],
      count: countsByStatus.get(status) ?? 0,
    }),
  );
  const countFor = (status: ViolationStatus) =>
    countsByStatus.get(status) ?? 0;

  const categories: ReportCategoryStat[] = categoryGroups
    .filter((group) => group._count.violations > 0)
    .map((group) => ({
      id: group.id,
      name: group.name,
      count: group._count.violations,
      percentage:
        totalViolations > 0
          ? Math.round((group._count.violations / totalViolations) * 100)
          : 0,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "fr"));

  const buckets = new Map(
    trendWindow.months.map((month) => [
      month.key,
      {
        key: month.key,
        label: month.label,
        amount: new Prisma.Decimal(0),
        count: 0,
      },
    ]),
  );

  for (const payment of trendPayments) {
    const bucket = buckets.get(monthKey(payment.paymentDate));
    if (!bucket) {
      continue;
    }

    bucket.amount = bucket.amount.plus(payment.amount);
    bucket.count += 1;
  }

  const trendPoints: ReportTrendPoint[] = [...buckets.values()].map(
    (bucket) => ({
      key: bucket.key,
      label: bucket.label,
      amount: formatDecimal(bucket.amount),
      count: bucket.count,
    }),
  );

  const trendTotal = trendPoints.reduce(
    (total, point) => total.plus(point.amount),
    new Prisma.Decimal(0),
  );

  return {
    metrics: {
      totalViolations,
      totalFines: formatDecimal(totalFines),
      totalCollected: formatDecimal(totalCollected),
      totalOutstanding: formatDecimal(totalOutstanding),
      completedPayments: collectedAmounts._count._all,
      statusCounts,
      paidCount: countFor("PAID"),
      partiallyPaidCount,
      pendingCount: Math.max(countFor("PENDING") - partiallyPaidCount, 0),
      disputedCount: countFor("DISPUTED"),
      cancelledCount: countFor("CANCELLED"),
    },
    categories,
    trend: {
      points: trendPoints,
      total: formatDecimal(trendTotal),
      months: trendPoints.length,
    },
    recentViolations: recentViolations.map(toReportRow),
    recentPayments: recentPayments.map(toPaymentRow),
  };
}

export type ReportExport = {
  rows: ReportCsvRow[];
  filename: string;
};

function buildCsvFilename(filters: ReportFilters): string {
  const from = filters.du || "debut";
  const to = filters.au || formatDateInput(new Date());

  return `sigsir-rapports-${from}_${to}.csv`;
}

/**
 * Lignes du CSV : mêmes filtres, même mapping que la page, sans limite de
 * lignes pour que l'export corresponde exactement au tableau filtré.
 */
export async function getReportExport(
  actor: Actor,
  filters: ReportFilters,
): Promise<ReportExport> {
  assertReportAccess(actor);

  const violations = await prisma.violation.findMany({
    where: buildReportWhere(filters),
    orderBy: [{ violationDate: "asc" }, { referenceNumber: "asc" }],
    select: violationRowSelect,
  });

  return {
    rows: violations.map((violation) => {
      const row = toReportRow(violation);
      return { ...row, violationDate: formatDateInput(row.violationDate) };
    }),
    filename: buildCsvFilename(filters),
  };
}
