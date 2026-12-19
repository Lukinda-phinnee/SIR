import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { getCurrentLocalDateTime, getLocalDateRange } from "@/lib/date-time";
import { assertPermission, PERMISSIONS } from "@/lib/permissions";
import type {
  Actor,
  PaymentMethod,
  PaymentStatus,
  ViolationStatus,
} from "@/types/domain";

const MONTH_COUNT = 6;

export type DashboardMetricData = {
  totalViolations: number;
  totalDrivers: number;
  totalVehicles: number;
  todayViolations: number;
  pendingFinesCount: number;
  pendingAmount: string;
  weeklyViolations: number;
  totalCollected: string;
  totalOutstanding: string;
  successfulPayments: number;
  partiallyPaidViolations: number;
  collectionRate: number;
};

export type TrendPoint = {
  key: string;
  label: string;
  recorded: number;
  paid: number;
};

export type CategoryShare = {
  name: string;
  count: number;
  percentage: number;
};

export type FineStatusSummary = {
  status: ViolationStatus;
  count: number;
  percentage: number;
};

export type RecentViolationItem = {
  id: string;
  referenceNumber: string;
  plate: string;
  categoryName: string;
  violationDate: Date;
  status: ViolationStatus;
  fineAmount: string;
  driverName: string;
};

export type RecentActivityItem = {
  id: string;
  action: string;
  description: string;
  createdAt: Date;
  actorName: string | null;
};

export type RecentPaymentItem = {
  id: string;
  reference: string;
  violationReference: string;
  driverName: string;
  amount: string;
  method: PaymentMethod;
  status: PaymentStatus;
  paymentDate: Date;
};

export type DashboardOverview = {
  metrics: DashboardMetricData;
  trend: TrendPoint[];
  categories: CategoryShare[];
  fineStatuses: FineStatusSummary[];
  recentViolations: RecentViolationItem[];
  recentPayments: RecentPaymentItem[];
  recentActivity: RecentActivityItem[];
  totalForStatuses: number;
};

function getMonthBuckets(now: Date): { key: string; label: string }[] {
  const formatter = new Intl.DateTimeFormat("fr-FR", {
    month: "short",
    timeZone: "Africa/Lubumbashi",
  });

  return Array.from({ length: MONTH_COUNT }, (_, index) => {
    const offset = MONTH_COUNT - 1 - index;
    const date = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1),
    );
    return {
      key: `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`,
      label: formatter.format(date).replace(".", ""),
    };
  });
}

function toMonthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

/**
 * Agrégations du tableau de bord administratif.
 * Aucune statistique n'est codée en dur : toutes les valeurs viennent de Prisma.
 */
