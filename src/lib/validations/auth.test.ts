import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "@/lib/validations/auth";
import { fieldErrorsFromZod } from "@/lib/validations/utils";

const validRegistration = {
  firstName: "Sarah",
  lastName: "Martin",
  email: "SARAH.MARTIN@SIGSIR.LOCAL",
  driverLicenseNumber: "rdc-2026-00123",
  phone: "+243 81 000 00 01",
  address: "Lubumbashi",
  dateOfBirth: "1992-04-18",
  password: "SigsirDemo!2026",
  confirmPassword: "SigsirDemo!2026",
};

describe("validation de connexion", () => {
  it("normalise l'adresse e-mail en minuscules", () => {
    const parsed = loginSchema.safeParse({
      email: "  ADMIN@SIGSIR.LOCAL ",
      password: "SigsirDemo!2026",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.email).toBe("admin@sigsir.local");
    }
  });

  it("refuse un e-mail invalide et un mot de passe vide", () => {
    const parsed = loginSchema.safeParse({
      email: "pas-un-email",
      password: "",
    });

    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const errors = fieldErrorsFromZod(parsed.error);
      expect(errors.email?.length).toBeGreaterThan(0);
      expect(errors.password?.length).toBeGreaterThan(0);
    }
  });
});

describe("validation d'inscription conducteur", () => {
  it("accepte une inscription valide et normalise permis et e-mail", () => {
    const parsed = registerSchema.safeParse(validRegistration);

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.email).toBe("sarah.martin@sigsir.local");
      expect(parsed.data.driverLicenseNumber).toBe("RDC-2026-00123");
    }
  });

  it("refuse des mots de passe différents", () => {
    const parsed = registerSchema.safeParse({
      ...validRegistration,
      confirmPassword: "AutreMotDePasse!2026",
    });

    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const errors = fieldErrorsFromZod(parsed.error);
      expect(errors.confirmPassword?.[0]).toMatch(/correspondent pas/);
    }
  });

  it("refuse un mot de passe faible", () => {
    const parsed = registerSchema.safeParse({
      ...validRegistration,
      password: "motdepasse",
      confirmPassword: "motdepasse",
    });

    expect(parsed.success).toBe(false);
  });

  it("refuse un conducteur de moins de 16 ans", () => {
    const parsed = registerSchema.safeParse({
      ...validRegistration,
      dateOfBirth: new Date().toISOString().slice(0, 10),
    });

    expect(parsed.success).toBe(false);
  });

  it("ignore un rôle injecté par le client", () => {
    const parsed = registerSchema.safeParse({
      ...validRegistration,
      role: "ADMIN",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).not.toHaveProperty("role");
    }
  });
});
