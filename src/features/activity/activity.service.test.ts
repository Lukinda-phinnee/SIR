import { describe, expect, it } from "vitest";
import type { Actor } from "@/types/domain";
import { buildActivityWhere } from "@/features/activity/activity.service";

const actor: Actor = {
  id: "officer-1",
  firstName: "Agent",
  lastName: "Test",
  email: "agent@example.test",
  role: "OFFICER",
  isActive: true,
};

describe("scope du journal d'activités", () => {
  it("restreint les agents à leurs propres événements", () => {
    expect(buildActivityWhere(actor)).toEqual({ userId: actor.id });
  });

  it("laisse à l'administrateur la supervision globale", () => {
    expect(buildActivityWhere({ ...actor, role: "ADMIN" })).toEqual({});
  });
});
