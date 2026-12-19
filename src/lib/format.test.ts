import { describe, expect, it } from "vitest";

import {

  formatCurrency,

  formatDate,

  formatNumber,

  formatRelativeTime,

} from "@/lib/format";



describe("formatage français", () => {

  it("formate les montants en francs congolais avec deux décimales", () => {

    const formatted = formatCurrency("135.5");

    expect(formatted).toContain("135,50");

    expect(formatted).toContain("CDF");

  });



  it("formate les nombres avec séparateur de milliers", () => {

    expect(formatNumber(1482)).toMatch(/1\s?482/);

  });



  it("formate les dates en français", () => {

    expect(formatDate("2026-12-11T12:00:00.000Z")).toMatch(/déc\. 2026/);

  });



  it("produit un libellé relatif lisible", () => {

    const now = new Date("2026-12-12T12:00:00.000Z");

    expect(

      formatRelativeTime("2026-12-12T11:48:00.000Z", now),

    ).toBe("il y a 12 min");

    expect(

      formatRelativeTime("2026-12-10T12:00:00.000Z", now),

    ).toBe("il y a 2 j");

  });

});

