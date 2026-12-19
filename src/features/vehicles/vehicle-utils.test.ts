import { describe, expect, it } from "vitest";
import { normalizePlate } from "@/features/vehicles/vehicle-utils";

describe("normalizePlate", () => {
  it("normalizes case and collapses surrounding and repeated whitespace", () => {
    expect(normalizePlate("  ab-  123\t cd  ")).toBe("AB- 123 CD");
  });

  it("preserves registration characters such as hyphens and digits", () => {
    expect(normalizePlate("cd-0123-ab")).toBe("CD-0123-AB");
  });

  it("returns an empty value for whitespace-only input", () => {
    expect(normalizePlate(" \t  ")).toBe("");
  });
});
