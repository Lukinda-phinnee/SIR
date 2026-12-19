"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { mutationErrorState } from "@/lib/action-errors";
import type { MutationFormState } from "@/lib/action-state";
import { requireActionPermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";
import { fieldErrorsFromZod } from "@/lib/validations/utils";
import { driverInputSchema } from "@/features/drivers/driver.validation";
import {
  createDriver,
  updateDriver,
} from "@/features/drivers/driver.service";

const driverIdSchema = z.object({
  driverId: z.string().min(1, "Identifiant conducteur manquant."),
});

async function readDriverInput(formData: FormData) {
  async function readPhoto(fieldName: string) {
    const photo = formData.get(fieldName);
    if (!(photo instanceof File) || photo.size === 0) return undefined;
    if (!["image/jpeg", "image/png", "image/webp"].includes(photo.type) || photo.size > 2 * 1024 * 1024) {
      throw new Error("Chaque photo doit être au format JPG, PNG ou WebP et peser 2 Mo maximum.");
    }
    return `data:${photo.type};base64,${Buffer.from(await photo.arrayBuffer()).toString("base64")}`;
  }
  const photoData = await readPhoto("photo");
  const idCardPhotoData = await readPhoto("idCardPhoto");
  return {
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    driverLicenseNumber: formData.get("driverLicenseNumber"),
    nationalIdNumber: formData.get("nationalIdNumber") ?? "",
    ...(photoData ? { photoData } : {}),
    ...(idCardPhotoData ? { idCardPhotoData } : {}),
    phone: formData.get("phone"),
    address: formData.get("address") ?? "",
    dateOfBirth: formData.get("dateOfBirth") ?? "",
  };
}

function revalidateDriverViews(driverId?: string) {
  revalidatePath("/conducteurs");
  revalidatePath("/dashboard");
  if (driverId) revalidatePath(`/conducteurs/${driverId}`);
}

export async function createDriverAction(
  _previousState: MutationFormState,
  formData: FormData,
): Promise<MutationFormState> {
  let driverId: string;

  try {
    const actor = await requireActionPermission(PERMISSIONS.DRIVERS_CREATE);
    const parsed = driverInputSchema.safeParse(await readDriverInput(formData));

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
  if (formData.get("continueViolation") === "true") {
    redirect(
      `/vehicules/nouveau?driverId=${encodeURIComponent(driverId)}&continueViolation=true`,
    );
  }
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
    const parsed = driverInputSchema.safeParse(await readDriverInput(formData));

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
