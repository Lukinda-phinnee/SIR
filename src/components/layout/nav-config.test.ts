import { describe, expect, it } from "vitest";
import { getNavigationForRole } from "@/components/layout/nav-config";

function hrefs(role: "ADMIN" | "OFFICER" | "FINANCE") {
  return getNavigationForRole(role).flatMap((group) =>
    group.items.map((item) => item.href),
  );
}

describe("role based navigation", () => {
  it("shows finance payment access without operational or admin screens", () => {
    const finance = hrefs("FINANCE");
    expect(finance).toContain("/paiements");
    expect(finance).not.toContain("/infractions");
    expect(finance).not.toContain("/types-infractions");
    expect(finance).not.toContain("/utilisateurs");
  });

  it("shows officers their activity log but no payment screen", () => {
    const officer = hrefs("OFFICER");
    expect(officer).toContain("/activites");
    expect(officer).not.toContain("/paiements");
    expect(officer).not.toContain("/utilisateurs");
  });

  it("shows administrators supervision and payment screens", () => {
    const admin = hrefs("ADMIN");
    expect(admin).toContain("/paiements");
    expect(admin).toContain("/utilisateurs");
    expect(admin).toContain("/rapports");
  });
});
