import { prisma } from "@/lib/db/prisma";
import type { Prisma } from "@/generated/prisma/client";

type ActivityInput = {
  userId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  description: string;
};

/**
 * Écriture best-effort du journal d'audit.
 * Un échec d'audit ne doit jamais faire croire que l'action métier a échoué.
 */
export async function recordActivity(input: ActivityInput): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        userId: input.userId,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        description: input.description,
      },
    });
  } catch (error) {
    console.error("[VIAROUTE] Échec d'écriture du journal d'activité", error);
  }
}

/**
 * Écriture transactionnelle : l'action métier et sa trace d'audit réussissent
 * ou échouent ensemble.
 */
export async function recordActivityInTransaction(
  tx: Prisma.TransactionClient,
  input: ActivityInput,
): Promise<void> {
  await tx.activityLog.create({
    data: {
      userId: input.userId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      description: input.description,
    },
  });
}
