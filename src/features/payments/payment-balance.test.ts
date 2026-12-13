import { describe, expect, it } from "vitest";

import { Prisma } from "@/generated/prisma/client";
import {
  calculatePaymentBalance,
  deriveViolationStatus,
} from "@/features/payments/payment-balance";
import {
  generatePaymentReference,
  generateRefundReference,
} from "@/features/payments/payment-reference";
import {
  paymentCreateSchema,
  paymentListQuerySchema,
} from "@/features/payments/payment.validation";

function decimal(value: string) {
  return new Prisma.Decimal(value);
}

describe("calcul du solde des paiements", () => {
  it("calcule un solde nul pour un paiement intégral", () => {
    const balance = calculatePaymentBalance("100.00", [
      { amount: decimal("100.00"), status: "COMPLETED" },
    ]);

    expect(balance.paidAmount.toFixed(2)).toBe("100.00");
    expect(balance.outstandingAmount.toFixed(2)).toBe("0.00");
    expect(balance.isFullyPaid).toBe(true);
    expect(balance.isPartiallyPaid).toBe(false);
  });

  it("calcule un solde partiel sans arithmétique flottante", () => {
    const balance = calculatePaymentBalance("100.00", [
      { amount: decimal("33.33"), status: "COMPLETED" },
      { amount: decimal("33.33"), status: "COMPLETED" },
    ]);

    expect(balance.paidAmount.toFixed(2)).toBe("66.66");
    expect(balance.outstandingAmount.toFixed(2)).toBe("33.34");
    expect(balance.isPartiallyPaid).toBe(true);
  });

  it("exclut les paiements remboursés, en attente et échoués", () => {
    const balance = calculatePaymentBalance("100.00", [
      { amount: decimal("10.00"), status: "PENDING" },
      { amount: decimal("20.00"), status: "FAILED" },
      { amount: decimal("30.00"), status: "REFUNDED" },
      { amount: decimal("40.00"), status: "COMPLETED" },
    ]);

    expect(balance.paidAmount.toFixed(2)).toBe("40.00");
    expect(balance.refundedAmount.toFixed(2)).toBe("30.00");
    expect(balance.outstandingAmount.toFixed(2)).toBe("60.00");
  });

  it("ne produit jamais un solde négatif", () => {
    const balance = calculatePaymentBalance("50.00", [
      { amount: decimal("80.00"), status: "COMPLETED" },
    ]);

    expect(balance.outstandingAmount.toFixed(2)).toBe("0.00");
    expect(balance.isFullyPaid).toBe(true);
  });
});

describe("dérivation du statut d'infraction", () => {
  it("passe PENDING à PAID uniquement lorsque le solde est nul", () => {
    expect(deriveViolationStatus("PENDING", decimal("0.00"))).toBe("PAID");
    expect(deriveViolationStatus("PENDING", decimal("0.01"))).toBe("PENDING");
  });

  it("ne modifie jamais une infraction annulée ou contestée", () => {
    expect(deriveViolationStatus("CANCELLED", decimal("0.00"))).toBe(
      "CANCELLED",
    );
    expect(deriveViolationStatus("DISPUTED", decimal("0.00"))).toBe(
      "DISPUTED",
    );
  });

  it("rétablit PENDING si une infraction payée redevient due", () => {
    expect(deriveViolationStatus("PAID", decimal("25.00"))).toBe("PENDING");
  });
});

describe("références de paiement", () => {
  const fixedDate = new Date("2026-12-13T12:00:00.000Z");

  it("génère une référence de paiement et de remboursement unique au format attendu", () => {
    const paymentReference = generatePaymentReference(fixedDate);
    const refundReference = generateRefundReference(fixedDate);

    expect(paymentReference).toMatch(/^PAY-2026-[0-9A-F]{10}$/);
    expect(refundReference).toMatch(/^REF-2026-[0-9A-F]{10}$/);
    expect(generatePaymentReference(fixedDate)).not.toBe(paymentReference);
  });
});

describe("validation des paiements", () => {
  function input(overrides: Record<string, unknown> = {}) {
    return {
      violationReference: "inf-2026-000001",
      amount: "50.00",
      paymentMethod: "CASH",
      notes: "",
      idempotencyKey: "3f46794f-2d04-4e53-9a86-a4a6f6a5c101",
      confirmed: "true",
      ...overrides,
    };
  }

  it("normalise la référence et accepte la virgule décimale", () => {
    const parsed = paymentCreateSchema.parse(
      input({ amount: "50,25", notes: "  Reçu papier  " }),
    );

    expect(parsed.violationReference).toBe("INF-2026-000001");
    expect(parsed.amount).toBe("50.25");
    expect(parsed.notes).toBe("Reçu papier");
  });

  it("refuse les montants nuls, négatifs ou à plus de deux décimales", () => {
    for (const amount of ["0", "0.00", "-1.00", "10.999", "abc", ""]) {
      expect(paymentCreateSchema.safeParse(input({ amount })).success).toBe(
        false,
      );
    }
  });

  it("refuse une méthode inconnue, une note trop longue et une clé invalide", () => {
    expect(
      paymentCreateSchema.safeParse(input({ paymentMethod: "BITCOIN" }))
        .success,
    ).toBe(false);
    expect(
      paymentCreateSchema.safeParse(input({ notes: "x".repeat(501) })).success,
    ).toBe(false);
    expect(
      paymentCreateSchema.safeParse(input({ idempotencyKey: "abc" })).success,
    ).toBe(false);
    expect(
      paymentCreateSchema.safeParse(input({ confirmed: "false" })).success,
    ).toBe(false);
  });

  it("applique des valeurs de filtre sûres par défaut", () => {
    const query = paymentListQuerySchema.parse({
      page: "2",
      methode: "CASH",
      statut: "COMPLETED",
    });

    expect(query.page).toBe(2);
    expect(query.methode).toBe("CASH");
    expect(query.statut).toBe("COMPLETED");
    expect(paymentListQuerySchema.parse({}).methode).toBe("all");
    expect(paymentListQuerySchema.parse({ page: "-4" }).page).toBe(1);
  });
});
