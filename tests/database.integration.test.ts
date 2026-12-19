import "dotenv/config";

import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@/generated/prisma/client";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
const hasTestDatabase = Boolean(testDatabaseUrl);

describe.skipIf(!hasTestDatabase)(
  "relations critiques PostgreSQL",
  () => {
    const suffix = randomUUID().slice(0, 8);
    const prisma = new PrismaClient({
      adapter: new PrismaPg({
        connectionString: testDatabaseUrl!,
        application_name: "sigsir-integration-test",
        max: 2,
      }),
    });

    const ids = {
      officer: `test-officer-${suffix}`,
      driver: `test-driver-${suffix}`,
      vehicle: `test-vehicle-${suffix}`,
      category: `test-category-${suffix}`,
      violation: `test-violation-${suffix}`,
    };

    beforeAll(async () => {
      await prisma.$connect();
    });

    afterAll(async () => {
      await prisma.payment.deleteMany({
        where: { violationId: ids.violation },
      });
      await prisma.violation.deleteMany({ where: { id: ids.violation } });
      await prisma.vehicle.deleteMany({ where: { id: ids.vehicle } });
      await prisma.driver.deleteMany({ where: { id: ids.driver } });
      await prisma.violationCategory.deleteMany({
        where: { id: ids.category },
      });
      await prisma.user.deleteMany({ where: { id: ids.officer } });
      await prisma.$disconnect();
    });

    it("conserve le tarif historique après modification de la catégorie", async () => {
      await prisma.user.create({
        data: {
          id: ids.officer,
          name: "Agent Test",
          firstName: "Agent",
          lastName: "Test",
          email: `officer-${suffix}@sigsir.test`,
          role: "OFFICER",
          isActive: true,
        },
      });

      await prisma.driver.create({
        data: {
          id: ids.driver,
          driverLicenseNumber: `TEST-${suffix}`,
          phone: "+243 00 000 00 00",
        },
      });

      await prisma.vehicle.create({
        data: {
          id: ids.vehicle,
          registrationNumber: `TEST-${suffix}`,
          make: "Test",
          model: "Relation",
          color: "Bleu",
          legacyDriverId: ids.driver,
        },
      });

      await prisma.violationCategory.create({
        data: {
          id: ids.category,
          name: `Catégorie test ${suffix}`,
          fineAmount: "100.00",
        },
      });

      await prisma.violation.create({
        data: {
          id: ids.violation,
          referenceNumber: `TEST-${suffix}`,
          driverId: ids.driver,
          vehicleId: ids.vehicle,
          categoryId: ids.category,
          officerId: ids.officer,
          violationDate: new Date("2026-01-15T10:00:00.000Z"),
          location: "Lubumbashi",
          fineAmountSnapshot: "100.00",
        },
      });

      await prisma.violationCategory.update({
        where: { id: ids.category },
        data: { fineAmount: "250.00" },
      });

      const violation = await prisma.violation.findUniqueOrThrow({
        where: { id: ids.violation },
      });

      expect(violation.fineAmountSnapshot.toFixed(2)).toBe("100.00");
    });

    it("refuse un numéro de permis déjà utilisé", async () => {
      await expect(
        prisma.driver.create({
          data: {
            driverLicenseNumber: `TEST-${suffix}`,
            phone: "+243 00 000 00 01",
          },
        }),
      ).rejects.toMatchObject({ code: "P2002" });
    });

    it("refuse la suppression d'un conducteur lié à une infraction", async () => {
      await expect(
        prisma.driver.delete({ where: { id: ids.driver } }),
      ).rejects.toMatchObject({ code: "P2003" });
    });
  },
);