export async function getDashboardOverview(
  actor: Actor,
): Promise<DashboardOverview> {
  assertPermission(actor.role, PERMISSIONS.DASHBOARD_VIEW);

  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const todayRange = getLocalDateRange(getCurrentLocalDateTime(now).date);
  const months = getMonthBuckets(now);
  const firstMonthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (MONTH_COUNT - 1), 1),
  );
  const ownViolations: Prisma.ViolationWhereInput =
    actor.role === "OFFICER" ? { officerId: actor.id } : {};

  const [
    totalViolations,
    totalDrivers,
    totalVehicles,
    todayViolations,
    pendingAggregate,
    weeklyViolations,
    recentViolations,
    categories,
    statusGroups,
    recentActivity,
    trendRows,
    collectedAggregate,
    activeFineAggregate,
    activePaidAggregate,
    partiallyPaidViolations,
    recentPayments,
  ] = await Promise.all([
    prisma.violation.count({ where: ownViolations }),
    prisma.driver.count(),
    prisma.vehicle.count(),
    prisma.violation.count({
      where: {
        AND: [
          ownViolations,
          {
            violationDate: {
              gte: todayRange?.start ?? now,
              lt: todayRange?.endExclusive ?? new Date(now.getTime() + 1),
            },
          },
        ],
      },
    }),
    prisma.violation.aggregate({
      where: { AND: [ownViolations, { status: "PENDING" }] },
      _count: { _all: true },
      _sum: { fineAmountSnapshot: true },
    }),
    prisma.violation.count({
      where: { AND: [ownViolations, { violationDate: { gte: weekAgo } }] },
    }),
    prisma.violation.findMany({
      where: ownViolations,
      orderBy: [{ violationDate: "desc" }, { createdAt: "desc" }],
      take: 5,
      select: {
        id: true,
        referenceNumber: true,
        violationDate: true,
        status: true,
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
      },
    }),
    prisma.violationCategory.findMany({
      select: {
        id: true,
        name: true,
        _count: { select: { violations: { where: ownViolations } } },
      },
      orderBy: { name: "asc" },
    }),
    prisma.violation.groupBy({
      by: ["status"],
      where: ownViolations,
      _count: { _all: true },
    }),
    prisma.activityLog.findMany({
      where: actor.role === "OFFICER" ? { userId: actor.id } : {},
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        action: true,
        description: true,
        createdAt: true,
        user: { select: { firstName: true, lastName: true } },
      },
    }),
    prisma.violation.findMany({
      where: {
        AND: [ownViolations, { violationDate: { gte: firstMonthStart } }],
      },
      select: { status: true, violationDate: true },
    }),
    actor.role === "ADMIN"
      ? prisma.payment.aggregate({
      where: {
        status: "COMPLETED",
        violation: {
          AND: [ownViolations, { status: { not: "CANCELLED" } }],
        },
      },
      _sum: { amount: true },
      _count: { _all: true },
        })
      : Promise.resolve({ _sum: { amount: null }, _count: { _all: 0 } }),
    actor.role === "ADMIN"
      ? prisma.violation.aggregate({
      where: {
        AND: [ownViolations, { status: { in: ["PENDING", "DISPUTED"] } }],
      },
      _sum: { fineAmountSnapshot: true },
        })
      : Promise.resolve({ _sum: { fineAmountSnapshot: null } }),
    actor.role === "ADMIN"
      ? prisma.payment.aggregate({
      where: {
        status: "COMPLETED",
        violation: {
          AND: [ownViolations, { status: { in: ["PENDING", "DISPUTED"] } }],
        },
      },
      _sum: { amount: true },
        })
      : Promise.resolve({ _sum: { amount: null } }),
    actor.role === "ADMIN"
      ? prisma.violation.count({
      where: {
        status: "PENDING",
        payments: { some: { status: "COMPLETED" } },
      },
        })
      : Promise.resolve(0),
    actor.role === "ADMIN"
      ? prisma.payment.findMany({
      where: {},
      orderBy: { paymentDate: "desc" },
      take: 5,
      select: {
        id: true,
        paymentReference: true,
        amount: true,
        paymentMethod: true,
        status: true,
        paymentDate: true,
        violation: {
          select: {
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
      },
        })
      : Promise.resolve([]),
  ]);

  const statusCounts: Record<ViolationStatus, number> = {
    PENDING: 0,
    PAID: 0,
    CANCELLED: 0,
    DISPUTED: 0,
  };

  for (const group of statusGroups) {
    statusCounts[group.status as ViolationStatus] =
      group._count._all;
  }

  const totalForStatuses = Object.values(statusCounts).reduce(
    (sum, count) => sum + count,
    0,
  );

  const categoryCounts = categories
    .map((category) => ({
      name: category.name,
      count: category._count.violations,
    }))
    .filter((category) => category.count > 0)
    .sort((a, b) => b.count - a.count);

  const totalCategorized = categoryCounts.reduce(
    (sum, category) => sum + category.count,
    0,
  );

  const topCategories = categoryCounts.slice(0, 3);
  const otherCount = categoryCounts
    .slice(3)
    .reduce((sum, category) => sum + category.count, 0);

  const categoryShares: CategoryShare[] = [
    ...topCategories,
    ...(otherCount > 0 ? [{ name: "Autres", count: otherCount }] : []),
  ].map((category) => ({
    ...category,
    percentage:
      totalCategorized > 0
        ? Math.round((category.count / totalCategorized) * 1000) / 10
        : 0,
  }));

  const trendCounts = new Map<string, { recorded: number; paid: number }>();
  for (const month of months) {
    trendCounts.set(month.key, { recorded: 0, paid: 0 });
  }

  for (const row of trendRows) {
    const key = toMonthKey(row.violationDate);
    const bucket = trendCounts.get(key);
    if (!bucket) continue;
    bucket.recorded += 1;
    if (row.status === "PAID") bucket.paid += 1;
  }

  const trend = months.map((month) => ({
    key: month.key,
    label: month.label,
    recorded: trendCounts.get(month.key)?.recorded ?? 0,
    paid: trendCounts.get(month.key)?.paid ?? 0,
  }));

  const totalCollected =
    collectedAggregate._sum.amount ?? new Prisma.Decimal(0);
  const activeFines =
    activeFineAggregate._sum.fineAmountSnapshot ?? new Prisma.Decimal(0);
  const activePaid =
    activePaidAggregate._sum.amount ?? new Prisma.Decimal(0);
  const totalOutstanding = Prisma.Decimal.max(
    activeFines.minus(activePaid),
    0,
  );
  const collectionBase = totalCollected.plus(totalOutstanding);
  const collectionRate = collectionBase.greaterThan(0)
    ? Math.round(totalCollected.div(collectionBase).mul(100).toNumber() * 10) /
      10
    : 0;

  return {
    metrics: {
      totalViolations,
      totalDrivers,
      totalVehicles,
      todayViolations,
      pendingFinesCount: pendingAggregate._count._all,
      pendingAmount:
        pendingAggregate._sum.fineAmountSnapshot?.toFixed(2) ?? "0.00",
      weeklyViolations,
      totalCollected: totalCollected.toFixed(2),
      totalOutstanding: totalOutstanding.toFixed(2),
      successfulPayments: collectedAggregate._count._all,
      partiallyPaidViolations,
      collectionRate,
    },
    trend,
    categories: categoryShares,
    fineStatuses: (
      ["PAID", "PENDING", "CANCELLED", "DISPUTED"] as ViolationStatus[]
    ).map((status) => ({
      status,
      count: statusCounts[status],
      percentage:
        totalForStatuses > 0
          ? Math.round((statusCounts[status] / totalForStatuses) * 1000) / 10
          : 0,
    })),
    recentViolations: recentViolations.map((violation) => ({
      id: violation.id,
      referenceNumber: violation.referenceNumber,
      plate: violation.vehicle.registrationNumber,
      categoryName: violation.category.name,
      violationDate: violation.violationDate,
      status: violation.status as ViolationStatus,
      fineAmount: violation.fineAmountSnapshot.toFixed(2),
      driverName: violation.driver.user
        ? `${violation.driver.user.firstName} ${violation.driver.user.lastName}`
        : violation.driver.firstName || violation.driver.lastName
          ? `${violation.driver.firstName ?? ""} ${violation.driver.lastName ?? ""}`.trim()
          : `Permis ${violation.driver.driverLicenseNumber}`,
    })),
    recentPayments: recentPayments.map((payment) => {
      const driver = payment.violation.driver;
      const driverName = driver.user
        ? `${driver.user.firstName} ${driver.user.lastName}`
        : driver.firstName || driver.lastName
          ? `${driver.firstName ?? ""} ${driver.lastName ?? ""}`.trim()
          : `Permis ${driver.driverLicenseNumber}`;

      return {
        id: payment.id,
        reference: payment.paymentReference,
        violationReference: payment.violation.referenceNumber,
        driverName,
        amount: payment.amount.toFixed(2),
        method: payment.paymentMethod as PaymentMethod,
        status: payment.status as PaymentStatus,
        paymentDate: payment.paymentDate,
      };
    }),
    recentActivity: recentActivity.map((activity) => ({
      id: activity.id,
      action: activity.action,
      description: activity.description,
      createdAt: activity.createdAt,
      actorName: activity.user
        ? `${activity.user.firstName} ${activity.user.lastName}`
        : null,
    })),
    totalForStatuses,
  };
}
