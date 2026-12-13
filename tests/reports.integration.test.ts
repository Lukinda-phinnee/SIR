import "dotenv/config";

import { randomUUID } from "node:crypto";
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
} from "vitest";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { AuthorizationError, BusinessRuleError } from "@/lib/errors";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import type { Actor, ViolationStatus } from "@/types/domain";
import {
  buildReportCsv,
  computeReportTotals,
  REPORT_CSV_BOM,
} from "@/features/reports/report.csv";
import { getReportExport, getReportFilterOptions, getReportOverview } from "@/features/reports/report.service";
import type { ReportFilters } from "@/features/reports/report.validation";

const hasTestDatabase = Boolean(process.env.TEST_DATABASE_URL);

/** Dates fixes en UTC : 10h00 heure locale (Africa/Lubumbashi, UTC+2). */
function localDate(isoDate: string): Date {
  return new Date(`${isoDate}T08:00:00.000Z`);
}

describe.skipIf(!hasTestDatabase)("rapports et statistiques", () => {
  const suffix = randomUUID().slice(0, 8).toUpperCase();
  const actorIds: string[] = [];
  const violationIds: string[] = [];

  let admin: Actor;
  let officer: Actor;
  let driverActor: Actor;
  let categoryA: { id: string; name: string };
  let categoryB: { id: string; name: string };
  let driver: { id: string };
  let vehicle: { id: string; registrationNumber: string };

  let partialViolation: { id: string; referenceNumber: string };
  let paidViolation: { id: string; referenceNumber: string };
  let cancelledViolation: { id: string; referenceNumber: string };
  let pendingViolation: { id: string; referenceNumber: string };
  let refundedViolation: { id: string; referenceNumber: string };

  async function createActor(
    role: "ADMIN" | "OFFICER" | "DRIVER",
    label: string,
  ): Promise<Actor> {
    const id = `rep-${role.toLowerCase()}-${suffix}-${label}`;
    await prisma.user.create({
      data: {
        id,
        name: `${label} ${role}`,
        firstName: label,
        lastName: `Rapport${suffix}`,
        email: `${id.toLowerCase()}@sigsir.test`,
        role,
        isActive: true,
      },
    });
    actorIds.push(id);

    return {
      id,
      firstName: label,
      lastName: `Rapport${suffix}`,
      email: `${id.toLowerCase()}@sigsir.test`,
      role,
      isActive: true,
      driverId: role === "DRIVER" ? `rep-driver-${suffix}` : null,
    };
  }

  async function createViolation(options: {
    categoryId: string;
    fine: string;
    status: ViolationStatus;
    date: string;
    label: string;
  }): Promise<{ id: string; referenceNumber: string }> {
    const id = `rep-vio-${suffix}-${options.label}`;
    const referenceNumber = `INF-REP-${suffix}-${options.label}`;

    await prisma.violation.create({
      data: {
        id,
        referenceNumber,
        driverId: driver.id,
        vehicleId: vehicle.id,
        categoryId: options.categoryId,
        officerId: officer.id,
        violationDate: localDate(options.date),
        location: "Avenue Kasavumbu, Lubumbashi",
        description: "Infraction de test rapports.",
        fineAmountSnapshot: new Prisma.Decimal(options.fine),
        status: options.status,
      },
    });
    violationIds.push(id);

    return { id, referenceNumber };
  }

  async function createPayment(options: {
    violationId: string;
    amount: string;
    status: "COMPLETED" | "REFUNDED";
    date: string;
    label: string;
  }): Promise<{ id: string }> {
    const id = `rep-pay-${suffix}-${options.label}`;

    await prisma.payment.create({
      data: {
        id,
        violationId: options.violationId,
        amount: new Prisma.Decimal(options.amount),
        paymentReference: `PAY-REP-${suffix}-${options.label}`,
        paymentMethod: "CASH",
        status: options.status,
        paymentDate: localDate(options.date),
        recordedById: officer.id,
      },
    });

    return { id };
  }

  beforeAll(async () => {
    await prisma.$connect();

    admin = await createActor("ADMIN", "Admin");
    officer = await createActor("OFFICER", "Agent");
    driverActor = await createActor("DRIVER", "Conducteur");

    driver = await prisma.driver.create({
      data: {
        id: `rep-driver-${suffix}`,
        userId: driverActor.id,
        firstName: "Amina",
        lastName: `Rapport${suffix}`,
        driverLicenseNumber: `REP-${suffix}`,
        phone: "+243 81 000 00 01",
      },
      select: { id: true },
    });

    vehicle = await prisma.vehicle.create({
      data: {
        id: `rep-vehicle-${suffix}`,
        registrationNumber: `REP ${suffix}`,
        make: "Toyota",
        model: "Corolla",
        color: "Gris",
        vehicleType: "CAR",
        driverId: driver.id,
      },
      select: { id: true, registrationNumber: true },
    });

    categoryA = await prisma.violationCategory.create({
      data: {
        name: `Rapport A ${suffix}`,
        fineAmount: "100.00",
      },
      select: { id: true, name: true },
    });

    categoryB = await prisma.violationCategory.create({
      data: {
        name: `Rapport B ${suffix}`,
        fineAmount: "50.00",
      },
      select: { id: true, name: true },
    });

    // Catégorie A : une infraction partiellement réglée (40 / 100) et une payée.
    partialViolation = await createViolation({
      categoryId: categoryA.id,
      fine: "100.00",
      status: "PENDING",
      date: "2024-01-10",
      label: "A-partiel",
    });
    await createPayment({
      violationId: partialViolation.id,
      amount: "40.00",
      status: "COMPLETED",
      date: "2024-01-11",
      label: "A-partiel",
    });

    paidViolation = await createViolation({
      categoryId: categoryA.id,
      fine: "100.00",
      status: "PAID",
      date: "2024-01-20",
      label: "A-paye",
    });
    await createPayment({
      violationId: paidViolation.id,
      amount: "100.00",
      status: "COMPLETED",
      date: "2024-01-21",
      label: "A-paye",
    });

    // Catégorie B : annulée (paiement effectué quand même), en attente, et
    // une infraction dont le paiement a été remboursé.
    cancelledViolation = await createViolation({
      categoryId: categoryB.id,
      fine: "50.00",
      status: "CANCELLED",
      date: "2024-02-03",
      label: "B-annulee",
    });
    await createPayment({
      violationId: cancelledViolation.id,
      amount: "50.00",
      status: "COMPLETED",
      date: "2024-02-04",
      label: "B-annulee",
    });

    pendingViolation = await createViolation({
      categoryId: categoryB.id,
      fine: "50.00",
      status: "PENDING",
      date: "2024-02-10",
      label: "B-attente",
    });

    refundedViolation = await createViolation({
      categoryId: categoryB.id,
      fine: "50.00",
      status: "PENDING",
      date: "2024-03-05",
      label: "B-remboursee",
    });
    const refundedPayment = await createPayment({
      violationId: refundedViolation.id,
      amount: "50.00",
      status: "REFUNDED",
      date: "2024-03-06",
      label: "B-remboursee",
    });
    await prisma.paymentRefund.create({
      data: {
        paymentId: refundedPayment.id,
        amount: new Prisma.Decimal("50.00"),
        refundReference: `REF-REP-${suffix}`,
        reason: "Remboursement de test rapports.",
        authorizedById: admin.id,
      },
    });
  });

  afterAll(async () => {
    const payments = await prisma.payment.findMany({
      where: { violationId: { in: violationIds } },
      select: { id: true },
    });
    const paymentIds = payments.map((payment) => payment.id);

    await prisma.paymentRefund.deleteMany({
      where: { paymentId: { in: paymentIds } },
    });
    await prisma.payment.deleteMany({ where: { id: { in: paymentIds } } });
    await prisma.violation.deleteMany({
      where: { id: { in: violationIds } },
    });
    await prisma.vehicle.deleteMany({ where: { id: vehicle.id } });
    await prisma.driver.deleteMany({ where: { id: driver.id } });
    await prisma.violationCategory.deleteMany({
      where: { id: { in: [categoryA.id, categoryB.id] } },
    });
    await prisma.user.deleteMany({ where: { id: { in: actorIds } } });
    await prisma.$disconnect();
  });

  it("calcule les totaux financiers à partir des enregistrements réels", async () => {
    const overview = await getReportOverview(admin, {
      du: "",
      au: "",
      categorie: categoryA.id,
      statut: "all",
    });

    expect(overview.metrics.totalViolations).toBe(2);
    expect(overview.metrics.totalFines).toBe("200.00");
    expect(overview.metrics.totalCollected).toBe("140.00");
    expect(overview.metrics.totalOutstanding).toBe("60.00");
    expect(overview.metrics.completedPayments).toBe(2);
  });

  it("compte correctement les infractions par statut, y compris les partiels", async () => {
    const overview = await getReportOverview(admin, {
      du: "",
      au: "",
      categorie: categoryA.id,
      statut: "all",
    });

    expect(overview.metrics.paidCount).toBe(1);
    expect(overview.metrics.partiallyPaidCount).toBe(1);
    expect(overview.metrics.pendingCount).toBe(0);
    expect(overview.metrics.cancelledCount).toBe(0);

    const byStatus = Object.fromEntries(
      overview.metrics.statusCounts.map((entry) => [entry.status, entry.count]),
    );
    expect(byStatus).toMatchObject({ PAID: 1, PENDING: 1, CANCELLED: 0 });
  });

  it("filtre par dates en respectant les bornes locales incluses", async () => {
    const singleDay = await getReportOverview(admin, {
      du: "2024-01-10",
      au: "2024-01-10",
      categorie: categoryA.id,
      statut: "all",
    });

    expect(singleDay.metrics.totalViolations).toBe(1);
    expect(singleDay.recentViolations.map((row) => row.id)).toEqual([
      partialViolation.id,
    ]);

    const range = await getReportOverview(admin, {
      du: "2024-02-01",
      au: "2024-02-29",
      categorie: categoryB.id,
      statut: "all",
    });

    // Catégorie B en février 2024 : une annulée (montants nuls) et une en attente.
    expect(range.metrics.totalViolations).toBe(2);
    expect(range.metrics.totalFines).toBe("50.00");
    expect(range.metrics.totalCollected).toBe("0.00");
    expect(range.metrics.totalOutstanding).toBe("50.00");
    expect(range.recentViolations.map((row) => row.id)).toEqual([
      pendingViolation.id,
      cancelledViolation.id,
    ]);
  });

  it("rejette une plage de dates incohérente", async () => {
    await expect(
      getReportOverview(admin, {
        du: "2024-03-01",
        au: "2024-02-01",
        categorie: "all",
        statut: "all",
      }),
    ).rejects.toBeInstanceOf(BusinessRuleError);
  });

  it("filtre par catégorie et par statut", async () => {
    const categoryBOverview = await getReportOverview(admin, {
      du: "",
      au: "",
      categorie: categoryB.id,
      statut: "all",
    });

    expect(categoryBOverview.metrics.totalViolations).toBe(3);
    expect(categoryBOverview.categories).toHaveLength(1);
    expect(categoryBOverview.categories[0]).toMatchObject({
      id: categoryB.id,
      count: 3,
      percentage: 100,
    });

    const paidOnly = await getReportOverview(admin, {
      du: "",
      au: "",
      categorie: categoryA.id,
      statut: "PAID",
    });

    expect(paidOnly.metrics.totalViolations).toBe(1);
    expect(paidOnly.metrics.totalFines).toBe("100.00");
    expect(paidOnly.metrics.totalCollected).toBe("100.00");
    expect(paidOnly.metrics.totalOutstanding).toBe("0.00");
    // La répartition par statut décrit la période, pas le filtre de statut.
    expect(paidOnly.metrics.paidCount).toBe(1);
    expect(paidOnly.metrics.partiallyPaidCount).toBe(1);

    const pendingOnly = await getReportOverview(admin, {
      du: "",
      au: "",
      categorie: categoryA.id,
      statut: "PENDING",
    });

    expect(pendingOnly.metrics.totalViolations).toBe(1);
    expect(pendingOnly.metrics.totalCollected).toBe("40.00");
    expect(pendingOnly.metrics.totalOutstanding).toBe("60.00");
  });

  it("exclut les infractions annulées et les paiements remboursés des montants", async () => {
    const overview = await getReportOverview(admin, {
      du: "",
      au: "",
      categorie: categoryB.id,
      statut: "all",
    });

    // La catégorie B contient 50 + 50 d'amendes actives ; l'infraction annulée
    // (50) et le paiement remboursé (50) ne comptent pas dans les montants.
    expect(overview.metrics.totalFines).toBe("100.00");
    expect(overview.metrics.totalCollected).toBe("0.00");
    expect(overview.metrics.totalOutstanding).toBe("100.00");
    expect(overview.metrics.cancelledCount).toBe(1);
    expect(overview.metrics.completedPayments).toBe(0);
  });

  it("agrège les encaissements par mois sur la période", async () => {
    const overview = await getReportOverview(admin, {
      du: "2024-01-01",
      au: "2024-01-31",
      categorie: categoryA.id,
      statut: "all",
    });

    expect(overview.trend.months).toBe(1);
    expect(overview.trend.points).toHaveLength(1);
    expect(overview.trend.points[0]).toMatchObject({
      key: "2024-01",
      amount: "140.00",
      count: 2,
    });
    expect(overview.trend.total).toBe("140.00");
  });

  it("liste les catégories utilisées et les éléments récents", async () => {
    const options = await getReportFilterOptions(admin);
    const ids = options.categories.map((category) => category.id);
    expect(ids).toContain(categoryA.id);
    expect(ids).toContain(categoryB.id);

    const overview = await getReportOverview(admin, {
      du: "",
      au: "",
      categorie: "all",
      statut: "all",
    });

    // Les éléments récents ne dépassent pas la limite de la page.
    expect(overview.recentViolations.length).toBeLessThanOrEqual(8);
    expect(overview.recentPayments.length).toBeLessThanOrEqual(8);
  });

  it("exporte un CSV conforme aux filtres et aux indicateurs", async () => {
    const filters: ReportFilters = {
      du: "",
      au: "",
      categorie: categoryA.id,
      statut: "all",
    };
    const overview = await getReportOverview(admin, filters);
    const exported = await getReportExport(admin, filters);

    expect(exported.rows).toHaveLength(2);
    expect(exported.filename).toMatch(/^sigsir-rapports-debut_\d{4}-\d{2}-\d{2}\.csv$/);

    const totals = computeReportTotals(exported.rows);
    expect(totals).toEqual({
      count: 2,
      fineAmount: overview.metrics.totalFines,
      collectedAmount: overview.metrics.totalCollected,
      outstandingAmount: overview.metrics.totalOutstanding,
    });

    const csv = buildReportCsv(exported.rows);
    expect(csv.startsWith(REPORT_CSV_BOM)).toBe(true);
    expect(csv).toContain("TOTAL — 2 infractions");
    expect(csv).toContain(partialViolation.referenceNumber);
    expect(csv).toContain(paidViolation.referenceNumber);
    expect(csv).toContain(categoryA.name);
    expect(csv).not.toContain(categoryB.name);
  });

  it("exporte les infractions annulées avec des montants nuls", async () => {
    const filters: ReportFilters = {
      du: "",
      au: "",
      categorie: categoryB.id,
      statut: "all",
    };
    const overview = await getReportOverview(admin, filters);
    const exported = await getReportExport(admin, filters);

    expect(exported.rows).toHaveLength(3);

    const cancelledRow = exported.rows.find(
      (row) => row.referenceNumber === cancelledViolation.referenceNumber,
    );
    expect(cancelledRow).toBeDefined();
    expect(cancelledRow?.statusLabel).toBe("Annulée");
    expect(cancelledRow?.fineAmount).toBe("0.00");
    expect(cancelledRow?.collectedAmount).toBe("0.00");
    expect(cancelledRow?.outstandingAmount).toBe("0.00");

    expect(computeReportTotals(exported.rows)).toEqual({
      count: 3,
      fineAmount: overview.metrics.totalFines,
      collectedAmount: overview.metrics.totalCollected,
      outstandingAmount: overview.metrics.totalOutstanding,
    });
    expect(overview.metrics.totalFines).toBe("100.00");
  });

  it("limite l'export aux enregistrements de la période filtrée", async () => {
    const filters: ReportFilters = {
      du: "2024-01-01",
      au: "2024-01-31",
      categorie: categoryA.id,
      statut: "all",
    };
    const exported = await getReportExport(admin, filters);

    expect(exported.rows).toHaveLength(2);
    expect(
      exported.rows.every(
        (row) => row.violationDate >= "2024-01-01" && row.violationDate <= "2024-01-31",
      ),
    ).toBe(true);
  });

  it("réserve les rapports aux administrateurs", async () => {
    expect(hasPermission("OFFICER", PERMISSIONS.REPORTS_READ)).toBe(false);

    await expect(
      getReportOverview(officer, {
        du: "",
        au: "",
        categorie: "all",
        statut: "all",
      }),
    ).rejects.toBeInstanceOf(AuthorizationError);

    await expect(
      getReportExport(driverActor, {
        du: "",
        au: "",
        categorie: "all",
        statut: "all",
      }),
    ).rejects.toBeInstanceOf(AuthorizationError);

    await expect(
      getReportFilterOptions(officer),
    ).rejects.toBeInstanceOf(AuthorizationError);
  });
});
