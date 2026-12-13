"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { APIError } from "better-auth/api";
import { auth } from "@/lib/auth/server";
import { recordActivity } from "@/lib/audit";
import { prisma } from "@/lib/db/prisma";
import { fieldErrorsFromZod } from "@/lib/validations/utils";
import { registerSchema } from "@/lib/validations/auth";
import type { AuthFormState } from "@/features/auth/types";

export async function registerAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = registerSchema.safeParse({
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    email: formData.get("email"),
    driverLicenseNumber: formData.get("driverLicenseNumber"),
    phone: formData.get("phone"),
    address: formData.get("address") ?? "",
    dateOfBirth: formData.get("dateOfBirth") ?? "",
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      error: "Vérifiez les champs du formulaire.",
      fieldErrors: fieldErrorsFromZod(parsed.error),
    };
  }

  const values = parsed.data;

  const [existingEmail, existingLicense] = await Promise.all([
    prisma.user.findUnique({
      where: { email: values.email },
      select: { id: true },
    }),
    prisma.driver.findUnique({
      where: { driverLicenseNumber: values.driverLicenseNumber },
      select: { id: true },
    }),
  ]);

  if (existingEmail) {
    return {
      error: "Un compte existe déjà avec cette adresse e-mail.",
      fieldErrors: { email: ["Cette adresse e-mail est déjà utilisée."] },
    };
  }

  if (existingLicense) {
    return {
      error: "Ce numéro de permis est déjà enregistré.",
      fieldErrors: {
        driverLicenseNumber: ["Ce numéro de permis est déjà utilisé."],
      },
    };
  }

  let createdUserId: string | null = null;

  try {
    const result = await auth.api.signUpEmail({
      body: {
        name: `${values.firstName} ${values.lastName}`,
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        password: values.password,
      },
      headers: await headers(),
    });

    createdUserId = result.user.id;

    // Le rôle est toujours DRIVER : Better Auth n'accepte pas ce champ
    // depuis le client (input: false) et la base applique sa valeur par défaut.
    await prisma.driver.create({
      data: {
        userId: result.user.id,
        firstName: values.firstName,
        lastName: values.lastName,
        driverLicenseNumber: values.driverLicenseNumber,
        phone: values.phone,
        address: values.address || null,
        dateOfBirth: values.dateOfBirth
          ? new Date(`${values.dateOfBirth}T00:00:00.000Z`)
          : null,
      },
    });

    await recordActivity({
      userId: result.user.id,
      action: "USER_REGISTERED",
      entityType: "User",
      entityId: result.user.id,
      description: `Création du compte conducteur de ${values.firstName} ${values.lastName}.`,
    });
  } catch (error) {
    // Compensation explicite : si le profil conducteur ne peut pas être créé,
    // le compte d'authentification est supprimé pour éviter un compte orphelin.
    if (createdUserId) {
      try {
        await prisma.user.delete({ where: { id: createdUserId } });
      } catch (cleanupError) {
        console.error(
          "[SIGSIR] Impossible de nettoyer le compte après échec d'inscription",
          cleanupError,
        );
      }
    }

    if (error instanceof APIError) {
      return {
        error:
          "L'inscription n'a pas pu aboutir. Vérifiez l'adresse e-mail et réessayez.",
      };
    }

    console.error("[SIGSIR] Échec d'inscription", error);
    return {
      error:
        "L'inscription est momentanément indisponible. Aucune donnée n'a été conservée.",
    };
  }

  redirect("/espace-conducteur");
}
