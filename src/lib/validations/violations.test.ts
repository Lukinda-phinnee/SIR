import { describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import {
  getCurrentLocalDateTime,
} from "@/lib/date-time";
import {
  violationCreateSchema,
  violationEditSchema,
  violationListQuerySchema,
} from "@/features/violations/violation.validation";

const now = getCurrentLocalDateTime();

const validCreate = {
  driverId: "driver-1",
  vehicleId: "vehicle-1",
  categoryId: "category-1",
  idempotencyKey: randomUUID(),
  date: now.date,
  time: "00:01",
  location: "Avenue Lumumba, Lubumbashi",
  description: "Constation de contrôle.",
  confirmed: "true",
};

describe("validation de création d'infraction", () => {
  it("accepte un constat valide", () => {
    const parsed = violationCreateSchema.safeParse(validCreate);
    expect(parsed.success).toBe(true);
  });

  it("exige la confirmation explicite", () => {
    const parsed = violationCreateSchema.safeParse({
      ...validCreate,
      confirmed: undefined,
    });
    expect(parsed.success).toBe(false);
  });

  it("refuse une date future", () => {
    const parsed = violationCreateSchema.safeParse({
      ...validCreate,
      date: "2999-01-01",
      time: "10:00",
    });
    expect(parsed.success).toBe(false);
  });

  it("refuse une heure invalide", () => {
    const parsed = violationCreateSchema.safeParse({
      ...validCreate,
      time: "25:90",
    });
    expect(parsed.success).toBe(false);
  });

  it("ignore le montant, l'agent et le conducteur fournis par le client", () => {
    const parsed = violationCreateSchema.safeParse({
      ...validCreate,
      fineAmount: "1.00",
      officerId: "attacker",
      driverId: "other-driver",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).not.toHaveProperty("fineAmount");
      expect(parsed.data).not.toHaveProperty("officerId");
      expect(parsed.data).not.toHaveProperty("driverId");
    }
  });

  it("refuse une clé d'idempotence invalide", () => {
    const parsed = violationCreateSchema.safeParse({
      ...validCreate,
      idempotencyKey: "not-a-uuid",
    });
    expect(parsed.success).toBe(false);
  });
});

describe("validation de modification", () => {
  it("n'accepte que les champs modifiables", () => {
    const parsed = violationEditSchema.safeParse({
      violationId: "violation-1",
      date: now.date,
      time: "00:01",
      location: "Lubumbashi",
      description: "",
      categoryId: "other-category",
      fineAmountSnapshot: "1.00",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).not.toHaveProperty("categoryId");
      expect(parsed.data).not.toHaveProperty("fineAmountSnapshot");
    }
  });

  it("refuse un lieu trop court", () => {
    const parsed = violationEditSchema.safeParse({
      violationId: "violation-1",
      date: now.date,
      time: "00:01",
      location: "A",
      description: "",
    });
    expect(parsed.success).toBe(false);
  });
});

describe("filtres de liste des infractions", () => {
  it("normalise les filtres invalides", () => {
    const parsed = violationListQuerySchema.parse({
      statut: "UNKNOWN",
      du: "2026-99-99",
      au: "not-a-date",
      page: "0",
    });

    expect(parsed.statut).toBe("all");
    expect(parsed.du).toBe("");
    expect(parsed.au).toBe("");
    expect(parsed.page).toBe(1);
  });
});
