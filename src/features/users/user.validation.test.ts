import { describe, expect, it } from "vitest";
import { userCreateSchema } from "@/features/users/user.validation";

const validInput = {
  firstName: "Amina",
  lastName: "Kabila",
  email: "amina.kabila@sigsir.cd",
  password: "MotDePasse123",
  confirmPassword: "MotDePasse123",
  role: "OFFICER" as const,
};

describe("validation des comptes utilisateurs", () => {
  it("accepte un compte valide", () => {
    const result = userCreateSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("autorise l'administrateur à attribuer le rôle Finance", () => {
    const result = userCreateSchema.safeParse({ ...validInput, role: "FINANCE" });
    expect(result.success).toBe(true);
  });

  it("refuse un rôle inconnu", () => {
    const result = userCreateSchema.safeParse({
      ...validInput,
      role: "SUPER_ADMIN",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toMatch(/rôle valide/i);
    }
  });

  it("refuse un mot de passe faible", () => {
    const result = userCreateSchema.safeParse({
      ...validInput,
      password: "motdepasse",
      confirmPassword: "motdepasse",
    });
    expect(result.success).toBe(false);
  });

  it("refuse une confirmation différente", () => {
    const result = userCreateSchema.safeParse({
      ...validInput,
      confirmPassword: "AutreMotDePasse123",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(
        result.error.issues.some((issue) =>
          /ne correspondent pas/i.test(issue.message),
        ),
      ).toBe(true);
    }
  });

  it("normalise les espaces autour du nom et de l'e-mail", () => {
    const result = userCreateSchema.safeParse({
      ...validInput,
      firstName: "  Amina  ",
      email: "  amina.kabila@sigsir.cd  ",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.firstName).toBe("Amina");
      expect(result.data.email).toBe("amina.kabila@sigsir.cd");
    }
  });
});
