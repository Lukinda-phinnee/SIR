import { describe, expect, it } from "vitest";
import {
  buildListHref,
  getPaginationMeta,
  parsePageParam,
} from "@/lib/pagination";

describe("pagination", () => {
  it("normalise une page invalide", () => {
    expect(parsePageParam(undefined)).toBe(1);
    expect(parsePageParam("0")).toBe(1);
    expect(parsePageParam("3")).toBe(3);
  });

  it("borne la page demandée au nombre de pages", () => {
    expect(getPaginationMeta(25, 99, 10)).toMatchObject({
      page: 3,
      totalPages: 3,
      total: 25,
      skip: 20,
    });
    expect(getPaginationMeta(0, 1, 10)).toMatchObject({
      page: 1,
      totalPages: 1,
      skip: 0,
    });
  });

  it("conserve les filtres dans les liens de pagination", () => {
    expect(
      buildListHref("/conducteurs", { q: "Sarah", compte: "linked" }, 2),
    ).toBe("/conducteurs?q=Sarah&compte=linked&page=2");
    expect(
      buildListHref("/vehicules", { type: "all", q: undefined }, 1),
    ).toBe("/vehicules");
  });
});
