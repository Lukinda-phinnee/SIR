import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";
import { AuthorizationError } from "@/lib/errors";
import {
  hasPermission,
  type Permission,
} from "@/lib/permissions";
import type { Actor, Role } from "@/types/domain";
import { ROLES } from "@/types/domain";

/**
 * Source de vérité de l'identité pour chaque requête.
 * Le rôle vient de la base, jamais d'un cookie ou d'un champ client.
 */
export const getCurrentActor = cache(async (): Promise<Actor | null> => {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      role: true,
      isActive: true,
      driver: { select: { id: true } },
    },
  });

  if (!user?.isActive) return null;

  const role = ROLES.includes(user.role as Role)
    ? (user.role as Role)
    : "DRIVER";

  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role,
    isActive: user.isActive,
    driverId: user.driver?.id ?? null,
  };
});

export async function requireActor(): Promise<Actor> {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");
  return actor;
}

export async function requirePagePermission(
  permission: Permission,
): Promise<Actor> {
  const actor = await requireActor();

  if (!hasPermission(actor.role, permission)) {
    redirect("/acces-refuse");
  }

  return actor;
}

export async function requirePageRole(roles: Role[]): Promise<Actor> {
  const actor = await requireActor();

  if (!roles.includes(actor.role)) {
    redirect("/acces-refuse");
  }

  return actor;
}

/**
 * Utilisé dans les Server Actions : lève une erreur au lieu de rediriger,
 * afin que l'appelant puisse renvoyer un résultat d'erreur cohérent.
 */
export async function requireActionPermission(
  permission: Permission,
): Promise<Actor> {
  const actor = await getCurrentActor();
  if (!actor) throw new AuthorizationError("Votre session a expiré.");
  if (!hasPermission(actor.role, permission)) {
    throw new AuthorizationError();
  }
  return actor;
}

export async function requireActionActor(): Promise<Actor> {
  const actor = await getCurrentActor();
  if (!actor) throw new AuthorizationError("Votre session a expiré.");
  return actor;
}
