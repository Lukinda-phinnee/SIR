import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { assertPermission, PERMISSIONS } from "@/lib/permissions";
import type { Actor } from "@/types/domain";

export function buildActivityWhere(actor: Actor): Prisma.ActivityLogWhereInput {
  return actor.role === "OFFICER" ? { userId: actor.id } : {};
}

export async function listActivities(actor: Actor) {
  assertPermission(actor.role, PERMISSIONS.ACTIVITIES_READ);

  const rows = await prisma.activityLog.findMany({
    where: buildActivityWhere(actor),
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      action: true,
      entityType: true,
      entityId: true,
      description: true,
      createdAt: true,
      user: { select: { firstName: true, lastName: true } },
    },
  });

  return rows.map((row) => ({
    ...row,
    actorName: row.user
      ? `${row.user.firstName} ${row.user.lastName}`.trim()
      : "Compte supprimé",
  }));
}
