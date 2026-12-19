"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { mutationErrorState } from "@/lib/action-errors";
import type { MutationFormState } from "@/lib/action-state";
import { requireActionPermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";
import { fieldErrorsFromZod } from "@/lib/validations/utils";
import {
  violationCancelSchema,
  violationCreateSchema,
  violationDisputeSchema,
  violationEditSchema,
  violationResolveDisputeSchema,
} from "@/features/violations/violation.validation";
import {
  cancelViolation,
  disputeViolation,
  registerViolation,
  resolveViolationDispute,
  updateViolationDetails,
} from "@/features/violations/violation.service";

function readViolationFields(formData: FormData) {
  return {
    date: formData.get("date"),
    time: formData.get("time"),
    location: formData.get("location"),
    description: formData.get("description") ?? "",
  };
}

async function readEvidencePhotos(formData: FormData): Promise<string[]> {
  const photos: string[] = [];
  for (const fieldName of ["evidencePhoto1", "evidencePhoto2"]) {
    const file = formData.get(fieldName);
    if (!(file instanceof File) || file.size === 0) continue;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 1_000_000) {
      throw new Error("Chaque preuve doit être une image de 1 Mo maximum.");
    }
    photos.push(`data:${file.type};base64,${Buffer.from(await file.arrayBuffer()).toString("base64")}`);
  }
  return photos;
}

function revalidateViolationViews(violationId?: string) {
  revalidatePath("/infractions");
  revalidatePath("/dashboard");
  revalidatePath("/conducteurs");
  revalidatePath("/vehicules");
  if (violationId) revalidatePath(`/infractions/${violationId}`);
}

export async function createViolationAction(
  _previousState: MutationFormState,
  formData: FormData,
): Promise<MutationFormState> {
  let violationId: string;
  let created = true;

  try {
    const actor = await requireActionPermission(PERMISSIONS.INFRACTIONS_CREATE);
    const parsed = violationCreateSchema.safeParse({
      driverId: formData.get("driverId"),
      driverFirstName: formData.get("driverFirstName") ?? undefined,
      driverLastName: formData.get("driverLastName") ?? undefined,
      driverPhone: formData.get("driverPhone") ?? undefined,
      driverLicenseNumber: formData.get("driverLicenseNumber") ?? undefined,
      vehicleId: formData.get("vehicleId"),
      categoryId: formData.get("categoryId"),
      idempotencyKey: formData.get("idempotencyKey"),
      confirmed: formData.get("confirmed"),
      ...readViolationFields(formData),
      evidencePhotoData: await readEvidencePhotos(formData),
    });

    if (!parsed.success) {
      return {
        error: "Vérifiez les informations de l'infraction.",
        fieldErrors: fieldErrorsFromZod(parsed.error),
      };
    }

    const result = await registerViolation(actor, parsed.data);
    violationId = result.id;
    created = result.created;
  } catch (error) {
    return mutationErrorState(
      error,
      "L'infraction n'a pas pu être enregistrée. Aucune donnée n'a été conservée.",
    );
  }

  revalidateViolationViews(violationId);
  redirect(
    `/infractions/${violationId}?succes=${
      created ? "infraction_creee" : "infraction_deja_enregistree"
    }`,
  );
}

export async function updateViolationAction(
  _previousState: MutationFormState,
  formData: FormData,
): Promise<MutationFormState> {
  let violationId: string;

  try {
    const actor = await requireActionPermission(PERMISSIONS.INFRACTIONS_UPDATE);
    const parsed = violationEditSchema.safeParse({
      violationId: formData.get("violationId"),
      ...readViolationFields(formData),
    });

    if (!parsed.success) {
      return {
        error: "Vérifiez les informations de l'infraction.",
        fieldErrors: fieldErrorsFromZod(parsed.error),
      };
    }

    violationId = parsed.data.violationId;
    await updateViolationDetails(actor, violationId, parsed.data);
  } catch (error) {
    return mutationErrorState(
      error,
      "L'infraction n'a pas pu être modifiée. Aucune donnée n'a été conservée.",
    );
  }

  revalidateViolationViews(violationId);
  redirect(`/infractions/${violationId}?succes=infraction_modifiee`);
}

export async function cancelViolationAction(
  _previousState: MutationFormState,
  formData: FormData,
): Promise<MutationFormState> {
  let violationId: string;

  try {
    const actor = await requireActionPermission(PERMISSIONS.INFRACTIONS_CANCEL);
    const parsed = violationCancelSchema.safeParse({
      violationId: formData.get("violationId"),
      reason: formData.get("reason"),
    });

    if (!parsed.success) {
      return {
        error: "Vérifiez le motif d'annulation.",
        fieldErrors: fieldErrorsFromZod(parsed.error),
      };
    }

    violationId = parsed.data.violationId;
    await cancelViolation(actor, violationId, parsed.data.reason);
  } catch (error) {
    return mutationErrorState(
      error,
      "L'infraction n'a pas pu être annulée.",
    );
  }

  revalidateViolationViews(violationId);
  redirect(`/infractions/${violationId}?succes=infraction_annulee`);
}

export async function disputeViolationAction(
  _previousState: MutationFormState,
  formData: FormData,
): Promise<MutationFormState> {
  let violationId: string;

  try {
    const actor = await requireActionPermission(PERMISSIONS.INFRACTIONS_DISPUTE);
    const parsed = violationDisputeSchema.safeParse({
      violationId: formData.get("violationId"),
      reason: formData.get("reason"),
    });

    if (!parsed.success) {
      return {
        error: "Vérifiez le motif de contestation.",
        fieldErrors: fieldErrorsFromZod(parsed.error),
      };
    }

    violationId = parsed.data.violationId;
    await disputeViolation(actor, violationId, parsed.data.reason);
  } catch (error) {
    return mutationErrorState(
      error,
      "La contestation n'a pas pu être enregistrée.",
    );
  }

  revalidateViolationViews(violationId);
  redirect(`/infractions/${violationId}?succes=infraction_contestee`);
}

export async function resolveDisputeAction(
  _previousState: MutationFormState,
  formData: FormData,
): Promise<MutationFormState> {
  let violationId: string;

  try {
    const actor = await requireActionPermission(PERMISSIONS.INFRACTIONS_DISPUTE);
    const parsed = violationResolveDisputeSchema.safeParse({
      violationId: formData.get("violationId"),
      reason: formData.get("reason"),
    });

    if (!parsed.success) {
      return {
        error: "Vérifiez la note de clôture.",
        fieldErrors: fieldErrorsFromZod(parsed.error),
      };
    }

    violationId = parsed.data.violationId;
    await resolveViolationDispute(actor, violationId, parsed.data.reason);
  } catch (error) {
    return mutationErrorState(
      error,
      "La clôture de la contestation a échoué.",
    );
  }

  revalidateViolationViews(violationId);
  redirect(`/infractions/${violationId}?succes=contestation_cloturee`);
}
