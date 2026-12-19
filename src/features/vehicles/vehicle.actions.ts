"use server";



import { revalidatePath } from "next/cache";

import { redirect } from "next/navigation";

import { mutationErrorState } from "@/lib/action-errors";

import type { MutationFormState } from "@/lib/action-state";

import { requireActionPermission } from "@/lib/auth/guard";

import { PERMISSIONS } from "@/lib/permissions";

import { fieldErrorsFromZod } from "@/lib/validations/utils";

import { vehicleInputSchema } from "@/features/vehicles/vehicle.validation";

import {

  createVehicle,

  updateVehicle,

} from "@/features/vehicles/vehicle.service";



function readVehicleInput(formData: FormData) {

  return {

    ownerIdNumber: formData.get("ownerIdNumber") ?? undefined,
    registrationNumber: formData.get("registrationNumber"),

    plateType: formData.get("plateType") || undefined,

    registrationPlace: formData.get("registrationPlace") ?? undefined,

    chassisNumber: formData.get("chassisNumber") ?? undefined,

    manufacturingYear: formData.get("manufacturingYear") ?? undefined,

    certificateReference: formData.get("certificateReference") ?? undefined,

    registrationDate: formData.get("registrationDate") ?? undefined,

    documentNotes: formData.get("documentNotes") ?? undefined,

    habitualDriverId: formData.get("habitualDriverId") ?? undefined,

    make: formData.get("make"),

    model: formData.get("model"),

    color: formData.get("color"),

    vehicleType: formData.get("vehicleType"),

    ownerName: formData.get("ownerName"),

    ownerPhone: formData.get("ownerPhone"),

  };

}



function revalidateVehicleViews(vehicleId?: string) {

  revalidatePath("/vehicules");

  revalidatePath("/conducteurs");

  revalidatePath("/dashboard");

  if (vehicleId) revalidatePath(`/vehicules/${vehicleId}`);

}



export async function createVehicleAction(

  _previousState: MutationFormState,

  formData: FormData,

): Promise<MutationFormState> {

  let vehicleId: string;



  try {

    const actor = await requireActionPermission(PERMISSIONS.VEHICLES_CREATE);

    const parsed = vehicleInputSchema.safeParse(readVehicleInput(formData));



    if (!parsed.success) {

      return {

        error: "Vérifiez les champs du formulaire.",

        fieldErrors: fieldErrorsFromZod(parsed.error),

      };

    }



    const result = await createVehicle(actor, parsed.data);

    vehicleId = result.id;

  } catch (error) {

    return mutationErrorState(

      error,

      "Le véhicule n'a pas pu être enregistré. Aucune modification n'a été enregistrée.",

    );

  }



  revalidateVehicleViews(vehicleId);

  if (formData.get("continueViolation") === "true") {

    const driverId = formData.get("driverId");

    const driverParam = typeof driverId === "string" && driverId

      ? `&driverId=${encodeURIComponent(driverId)}`

      : "";

    redirect(`/infractions/nouvelle?vehicleId=${encodeURIComponent(vehicleId)}${driverParam}`);

  }

  redirect(`/vehicules/${vehicleId}?succes=vehicule_cree`);

}



export async function updateVehicleAction(

  _previousState: MutationFormState,

  formData: FormData,

): Promise<MutationFormState> {

  let vehicleId: string;



  try {

    const actor = await requireActionPermission(PERMISSIONS.VEHICLES_UPDATE);

    const vehicleIdValue = formData.get("vehicleId");



    if (typeof vehicleIdValue !== "string" || !vehicleIdValue) {

      return { error: "Identifiant véhicule manquant." };

    }



    vehicleId = vehicleIdValue;

    const parsed = vehicleInputSchema.safeParse(readVehicleInput(formData));



    if (!parsed.success) {

      return {

        error: "Vérifiez les champs du formulaire.",

        fieldErrors: fieldErrorsFromZod(parsed.error),

      };

    }



    await updateVehicle(actor, vehicleId, parsed.data);

  } catch (error) {

    return mutationErrorState(

      error,

      "Le véhicule n'a pas pu être modifié. Aucune modification n'a été enregistrée.",

    );

  }



  revalidateVehicleViews(vehicleId);

  redirect(`/vehicules/${vehicleId}?succes=vehicule_modifie`);

}

