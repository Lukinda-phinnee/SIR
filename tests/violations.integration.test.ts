import "dotenv/config";

import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/audit", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/audit")>();
  return {
    ...actual,
    recordActivityInTransaction: vi.fn(actual.recordActivityInTransaction),
  };
});

import { prisma } from "@/lib/db/prisma";
import {
  AuthorizationError,
  BusinessRuleError,
} from "@/lib/errors";
import { getCurrentLocalDateTime } from "@/lib/date-time";
import type { Actor } from "@/types/domain";
import {
  cancelViolation,
  disputeViolation,
  isAllowedViolationTransition,
  registerViolation,
  resolveViolationDispute,
  updateViolationDetails,
} from "@/features/violations/violation.service";
import { recordActivityInTransaction } from "@/lib/audit";

const hasTestDatabase = Boolean(process.env.TEST_DATABASE_URL);

describe.skipIf(!hasTestDatabase)(
  "enregistrement et cycle de vie des infractions",
  () => {
    const suffix = randomUUID().slice(0, 8).toUpperCase();
    const actorIds: string[] = [];

    let admin: Actor;
    let officer: Actor;
    let officerTwo: Actor;
    let financeAccount: Actor;
    let category: { id: string };
    let inactiveCategory: { id: string };
    let driver: { id: string };
    let otherDriver: { id: string };
    let vehicle: { id: string; registrationNumber: string };
    let vehicleTwo: { id: string };

    const localNow = getCurrentLocalDateTime(new Date(Date.now() - 3_600_000));

    function makeInput(overrides: Record<string, unknown> = {}) {
      return {
        vehicleId: vehicle.id,
        categoryId: category.id,
        idempotencyKey: randomUUID(),
        date: localNow.date,
        time: localNow.time,
        driverId: driver.id,
        location: "Avenue Lumumba, Lubumbashi",
        description: "Constat de test intégration.",
        confirmed: "true",
        ...overrides,
      } as {
        vehicleId: string;
        categoryId: string;
        idempotencyKey: string;
        date: string;
        time: string;
        driverId: string;
        location: string;
        description: string;
        confirmed: "true";
      };
    }

    async function createActor(role: "ADMIN" | "OFFICER" | "FINANCE", label: string) {
      const id = `viol-${role.toLowerCase()}-${suffix}-${label}`;
      await prisma.user.create({
        data: {
          id,
          name: `${label} ${role}`,
          firstName: label,
          lastName: `Test${suffix}`,
          email: `${id.toLowerCase()}@sigsir.test`,
          role,
          isActive: true,
        },
      });
      actorIds.push(id);
      return {
        id,
        firstName: label,
        lastName: `Test${suffix}`,
        email: `${id.toLowerCase()}@sigsir.test`,
        role,
        isActive: true,
      } as Actor;
    }

    beforeAll(async () => {
      await prisma.$connect();
      admin = await createActor("ADMIN", "Admin");
      officer = await createActor("OFFICER", "Agent");
      officerTwo = await createActor("OFFICER", "AgentDeux");
      financeAccount = await createActor("FINANCE", "Finance");

      driver = await prisma.driver.create({
        data: {
          id: `viol-driver-${suffix}`,
          firstName: "Amina",
          lastName: `Infraction${suffix}`,
          driverLicenseNumber: `VIO-${suffix}`,
          phone: "+243 81 000 11 22",
        },
        select: { id: true },
      });
      otherDriver = await prisma.driver.create({
        data: {
          id: `viol-driver-two-${suffix}`,
          firstName: "Benoit",
          lastName: `Autre${suffix}`,
          driverLicenseNumber: `VIO2-${suffix}`,
          phone: "+243 81 000 22 33",
        },
        select: { id: true },
      });

      vehicle = await prisma.vehicle.create({
        data: {
          id: `viol-vehicle-${suffix}`,
          registrationNumber: `VIO ${suffix}`,
          make: "Toyota",
          model: "Corolla",
          color: "Gris",
          vehicleType: "CAR",
          ownerName: "Test Owner",
          ownerPhone: "+243 81 000 00 00",
        },
        select: { id: true, registrationNumber: true },
      });

      vehicleTwo = await prisma.vehicle.create({
        data: {
          id: `viol-vehicle-two-${suffix}`,
          registrationNumber: `VI2 ${suffix}`,
          make: "Honda",
          model: "Civic",
          color: "Blanc",
          vehicleType: "CAR",
          ownerName: "Test Owner",
          ownerPhone: "+243 81 000 00 00",
        },
        select: { id: true },
      });

      category = await prisma.violationCategory.create({
        data: {
          name: `Catégorie infractions ${suffix}`,
          description: "Catégorie de test",
          fineAmount: "135.00",
        },
        select: { id: true },
      });

      inactiveCategory = await prisma.violationCategory.create({
        data: {
          name: `Catégorie inactive ${suffix}`,
          fineAmount: "50.00",
          isActive: false,
        },
        select: { id: true },
      });
    });

    afterAll(async () => {
      const violations = await prisma.violation.findMany({
        where: {
          OR: [
            { driverId: driver.id },
            { vehicleId: { in: [vehicle.id, vehicleTwo.id] } },
            { categoryId: { in: [category.id, inactiveCategory.id] } },
          ],
        },
        select: { id: true },
      });
      const violationIds = violations.map((violation) => violation.id);

      await prisma.payment.deleteMany({
        where: { violationId: { in: violationIds } },
      });
      await prisma.violation.deleteMany({ where: { id: { in: violationIds } } });
      await prisma.vehicle.deleteMany({
        where: { id: { in: [vehicle.id, vehicleTwo.id] } },
      });
      await prisma.driver.deleteMany({ where: { id: driver.id } });
      await prisma.driver.deleteMany({ where: { id: otherDriver.id } });
      await prisma.violationCategory.deleteMany({
        where: { id: { in: [category.id, inactiveCategory.id] } },
      });
      await prisma.activityLog.deleteMany({
        where: { userId: { in: actorIds } },
      });
      await prisma.user.deleteMany({ where: { id: { in: actorIds } } });
      await prisma.$disconnect();
    });

    it("enregistre une infraction avec snapshot, agent et relations serveur", async () => {
      const input = makeInput();
      const result = await registerViolation(officer, input);
      expect(result.created).toBe(true);

      const violation = await prisma.violation.findUniqueOrThrow({
        where: { id: result.id },
        include: {
          driver: true,
          vehicle: true,
          category: true,
          officer: true,
        },
      });

      expect(violation.referenceNumber).toMatch(/^INF-\d{4}-[0-9A-F]{10}$/);
      expect(violation.officerId).toBe(officer.id);
      expect(violation.driverId).toBe(driver.id);
      expect(violation.vehicleId).toBe(vehicle.id);
      expect(violation.fineAmountSnapshot.toFixed(2)).toBe("135.00");
      expect(violation.status).toBe("PENDING");

      const audit = await prisma.activityLog.findFirst({
        where: {
          action: "VIOLATION_CREATED",
          entityId: result.id,
          userId: officer.id,
        },
      });
      expect(audit).not.toBeNull();
    });

    it("prévient les doublons avec la clé d'idempotence", async () => {
      const input = makeInput();
      const first = await registerViolation(officer, input);
      const second = await registerViolation(officer, input);

      expect(second.id).toBe(first.id);
      expect(second.created).toBe(false);
      expect(
        await prisma.violation.count({
          where: { idempotencyKey: input.idempotencyKey },
        }),
      ).toBe(1);
    });

    it("prend le conducteur sélectionné indépendamment du véhicule et garde le tarif serveur", async () => {
      const input = {
        ...makeInput(),
        fineAmount: "1.00",
        driverId: otherDriver.id,
      } as ReturnType<typeof makeInput>;

      const result = await registerViolation(officer, input);
      const violation = await prisma.violation.findUniqueOrThrow({
        where: { id: result.id },
      });

      expect(violation.fineAmountSnapshot.toFixed(2)).toBe("135.00");
      expect(violation.driverId).toBe(otherDriver.id);
    });

    it("refuse un véhicule inexistant et une catégorie inactive", async () => {
      await expect(
        registerViolation(
          officer,
          makeInput({ vehicleId: "vehicle-inexistant" }),
        ),
      ).rejects.toBeInstanceOf(BusinessRuleError);

      await expect(
        registerViolation(
          officer,
          makeInput({ categoryId: inactiveCategory.id }),
        ),
      ).rejects.toBeInstanceOf(BusinessRuleError);
    });

    it("interdit à Finance d'enregistrer une infraction", async () => {
      await expect(
        registerViolation(financeAccount, makeInput()),
      ).rejects.toBeInstanceOf(AuthorizationError);
    });

    it("applique une transition de statut valide et refuse PAID en édition", async () => {
      const created = await registerViolation(officer, makeInput());

      await expect(
        cancelViolation(officer, created.id, "Motif de test interdit."),
      ).rejects.toBeInstanceOf(AuthorizationError);

      await disputeViolation(
        admin,
        created.id,
        "Contestation de test avec justificatif.",
      );
      let violation = await prisma.violation.findUniqueOrThrow({
        where: { id: created.id },
      });
      expect(violation.status).toBe("DISPUTED");
      expect(violation.disputeReason).toContain("Contestation");

      await resolveViolationDispute(
        admin,
        created.id,
        "Justificatif examiné et contestation close.",
      );
      violation = await prisma.violation.findUniqueOrThrow({
        where: { id: created.id },
      });
      expect(violation.status).toBe("PENDING");

      await cancelViolation(
        admin,
        created.id,
        "Annulation administrative de test.",
      );
      violation = await prisma.violation.findUniqueOrThrow({
        where: { id: created.id },
      });
      expect(violation.status).toBe("CANCELLED");
      expect(violation.cancellationReason).toContain("Annulation");

      expect(isAllowedViolationTransition("PENDING", "PAID")).toBe(false);
      await expect(
        cancelViolation(
          admin,
          created.id,
          "Deuxième annulation qui doit échouer.",
        ),
      ).rejects.toBeInstanceOf(BusinessRuleError);
      await expect(
        updateViolationDetails(admin, created.id, {
          violationId: created.id,
          date: localNow.date,
          time: localNow.time,
          location: "Nouveau lieu interdit",
          description: null,
        }),
      ).rejects.toBeInstanceOf(BusinessRuleError);
    });

    it("permet à un agent de modifier sa propre infraction sans changer le snapshot", async () => {
      const created = await registerViolation(officer, makeInput());
      const before = await prisma.violation.findUniqueOrThrow({
        where: { id: created.id },
      });

      await updateViolationDetails(officer, created.id, {
        violationId: created.id,
        date: localNow.date,
        time: localNow.time,
        location: "Lieu corrigé par l'agent",
        description: "Observation corrigée.",
      });

      const after = await prisma.violation.findUniqueOrThrow({
        where: { id: created.id },
      });
      expect(after.location).toBe("Lieu corrigé par l'agent");
      expect(after.fineAmountSnapshot.toFixed(2)).toBe("135.00");
      expect(after.categoryId).toBe(before.categoryId);
      expect(after.vehicleId).toBe(before.vehicleId);
      expect(
        await prisma.activityLog.count({
          where: {
            action: "VIOLATION_UPDATED",
            entityId: created.id,
            userId: officer.id,
          },
        }),
      ).toBe(1);
    });

    it("interdit la modification d'une infraction enregistrée par un autre agent", async () => {
      const created = await registerViolation(officerTwo, makeInput());

      await expect(
        updateViolationDetails(officer, created.id, {
          violationId: created.id,
          date: localNow.date,
          time: localNow.time,
          location: "Tentative non autorisée",
          description: null,
        }),
      ).rejects.toBeInstanceOf(BusinessRuleError);

      await updateViolationDetails(admin, created.id, {
        violationId: created.id,
        date: localNow.date,
        time: localNow.time,
        location: "Correction administrative",
        description: null,
      });
    });

    it("annule toute la transaction quand l'audit échoue", async () => {
      const input = makeInput();
      vi.mocked(recordActivityInTransaction).mockRejectedValueOnce(
        new Error("Simulation d'échec du journal d'audit"),
      );

      await expect(
        registerViolation(officer, input),
      ).rejects.toThrow("journal d'audit");

      expect(
        await prisma.violation.count({
          where: { idempotencyKey: input.idempotencyKey },
        }),
      ).toBe(0);
    });
  },
);
