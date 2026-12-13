import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { assertPermission, PERMISSIONS } from "@/lib/permissions";
import { calculatePaymentBalance } from "@/features/payments/payment-balance";
import type {
  Actor,
  PaymentMethod,
  PaymentStatus,
  ViolationStatus,
} from "@/types/domain";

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
  fineAmount: string;
  outstandingAmount: string;
};

export type DriverPaymentItem = {
  id: string;
  paymentReference: string;
  amount: string;
  paymentMethod: PaymentMethod;
  status: PaymentStatus;
  paymentDate: Date;
  violationReference: string;
};

export type DriverPortalData = {
  driver: {
    id: string;
    driverLicenseNumber: string;
    phone: string;
    address: string | null;
    dateOfBirth: Date | null;
  };
  vehicles: DriverVehicleItem[];
  violations: DriverViolationItem[];
  payments: DriverPaymentItem[];
  metrics: {
    totalViolations: number;
    pendingCount: number;
    pendingAmount: string;
    paidCount: number;
    paidAmount: string;
    vehicleCount: number;
  };
};

/**
 * Lecture strictement limitée au dossier du conducteur authentifié.
 * La requête filtre simultanément sur driverId et userId.
 */
export async function getDriverPortalData(
  actor: Actor,
): Promise<DriverPortalData | null> {
  assertPermission(actor.role, PERMISSIONS.DRIVER_PORTAL);

  if (actor.role !== "DRIVER" || !actor.driverId) {
    return null;
  }

  const driver = await prisma.driver.findFirst({
    where: { id: actor.driverId, userId: actor.id },
    select: {
      id: true,
      driverLicenseNumber: true,
      phone: true,
      address: true,
      dateOfBirth: true,
      vehicles: {
        orderBy: { createdAt: "asc" },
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
      },
    },
  });

  if (!driver) return null;

  const pendingViolations = driver.violations.filter(
    (violation) => violation.status === "PENDING",
  );
  const paidViolations = driver.violations.filter(
    (violation) => violation.status === "PAID",
  );

  const pendingAmount = pendingViolations.reduce(
    (sum, violation) =>
      sum.plus(
        calculatePaymentBalance(
          violation.fineAmountSnapshot,
          violation.payments,
        ).outstandingAmount,
      ),
    new Prisma.Decimal(0),
  );
  const paidAmount = driver.violations.reduce(
    (sum, violation) =>
      violation.payments
        .filter((payment) => payment.status === "COMPLETED")
        .reduce((paymentSum, payment) => paymentSum.plus(payment.amount), sum),
    new Prisma.Decimal(0),
  );

  const payments = driver.violations
    .flatMap((violation) =>
      violation.payments.map((payment) => ({
        id: payment.id,
        paymentReference: payment.paymentReference,
        amount: payment.amount.toFixed(2),
        paymentMethod: payment.paymentMethod as PaymentMethod,
        status: payment.status as PaymentStatus,
        paymentDate: payment.paymentDate,
        violationReference: violation.referenceNumber,
      })),
    )
    .sort(
      (a, b) => b.paymentDate.getTime() - a.paymentDate.getTime(),
    );

  return {
    driver: {
      id: driver.id,
      driverLicenseNumber: driver.driverLicenseNumber,
      phone: driver.phone,
      address: driver.address,
      dateOfBirth: driver.dateOfBirth,
    },
    vehicles: driver.vehicles,
    violations: driver.violations.map((violation) => ({
      id: violation.id,
      referenceNumber: violation.referenceNumber,
      categoryName: violation.category.name,
      plate: violation.vehicle.registrationNumber,
      violationDate: violation.violationDate,
      location: violation.location,
      status: violation.status as ViolationStatus,
      fineAmount: violation.fineAmountSnapshot.toFixed(2),
      outstandingAmount: calculatePaymentBalance(
        violation.fineAmountSnapshot,
        violation.payments,
      ).outstandingAmount.toFixed(2),
    })),
    payments,
    metrics: {
      totalViolations: driver.violations.length,
      pendingCount: pendingViolations.length,
      pendingAmount: pendingAmount.toFixed(2),
      paidCount: paidViolations.length,
      paidAmount: paidAmount.toFixed(2),
      vehicleCount: driver.vehicles.length,
    },
  };
}
