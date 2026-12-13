"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { mutationErrorState } from "@/lib/action-errors";
import type { MutationFormState } from "@/lib/action-state";
import { requireActionPermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";
import { fieldErrorsFromZod } from "@/lib/validations/utils";
import {
  driverInputSchema,
  linkDriverAccountSchema,
} from "@/features/drivers/driver.validation";
import {
  createDriver,
  linkDriverAccount,
  updateDriver,
} from "@/features/drivers/driver.service";

const driverIdSchema = z.object({
  driverId: z.string().min(1, "Identifiant conducteur manquant."),
});

function readDriverInput(formData: FormData) {
  return {
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    driverLicenseNumber: formData.get("driverLicenseNumber"),
    phone: formData.get("phone"),
    address: formData.get("address") ?? "",
    dateOfBirth: formData.get("dateOfBirth") ?? "",
  };
}

function revalidateDriverViews(driverId?: string) {
  revalidatePath("/conducteurs");
  revalidatePath("/dashboard");
  revalidatePath("/espace-conducteur");
  if (driverId) revalidatePath(`/conducteurs/${driverId}`);
}

export async function createDriverAction(
  _previousState: MutationFormState,
  formData: FormData,
): Promise<MutationFormState> {
  let driverId: string;

  try {
    const actor = await requireActionPermission(PERMISSIONS.DRIVERS_CREATE);
    const parsed = driverInputSchema.safeParse(readDriverInput(formData));

    if (!parsed.success) {
      return {
        error: "Vérifiez les champs du formulaire.",
        fieldErrors: fieldErrorsFromZod(parsed.error),
      };
    }

    const result = await createDriver(actor, parsed.data);
    driverId = result.id;
  } catch (error) {
    return mutationErrorState(
      error,
      "Le conducteur n'a pas pu être enregistré. Aucune modification n'a été enregistrée.",
    );
  }

  revalidateDriverViews(driverId);
  redirect(`/conducteurs/${driverId}?succes=conducteur_cree`);
}

export async function updateDriverAction(
  _previousState: MutationFormState,
  formData: FormData,
): Promise<MutationFormState> {
  let driverId: string;

  try {
    const actor = await requireActionPermission(PERMISSIONS.DRIVERS_UPDATE);
    const parsedId = driverIdSchema.safeParse({
      driverId: formData.get("driverId"),
    });

    if (!parsedId.success) {
      return { error: "Identifiant conducteur manquant." };
    }

    driverId = parsedId.data.driverId;
    const parsed = driverInputSchema.safeParse(readDriverInput(formData));

    if (!parsed.success) {
      return {
        error: "Vérifiez les champs du formulaire.",
        fieldErrors: fieldErrorsFromZod(parsed.error),
      };
    }

    await updateDriver(actor, driverId, parsed.data);
  } catch (error) {
    return mutationErrorState(
      error,
      "Le conducteur n'a pas pu être modifié. Aucune modification n'a été enregistrée.",
    );
  }

  revalidateDriverViews(driverId);
  redirect(`/conducteurs/${driverId}?succes=conducteur_modifie`);
}

export async function linkDriverAccountAction(
  _previousState: MutationFormState,
  formData: FormData,
): Promise<MutationFormState> {
  let driverId: string;

  try {
    const actor = await requireActionPermission(PERMISSIONS.DRIVERS_UPDATE);
    const parsed = linkDriverAccountSchema.safeParse({
      driverId: formData.get("driverId"),
      email: formData.get("email"),
    });

    if (!parsed.success) {
      return {
        error: "Vérifiez l'adresse e-mail.",
        fieldErrors: fieldErrorsFromZod(parsed.error),
      };
    }

    driverId = parsed.data.driverId;
    await linkDriverAccount(actor, driverId, parsed.data.email);
  } catch (error) {
    return mutationErrorState(
      error,
      "Le compte portail n'a pas pu être lié. Aucune modification n'a été enregistrée.",
    );
  }

  revalidateDriverViews(driverId);
  redirect(`/conducteurs/${driverId}?succes=compte_lie`);
}
