import { describe, expect, it } from "vitest";
import { generateViolationReference } from "@/features/violations/violation-reference";

describe("génération des références d'infraction", () => {
  it("génère un format stable et lisible", () => {
    const reference = generateViolationReference(
      new Date("2026-12-13T10:00:00.000Z"),
    );
    expect(reference).toMatch(/^INF-2026-[0-9A-F]{10}$/);
  });

  it("génère des références distinctes sur un grand échantillon", () => {
    const references = new Set(
      Array.from({ length: 2_000 }, () => generateViolationReference()),
    );
    expect(references.size).toBe(2_000);
  });
});
