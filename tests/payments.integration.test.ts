import "dotenv/config";

import { randomUUID } from "node:crypto";
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";

vi.mock("@/lib/audit", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/audit")>();
  return {
    ...actual,
    recordActivityInTransaction: vi.fn(actual.recordActivityInTransaction),
  };
});

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  AuthorizationError,
  BusinessRuleError,
} from "@/lib/errors";
import type { Actor, ViolationStatus } from "@/types/domain";
import {
  getPaymentDetails,
  getPaymentRegistrationPreview,
  listPayments,
  refundPayment,
  registerPayment,
} from "@/features/payments/payment.service";
import type {
  PaymentCreateInput,
  PaymentRefundInput,
} from "@/features/payments/payment.validation";
import { paymentCreateSchema } from "@/features/payments/payment.validation";
import { getDriverPortalData } from "@/features/drivers/driver-portal.service";
import { recordActivityInTransaction } from "@/lib/audit";
import { paymentListQuerySchema } from "@/features/payments/payment.validation";

const hasTestDatabase = Boolean(process.env.TEST_DATABASE_URL);

describe.skipIf(!hasTestDatabase)(
  "gestion des paiements et remboursements",
  () => {
    const suffix = randomUUID().slice(0, 8).toUpperCase();
    const actorIds: string[] = [];
    const violationIds: string[] = [];

    let admin: Actor;
    let officer: Actor;
    let officerTwo: Actor;
    let driverActor: Actor;
    let category: { id: string };
    let driver: { id: string };
    let vehicle: { id: string; registrationNumber: string };
    let otherDriver: { id: string };
    let otherVehicle: { id: string };
    let violationCounter = 0;

    async function createActor(
      role: "ADMIN" | "OFFICER" | "DRIVER",
      label: string,
    ): Promise<Actor> {
      const id = `pay-${role.toLowerCase()}-${suffix}-${label}`;
      await prisma.user.create({
        data: {
          id,
          name: `${label} ${role}`,
          firstName: label,
          lastName: `Paiement${suffix}`,
          email: `${id.toLowerCase()}@sigsir.test`,
          role,
          isActive: true,
        },
      });
      actorIds.push(id);
      return {
        id,
        firstName: label,
        lastName: `Paiement${suffix}`,
        email: `${id.toLowerCase()}@sigsir.test`,
        role,
        isActive: true,
        driverId: null,
      };
    }

    async function createViolation(options?: {
      fine?: string;
      status?: ViolationStatus;
      driverId?: string;
      vehicleId?: string;
    }) {
      violationCounter += 1;
      const id = `pay-vio-${suffix}-${violationCounter}`;
      const referenceNumber = `INF-PAY-${suffix}-${String(
        violationCounter,
      ).padStart(4, "0")}`;
      await prisma.violation.create({
        data: {
          id,
          referenceNumber,
          driverId: options?.driverId ?? driver.id,
          vehicleId: options?.vehicleId ?? vehicle.id,
          categoryId: category.id,
          officerId: officer.id,
          violationDate: new Date(),
          location: "Avenue Kasavubu, Lubumbashi",
          description: "Infraction de test paiement.",
          fineAmountSnapshot: new Prisma.Decimal(options?.fine ?? "100.00"),
          status: options?.status ?? "PENDING",
        },
      });
      violationIds.push(id);
      return { id, referenceNumber };
    }

    function paymentInput(
      violationReference: string,
      amount: string,
      overrides: Partial<PaymentCreateInput> = {},
    ): PaymentCreateInput {
      return {
        violationReference,
        amount,
        paymentMethod: "CASH",
        notes: null,
        idempotencyKey: randomUUID(),
        confirmed: "true",
        ...overrides,
      };
    }

    function refundInput(
      paymentId: string,
      overrides: Partial<PaymentRefundInput> = {},
    ): PaymentRefundInput {
      return {
        paymentId,
        reason: "Remboursement administratif de test.",
        idempotencyKey: randomUUID(),
        confirmed: "true",
        ...overrides,
      };
    }

    beforeAll(async () => {
      await prisma.$connect();
      admin = await createActor("ADMIN", "Admin");
      officer = await createActor("OFFICER", "Agent");
      officerTwo = await createActor("OFFICER", "AgentDeux");
      driverActor = await createActor("DRIVER", "Conducteur");

      driver = await prisma.driver.create({
        data: {
          id: `pay-driver-${suffix}`,
          userId: driverActor.id,
          firstName: "Amina",
          lastName: `Paiement${suffix}`,
          driverLicenseNumber: `PAY-${suffix}`,
          phone: "+243 81 111 22 33",
        },
        select: { id: true },
      });
      driverActor = { ...driverActor, driverId: driver.id };

      otherDriver = await prisma.driver.create({
        data: {
          id: `pay-other-driver-${suffix}`,
          firstName: "Autre",
          lastName: "Conducteur",
          driverLicenseNumber: `PAY-OTHER-${suffix}`,
          phone: "+243 81 444 55 66",
        },
        select: { id: true },
      });

      vehicle = await prisma.vehicle.create({
        data: {
          id: `pay-vehicle-${suffix}`,
          registrationNumber: `PAY ${suffix}`,
          make: "Toyota",
          model: "Corolla",
          color: "Gris",
          vehicleType: "CAR",
          driverId: driver.id,
        },
        select: { id: true, registrationNumber: true },
      });

      otherVehicle = await prisma.vehicle.create({
        data: {
          id: `pay-other-vehicle-${suffix}`,
          registrationNumber: `PA2 ${suffix}`,
          make: "Honda",
          model: "Civic",
          color: "Blanc",
          vehicleType: "CAR",
          driverId: otherDriver.id,
        },
        select: { id: true },
      });

      category = await prisma.violationCategory.create({
        data: {
          name: `Catégorie paiement ${suffix}`,
          fineAmount: "100.00",
        },
        select: { id: true },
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
      await prisma.activityLog.deleteMany({
        where: {
          OR: [
            { userId: { in: actorIds } },
            { entityId: { in: violationIds } },
            { entityId: { in: paymentIds } },
          ],
        },
      });
      await prisma.violation.deleteMany({
        where: { id: { in: violationIds } },
      });
      await prisma.vehicle.deleteMany({
        where: { id: { in: [vehicle.id, otherVehicle.id] } },
      });
      await prisma.driver.deleteMany({
        where: { id: { in: [driver.id, otherDriver.id] } },
      });
      await prisma.violationCategory.deleteMany({
        where: { id: category.id },
      });
      await prisma.user.deleteMany({ where: { id: { in: actorIds } } });
      await prisma.$disconnect();
    });

    it("enregistre un paiement intégral, génère la référence et passe l'infraction à PAID", async () => {
      const violation = await createViolation();
      const input = paymentInput(violation.referenceNumber, "100.00");

      const result = await registerPayment(officer, input);
      expect(result.created).toBe(true);
      expect(result.violationId).toBe(violation.id);

      const payment = await prisma.payment.findUniqueOrThrow({
        where: { id: result.id },
        include: { violation: true },
      });
      expect(payment.paymentReference).toMatch(/^PAY-\d{4}-[0-9A-F]{10}$/);
      expect(payment.amount.toFixed(2)).toBe("100.00");
      expect(payment.status).toBe("COMPLETED");
      expect(payment.recordedById).toBe(officer.id);
      expect(payment.violation.status).toBe("PAID");

      const detail = await getPaymentDetails(admin, result.id);
      expect(detail?.outstandingAmount).toBe("0.00");
      expect(detail?.paidAmount).toBe("100.00");

      const audit = await prisma.activityLog.findFirst({
        where: {
          action: "PAYMENT_CREATED",
          entityId: result.id,
          userId: officer.id,
        },
      });
      expect(audit).not.toBeNull();
    });

    it("accepte des paiements partiels et ne passe à PAID qu'au solde nul", async () => {
      const violation = await createViolation();

      const first = await registerPayment(
        officer,
        paymentInput(violation.referenceNumber, "40.00"),
      );
      let stored = await prisma.violation.findUniqueOrThrow({
        where: { id: violation.id },
      });
      expect(stored.status).toBe("PENDING");

      let preview = await getPaymentRegistrationPreview(
        admin,
        violation.referenceNumber,
      );
      expect(preview.paidAmount).toBe("40.00");
      expect(preview.outstandingAmount).toBe("60.00");
      expect(preview.canPay).toBe(true);

      await registerPayment(
        officer,
        paymentInput(violation.referenceNumber, "60.00"),
      );
      stored = await prisma.violation.findUniqueOrThrow({
        where: { id: violation.id },
      });
      expect(stored.status).toBe("PAID");

      preview = await getPaymentRegistrationPreview(
        admin,
        violation.referenceNumber,
      );
      expect(preview.outstandingAmount).toBe("0.00");
      expect(preview.canPay).toBe(false);
      expect(
        await prisma.payment.count({ where: { violationId: violation.id } }),
      ).toBe(2);
      expect(
        await prisma.activityLog.count({
          where: {
            action: "PAYMENT_CREATED",
            entityId: first.id,
          },
        }),
      ).toBe(1);
    });

    it("refuse un montant nul, négatif ou dépassant le solde", async () => {
      const violation = await createViolation();

      expect(
        paymentCreateSchema.safeParse(
          paymentInput(violation.referenceNumber, "0"),
        ).success,
      ).toBe(false);
      expect(
        paymentCreateSchema.safeParse(
          paymentInput(violation.referenceNumber, "-5.00"),
        ).success,
      ).toBe(false);
      expect(
        paymentCreateSchema.safeParse(
          paymentInput(violation.referenceNumber, "10.999"),
        ).success,
      ).toBe(false);

      await expect(
        registerPayment(
          officer,
          paymentInput(violation.referenceNumber, "-1.00"),
        ),
      ).rejects.toBeInstanceOf(BusinessRuleError);

      await expect(
        registerPayment(
          officer,
          paymentInput(violation.referenceNumber, "100.01"),
        ),
      ).rejects.toBeInstanceOf(BusinessRuleError);

      expect(
        await prisma.payment.count({ where: { violationId: violation.id } }),
      ).toBe(0);
    });

    it("refuse une infraction annulée ou contestée sans modifier son statut", async () => {
      const cancelled = await createViolation({ status: "CANCELLED" });
      const disputed = await createViolation({ status: "DISPUTED" });

      await expect(
        registerPayment(
          officer,
          paymentInput(cancelled.referenceNumber, "10.00"),
        ),
      ).rejects.toBeInstanceOf(BusinessRuleError);

      await expect(
        registerPayment(
          officer,
          paymentInput(disputed.referenceNumber, "10.00"),
        ),
      ).rejects.toThrow(/contestée/i);

      expect(
        (await prisma.violation.findUniqueOrThrow({
          where: { id: cancelled.id },
        })).status,
      ).toBe("CANCELLED");
      expect(
        (await prisma.violation.findUniqueOrThrow({
          where: { id: disputed.id },
        })).status,
      ).toBe("DISPUTED");
    });

    it("renvoie le paiement existant pour une clé d'idempotence déjà utilisée", async () => {
      const violation = await createViolation();
      const input = paymentInput(violation.referenceNumber, "25.00");

      const first = await registerPayment(officer, input);
      const second = await registerPayment(officer, input);

      expect(second.id).toBe(first.id);
      expect(second.created).toBe(false);
      expect(
        await prisma.payment.count({
          where: { idempotencyKey: input.idempotencyKey },
        }),
      ).toBe(1);
    });

    it("sérialise deux paiements concurrents et empêche le surpaiement", async () => {
      const violation = await createViolation();

      const results = await Promise.allSettled([
        registerPayment(
          officer,
          paymentInput(violation.referenceNumber, "80.00"),
        ),
        registerPayment(
          officerTwo,
          paymentInput(violation.referenceNumber, "80.00"),
        ),
      ]);

      const fulfilled = results.filter(
        (result) => result.status === "fulfilled",
      );
      const rejected = results.filter(
        (result) => result.status === "rejected",
      );

      expect(fulfilled).toHaveLength(1);
      expect(rejected).toHaveLength(1);
      if (rejected[0]?.status === "rejected") {
        expect(rejected[0].reason).toBeInstanceOf(BusinessRuleError);
      }

      const preview = await getPaymentRegistrationPreview(
        admin,
        violation.referenceNumber,
      );
      expect(preview.paidAmount).toBe("80.00");
      expect(preview.outstandingAmount).toBe("20.00");
      expect(
        await prisma.payment.count({ where: { violationId: violation.id } }),
      ).toBe(1);

      const stored = await prisma.violation.findUniqueOrThrow({
        where: { id: violation.id },
      });
      expect(stored.status).toBe("PENDING");
    });

    it("applique une précision décimale exacte sur plusieurs paiements", async () => {
      const violation = await createViolation();

      for (const amount of ["33.33", "33.33", "33.34"]) {
        await registerPayment(
          officer,
          paymentInput(violation.referenceNumber, amount),
        );
      }

      const payments = await prisma.payment.findMany({
        where: { violationId: violation.id },
      });
      const total = payments.reduce(
        (sum, payment) => sum.plus(payment.amount),
        new Prisma.Decimal(0),
      );

      expect(total.toFixed(2)).toBe("100.00");
      expect(
        (await prisma.violation.findUniqueOrThrow({
          where: { id: violation.id },
        })).status,
      ).toBe("PAID");
    });

    it("protège la référence de paiement par une contrainte unique PostgreSQL", async () => {
      const violation = await createViolation();
      const result = await registerPayment(
        officer,
        paymentInput(violation.referenceNumber, "10.00"),
      );
      const existing = await prisma.payment.findUniqueOrThrow({
        where: { id: result.id },
      });

      await expect(
        prisma.payment.create({
          data: {
            violationId: violation.id,
            amount: new Prisma.Decimal("1.00"),
            paymentReference: existing.paymentReference,
            paymentMethod: "CASH",
            status: "COMPLETED",
            recordedById: officer.id,
            idempotencyKey: randomUUID(),
          },
        }),
      ).rejects.toMatchObject({ code: "P2002" });
    });

    it("interdit au rôle DRIVER l'accès au registre et l'enregistrement", async () => {
      const violation = await createViolation();

      await expect(
        registerPayment(
          driverActor,
          paymentInput(violation.referenceNumber, "10.00"),
        ),
      ).rejects.toBeInstanceOf(AuthorizationError);

      await expect(
        listPayments(driverActor, paymentListQuerySchema.parse({})),
      ).rejects.toBeInstanceOf(AuthorizationError);

      await expect(
        refundPayment(driverActor, refundInput("payment-inexistant")),
      ).rejects.toBeInstanceOf(AuthorizationError);
    });

    it("limite le portail conducteur aux infractions de son propre dossier", async () => {
      const own = await createViolation();
      const other = await createViolation({
        driverId: otherDriver.id,
        vehicleId: otherVehicle.id,
      });

      const portal = await getDriverPortalData(driverActor);
      expect(portal).not.toBeNull();
      const references = portal?.violations.map(
        (violation) => violation.referenceNumber,
      );
      expect(references).toContain(own.referenceNumber);
      expect(references).not.toContain(other.referenceNumber);
    });

    it("filtre le registre par référence, méthode, statut et recherche conducteur", async () => {
      const violation = await createViolation();
      const created = await registerPayment(
        officer,
        paymentInput(violation.referenceNumber, "20.00", {
          paymentMethod: "MOBILE_MONEY",
          notes: "Référence opérateur TEST-001",
        }),
      );
      const stored = await prisma.payment.findUniqueOrThrow({
        where: { id: created.id },
      });

      const byReference = await listPayments(
        admin,
        paymentListQuerySchema.parse({ q: stored.paymentReference }),
      );
      expect(byReference.items.map((item) => item.id)).toContain(created.id);

      const byViolation = await listPayments(
        admin,
        paymentListQuerySchema.parse({ q: violation.referenceNumber }),
      );
      expect(byViolation.items.map((item) => item.id)).toContain(created.id);

      const byDriver = await listPayments(
        admin,
        paymentListQuerySchema.parse({ q: `Paiement${suffix}` }),
      );
      expect(byDriver.items.map((item) => item.id)).toContain(created.id);

      const byMethod = await listPayments(
        admin,
        paymentListQuerySchema.parse({
          q: stored.paymentReference,
          methode: "MOBILE_MONEY",
        }),
      );
      expect(byMethod.total).toBe(1);

      const wrongMethod = await listPayments(
        admin,
        paymentListQuerySchema.parse({
          q: stored.paymentReference,
          methode: "CASH",
        }),
      );
      expect(wrongMethod.total).toBe(0);
    });

    it("rembourse un paiement total, restaure le solde et conserve l'original", async () => {
      const violation = await createViolation();
      const created = await registerPayment(
        officer,
        paymentInput(violation.referenceNumber, "100.00"),
      );
      const before = await prisma.payment.findUniqueOrThrow({
        where: { id: created.id },
      });
      const refund = refundInput(created.id);

      const first = await refundPayment(admin, refund);
      expect(first.created).toBe(true);

      const payment = await prisma.payment.findUniqueOrThrow({
        where: { id: created.id },
      });
      expect(payment.amount.toFixed(2)).toBe(before.amount.toFixed(2));
      expect(payment.status).toBe("REFUNDED");
      expect(
        (await prisma.violation.findUniqueOrThrow({
          where: { id: violation.id },
        })).status,
      ).toBe("PENDING");

      const storedRefund = await prisma.paymentRefund.findUniqueOrThrow({
        where: { id: first.id },
      });
      expect(storedRefund.refundReference).toMatch(/^REF-\d{4}-[0-9A-F]{10}$/);
      expect(storedRefund.amount.toFixed(2)).toBe("100.00");
      expect(storedRefund.authorizedById).toBe(admin.id);

      const detail = await getPaymentDetails(admin, created.id);
      expect(detail?.outstandingAmount).toBe("100.00");
      expect(detail?.refund?.reference).toBe(storedRefund.refundReference);

      const second = await refundPayment(admin, refund);
      expect(second.created).toBe(false);
      expect(second.id).toBe(first.id);
      expect(
        await prisma.paymentRefund.count({
          where: { paymentId: created.id },
        }),
      ).toBe(1);

      const audit = await prisma.activityLog.findFirst({
        where: {
          action: "PAYMENT_REFUNDED",
          entityId: created.id,
          userId: admin.id,
        },
      });
      expect(audit).not.toBeNull();

      await registerPayment(
        officer,
        paymentInput(violation.referenceNumber, "100.00"),
      );
      expect(
        (await prisma.violation.findUniqueOrThrow({
          where: { id: violation.id },
        })).status,
      ).toBe("PAID");
      expect(
        await prisma.payment.count({ where: { violationId: violation.id } }),
      ).toBe(2);
    });

    it("refuse un remboursement par un agent et un second remboursement distinct", async () => {
      const violation = await createViolation();
      const created = await registerPayment(
        officer,
        paymentInput(violation.referenceNumber, "30.00"),
      );

      await expect(
        refundPayment(officer, refundInput(created.id)),
      ).rejects.toBeInstanceOf(AuthorizationError);

      await refundPayment(admin, refundInput(created.id));
      await expect(
        refundPayment(admin, refundInput(created.id)),
      ).rejects.toThrow(/déjà fait l'objet/i);
    });

    it("annule le paiement si le journal d'audit échoue", async () => {
      const violation = await createViolation();
      const input = paymentInput(violation.referenceNumber, "15.00");

      vi.mocked(recordActivityInTransaction).mockRejectedValueOnce(
        new Error("Simulation d'échec du journal d'audit paiement"),
      );

      await expect(registerPayment(officer, input)).rejects.toThrow(
        /journal d'audit/i,
      );

      expect(
        await prisma.payment.count({
          where: { idempotencyKey: input.idempotencyKey },
        }),
      ).toBe(0);
      expect(
        (await prisma.violation.findUniqueOrThrow({
          where: { id: violation.id },
        })).status,
      ).toBe("PENDING");
    });

    it("annule le remboursement si le journal d'audit échoue", async () => {
      const violation = await createViolation();
      const created = await registerPayment(
        officer,
        paymentInput(violation.referenceNumber, "40.00"),
      );

      vi.mocked(recordActivityInTransaction).mockRejectedValueOnce(
        new Error("Simulation d'échec du journal d'audit remboursement"),
      );

      await expect(
        refundPayment(admin, refundInput(created.id)),
      ).rejects.toThrow(/journal d'audit/i);

      const payment = await prisma.payment.findUniqueOrThrow({
        where: { id: created.id },
      });
      expect(payment.status).toBe("COMPLETED");
      expect(
        await prisma.paymentRefund.count({
          where: { paymentId: created.id },
        }),
      ).toBe(0);
      expect(
        (await prisma.violation.findUniqueOrThrow({
          where: { id: violation.id },
        })).status,
      ).toBe("PENDING");
    });
  },
);
