import { describe, expect, it } from "vitest";
import {
  categoryInputSchema,
  categoryListQuerySchema,
} from "@/features/violation-categories/category.validation";
import {
  driverInputSchema,
  driverListQuerySchema,
} from "@/features/drivers/driver.validation";
import {
  vehicleInputSchema,
  vehicleListQuerySchema,
} from "@/features/vehicles/vehicle.validation";

describe("validation des catégories d'infractions", () => {
  it("normalise un tarif valide avec virgule ou point", () => {
    const parsed = categoryInputSchema.safeParse({
      name: "Excès de vitesse test",
      description: "Description",
      fineAmount: "135,5",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.fineAmount).toBe("135.50");
  });

  it("refuse un tarif nul, négatif ou trop précis", () => {
    for (const fineAmount of ["0", "-10", "12.345", "abc"]) {
      const parsed = categoryInputSchema.safeParse({
        name: "Catégorie test",
        description: "",
        fineAmount,
      });
      expect(parsed.success).toBe(false);
    }
  });

  it("refuse un nom de catégorie trop court", () => {
    const parsed = categoryInputSchema.safeParse({
      name: "A",
      description: "",
      fineAmount: "10",
    });
    expect(parsed.success).toBe(false);
  });

  it("normalise les filtres de liste invalides", () => {
    const parsed = categoryListQuerySchema.parse({
      statut: "inconnu",
      page: "0",
    });
    expect(parsed.statut).toBe("all");
    expect(parsed.page).toBe(1);
  });
});

describe("validation des conducteurs", () => {
  const valid = {
    firstName: "Sarah",
    lastName: "Martin",
    driverLicenseNumber: "rdc-2026-00123",
    phone: "+243 81 000 00 01",
    address: "",
    dateOfBirth: "",
  };

  it("normalise le permis et accepte une date vide", () => {
    const parsed = driverInputSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.driverLicenseNumber).toBe("RDC-2026-00123");
      expect(parsed.data.dateOfBirth).toBeNull();
    }
  });

  it("refuse un permis avec caractères invalides", () => {
    const parsed = driverInputSchema.safeParse({
      ...valid,
      driverLicenseNumber: "RDC/2026/12",
    });
    expect(parsed.success).toBe(false);
  });

  it("refuse une date de naissance de moins de 16 ans", () => {
    const parsed = driverInputSchema.safeParse({
      ...valid,
      dateOfBirth: new Date().toISOString().slice(0, 10),
    });
    expect(parsed.success).toBe(false);
  });

  it("normalise les filtres de liste", () => {
    const parsed = driverListQuerySchema.parse({ compte: "x", page: "-1" });
    expect(parsed.compte).toBe("all");
    expect(parsed.page).toBe(1);
  });
});

describe("validation des véhicules", () => {
  const valid = {
    registrationNumber: "ab 482 cd",
    make: "Toyota",
    model: "Corolla",
    color: "Gris",
    vehicleType: "CAR",
    ownerName: "Vehicle Owner",
    ownerPhone: "+243 81 000 00 00",
  };

  it("normalise l'immatriculation en majuscules", () => {
    const parsed = vehicleInputSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.registrationNumber).toBe("AB 482 CD");
    }
  });

  it("refuse un type de véhicule inconnu", () => {
    const parsed = vehicleInputSchema.safeParse({
      ...valid,
      vehicleType: "SPACESHIP",
    });
    expect(parsed.success).toBe(false);
  });

  it("refuse un nom de propriétaire vide", () => {
    const parsed = vehicleInputSchema.safeParse({ ...valid, ownerName: "" });
    expect(parsed.success).toBe(false);
  });

  it("normalise les filtres de liste", () => {
    const parsed = vehicleListQuerySchema.parse({ type: "x", page: "0" });
    expect(parsed.type).toBe("all");
    expect(parsed.page).toBe(1);
  });
});
