"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { getCurrentActor } from "@/lib/auth/guard";
import { recordActivity } from "@/lib/audit";

export async function logoutAction(): Promise<void> {
  const actor = await getCurrentActor();

  if (actor) {
    await recordActivity({
      userId: actor.id,
      action: "AUTH_LOGOUT",
      entityType: "User",
      entityId: actor.id,
      description: `Déconnexion de ${actor.firstName} ${actor.lastName}.`,
    });
  }

  try {
    await auth.api.signOut({ headers: await headers() });
  } catch (error) {
    console.error("[VIAROUTE] Échec de déconnexion", error);
  }

  redirect("/login");
}
