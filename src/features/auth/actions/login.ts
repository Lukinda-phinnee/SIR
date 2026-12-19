"use server";

import { headers } from "next/headers";
import { APIError } from "better-auth/api";
import { auth } from "@/lib/auth/server";
import { recordActivity } from "@/lib/audit";
import { prisma } from "@/lib/db/prisma";
import { fieldErrorsFromZod } from "@/lib/validations/utils";
import { loginSchema } from "@/lib/validations/auth";
import { redirect } from "next/navigation";
import type { AuthFormState } from "@/features/auth/types";

export async function loginAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      error: "Vérifiez les champs du formulaire.",
      fieldErrors: fieldErrorsFromZod(parsed.error),
    };
  }

  const existingUser = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { isActive: true, role: true },
  });

  if (existingUser && !existingUser.isActive) {
    return {
      error:
        "Ce compte est désactivé. Contactez un administrateur pour le réactiver.",
    };
  }

  // Legacy driver accounts and their sessions remain stored, but can no longer
  // authenticate into the application after the driver portal is retired.
  if (existingUser?.role === "DRIVER") {
    return { error: "Identifiants invalides ou compte inaccessible." };
  }

  let isFinance = false;

  try {
    const result = await auth.api.signInEmail({
      body: {
        email: parsed.data.email,
        password: parsed.data.password,
        rememberMe: true,
      },
      headers: await headers(),
    });

    isFinance = result.user.role === "FINANCE";
  } catch (error) {
    if (error instanceof APIError) {
      // Message volontairement générique : pas d'énumération de comptes.
      return { error: "Identifiants invalides ou compte inaccessible." };
    }

    console.error("[VIAROUTE] Échec de connexion", error);
    return {
      error:
        "La connexion est momentanément indisponible. Réessayez dans quelques instants.",
    };
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, firstName: true, lastName: true },
  });

  if (user) {
    await recordActivity({
      userId: user.id,
      action: "AUTH_LOGIN",
      entityType: "User",
      entityId: user.id,
      description: `Connexion de ${user.firstName} ${user.lastName}.`,
    });
  }

  redirect(isFinance ? "/paiements" : "/dashboard");
}
