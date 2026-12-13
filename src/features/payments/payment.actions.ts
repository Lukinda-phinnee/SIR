"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { mutationErrorState } from "@/lib/action-errors";
import type { MutationFormState } from "@/lib/action-state";
import { requireActionPermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";
import { fieldErrorsFromZod } from "@/lib/validations/utils";
import {
  paymentCreateSchema,
  paymentLookupSchema,
  paymentRefundSchema,
} from "@/features/payments/payment.validation";
import {
  getPaymentRegistrationPreview,
  refundPayment,
  registerPayment,
  type PaymentPreview,
} from "@/features/payments/payment.service";

function revalidatePaymentViews(paymentId?: string, violationId?: string) {
  revalidatePath("/paiements");
  revalidatePath("/dashboard");
  revalidatePath("/infractions");
  revalidatePath("/espace-conducteur");
  if (paymentId) revalidatePath(`/paiements/${paymentId}`);
  if (violationId) revalidatePath(`/infractions/${violationId}`);
}

export async function lookupViolationForPaymentAction(
  reference: string,
): Promise<{ preview: PaymentPreview; error?: never } | { error: string }> {
  try {
    const actor = await requireActionPermission(PERMISSIONS.PAYMENTS_CREATE);
    const parsed = paymentLookupSchema.safeParse({
      violationReference: reference,
    });

    if (!parsed.success) {
      return {
        error:
          parsed.error.issues[0]?.message ??
          "Référence d'infraction invalide.",
      };
    }

    const preview = await getPaymentRegistrationPreview(
      actor,
      parsed.data.violationReference,
    );

    return { preview };
  } catch (error) {
    return {
      error:
        mutationErrorState(
          error,
          "La recherche de l'infraction a échoué.",
        )?.error ?? "La recherche de l'infraction a échoué.",
    };
  }
}

export async function createPaymentAction(
  _previousState: MutationFormState,
  formData: FormData,
): Promise<MutationFormState> {
  let paymentId: string;
  let violationId: string;
  let created = true;

  try {
    const actor = await requireActionPermission(PERMISSIONS.PAYMENTS_CREATE);
    const parsed = paymentCreateSchema.safeParse({
      violationReference: formData.get("violationReference"),
      amount: formData.get("amount"),
      paymentMethod: formData.get("paymentMethod"),
      notes: formData.get("notes") ?? "",
      idempotencyKey: formData.get("idempotencyKey"),
      confirmed: formData.get("confirmed"),
    });

    if (!parsed.success) {
      return {
        error: "Vérifiez les informations du paiement.",
        fieldErrors: fieldErrorsFromZod(parsed.error),
      };
    }

    const result = await registerPayment(actor, parsed.data);
    paymentId = result.id;
    violationId = result.violationId;
    created = result.created;
  } catch (error) {
    return mutationErrorState(
      error,
      "Le paiement n'a pas pu être enregistré. Aucune donnée n'a été conservée.",
    );
  }

  revalidatePaymentViews(paymentId, violationId);
  redirect(
    `/paiements/${paymentId}?succes=${
      created ? "paiement_enregistre" : "paiement_deja_enregistre"
    }`,
  );
}

export async function refundPaymentAction(
  _previousState: MutationFormState,
  formData: FormData,
): Promise<MutationFormState> {
  let paymentId: string;
  let violationId: string;

  try {
    const actor = await requireActionPermission(PERMISSIONS.PAYMENTS_REFUND);
    const parsed = paymentRefundSchema.safeParse({
      paymentId: formData.get("paymentId"),
      reason: formData.get("reason"),
      idempotencyKey: formData.get("idempotencyKey"),
      confirmed: formData.get("confirmed"),
    });

    if (!parsed.success) {
      return {
        error: "Vérifiez le motif du remboursement.",
        fieldErrors: fieldErrorsFromZod(parsed.error),
      };
    }

    const result = await refundPayment(actor, parsed.data);
    paymentId = result.paymentId;
    violationId = result.violationId;
  } catch (error) {
    return mutationErrorState(
      error,
      "Le remboursement n'a pas pu être enregistré. Aucune donnée n'a été conservée.",
    );
  }

  revalidatePaymentViews(paymentId, violationId);
  redirect(`/paiements/${paymentId}?succes=paiement_rembourse`);
}
