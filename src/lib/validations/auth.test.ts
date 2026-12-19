import { describe, expect, it } from "vitest";
import { loginSchema } from "@/lib/validations/auth";
import { fieldErrorsFromZod } from "@/lib/validations/utils";

describe("existing authentication validation", () => {
  it("normalizes email addresses for login", () => {
    const parsed = loginSchema.safeParse({
      email: "  ADMIN@VIAROUTE.LOCAL ",
      password: "ViarouteDemo!2026",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.email).toBe("admin@viaroute.local");
  });

  it("rejects invalid emails and missing passwords", () => {
    const parsed = loginSchema.safeParse({ email: "not-an-email", password: "" });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const errors = fieldErrorsFromZod(parsed.error);
      expect(errors.email?.length).toBeGreaterThan(0);
      expect(errors.password?.length).toBeGreaterThan(0);
    }
  });
});