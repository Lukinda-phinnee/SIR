import { describe, expect, it } from "vitest";
import {
  combineLocalDateAndTime,
  getCurrentLocalDateTime,
  getLocalDateRange,
  isValidIsoDate,
} from "@/lib/date-time";

describe("date et heure locales VIAROUTE", () => {
  it("convertit une date/heure de Lubumbashi en instant UTC", () => {
    const date = combineLocalDateAndTime("2026-12-13", "09:30");
    expect(date?.toISOString()).toBe("2026-12-13T07:30:00.000Z");
  });

  it("produit une plage de journée exclusive", () => {
    const range = getLocalDateRange("2026-12-13");
    expect(range?.start.toISOString()).toBe("2026-12-12T22:00:00.000Z");
    expect(range?.endExclusive.toISOString()).toBe(
      "2026-12-13T22:00:00.000Z",
    );
  });

  it("valide les dates ISO et retourne les champs du formulaire", () => {
    expect(isValidIsoDate("2026-12-13")).toBe(true);
    expect(isValidIsoDate("2026-02-30")).toBe(false);
    const current = getCurrentLocalDateTime(
      new Date("2026-12-13T10:30:00.000Z"),
    );
    expect(current).toEqual({ date: "2026-12-13", time: "12:30" });
  });
});
