"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { mutationErrorState } from "@/lib/action-errors";
import type { MutationFormState } from "@/lib/action-state";
import { requireActionPermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";
import { fieldErrorsFromZod } from "@/lib/validations/utils";
import {
  userCreateSchema,
  userStatusSchema,
  userUpdateSchema,
} from "@/features/users/user.validation";
import {
  createManagedUser,
  setManagedUserActive,
  updateManagedUser,
} from "@/features/users/user.service";

function revalidateUserViews(userId?: string) {
  revalidatePath("/utilisateurs");
  revalidatePath("/dashboard");
  if (userId) revalidatePath(`/utilisateurs/${userId}`);
}

export async function createUserAction(
  _previousState: MutationFormState,
  formData: FormData,
): Promise<MutationFormState> {
  let userId: string;

  try {
    const actor = await requireActionPermission(PERMISSIONS.USERS_MANAGE);
    const parsed = userCreateSchema.safeParse({
      firstName: formData.get("firstName"),
      lastName: formData.get("lastName"),
      email: formData.get("email"),
      password: formData.get("password"),
      confirmPassword: formData.get("confirmPassword"),
      role: formData.get("role"),
    });

    if (!parsed.success) {
      return {
        error: "Vérifiez les informations du compte.",
        fieldErrors: fieldErrorsFromZod(parsed.error),
      };
    }

    const result = await createManagedUser(actor, parsed.data);
    userId = result.id;
  } catch (error) {
    return mutationErrorState(
      error,
      "Le compte n'a pas pu être créé. Aucune donnée n'a été conservée.",
    );
  }

  revalidateUserViews(userId);
  redirect(`/utilisateurs/${userId}?succes=utilisateur_cree`);
}

export async function updateUserAction(
  _previousState: MutationFormState,
  formData: FormData,
): Promise<MutationFormState> {
  let userId: string;
  let changed = true;

  try {
    const actor = await requireActionPermission(PERMISSIONS.USERS_MANAGE);
    const parsed = userUpdateSchema.safeParse({
      userId: formData.get("userId"),
      firstName: formData.get("firstName"),
      lastName: formData.get("lastName"),
      role: formData.get("role"),
    });

    if (!parsed.success) {
      return {
        error: "Vérifiez les informations du compte.",
        fieldErrors: fieldErrorsFromZod(parsed.error),
      };
    }

    const result = await updateManagedUser(actor, parsed.data);
    userId = parsed.data.userId;
    changed = result.changed;
  } catch (error) {
    return mutationErrorState(
      error,
      "Le compte n'a pas pu être modifié. Aucune donnée n'a été conservée.",
    );
  }

  revalidateUserViews(userId);
  if (!changed) redirect(`/utilisateurs/${userId}`);
  redirect(`/utilisateurs/${userId}?succes=utilisateur_modifie`);
}

export async function setUserActiveAction(
  _previousState: MutationFormState,
  formData: FormData,
): Promise<MutationFormState> {
  let userId: string;
  let isActive = true;

  try {
    const actor = await requireActionPermission(PERMISSIONS.USERS_MANAGE);
    const parsed = userStatusSchema.safeParse({
      userId: formData.get("userId"),
      isActive: formData.get("isActive"),
    });

    if (!parsed.success) {
      return {
        error: "Statut de compte invalide.",
        fieldErrors: fieldErrorsFromZod(parsed.error),
      };
    }

    userId = parsed.data.userId;
    isActive = parsed.data.isActive;
    await setManagedUserActive(actor, parsed.data);
  } catch (error) {
    return mutationErrorState(
      error,
      "Le statut du compte n'a pas pu être modifié.",
    );
  }

  revalidateUserViews(userId);
  redirect(
    `/utilisateurs/${userId}?succes=${
      isActive ? "utilisateur_active" : "utilisateur_desactive"
    }`,
  );
}
