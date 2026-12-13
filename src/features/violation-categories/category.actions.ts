"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { mutationErrorState } from "@/lib/action-errors";
import type { MutationFormState } from "@/lib/action-state";
import { requireActionPermission } from "@/lib/auth/guard";
import { fieldErrorsFromZod } from "@/lib/validations/utils";
import { PERMISSIONS } from "@/lib/permissions";
import {
  categoryInputSchema,
  categoryStatusSchema,
} from "@/features/violation-categories/category.validation";
import {
  createCategory,
  deleteCategory,
  setCategoryActive,
  updateCategory,
} from "@/features/violation-categories/category.service";

const categoryIdSchema = z.object({
  categoryId: z.string().min(1, "Identifiant de catégorie manquant."),
});

function readCategoryInput(formData: FormData) {
  return {
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    fineAmount: formData.get("fineAmount"),
  };
}

function revalidateCategoryViews(categoryId?: string) {
  revalidatePath("/types-infractions");
  revalidatePath("/dashboard");
  if (categoryId) revalidatePath(`/types-infractions/${categoryId}`);
}

export async function createCategoryAction(
  _previousState: MutationFormState,
  formData: FormData,
): Promise<MutationFormState> {
  let categoryId: string;

  try {
    const actor = await requireActionPermission(PERMISSIONS.CATEGORIES_MANAGE);
    const parsed = categoryInputSchema.safeParse(readCategoryInput(formData));

    if (!parsed.success) {
      return {
        error: "Vérifiez les champs du formulaire.",
        fieldErrors: fieldErrorsFromZod(parsed.error),
      };
    }

    const result = await createCategory(actor, parsed.data);
    categoryId = result.id;
  } catch (error) {
    return mutationErrorState(
      error,
      "La catégorie n'a pas pu être créée. Aucune modification n'a été enregistrée.",
    );
  }

  revalidateCategoryViews(categoryId);
  redirect(`/types-infractions/${categoryId}?succes=categorie_creee`);
}

export async function updateCategoryAction(
  _previousState: MutationFormState,
  formData: FormData,
): Promise<MutationFormState> {
  let categoryId: string;

  try {
    const actor = await requireActionPermission(PERMISSIONS.CATEGORIES_MANAGE);
    const parsedId = categoryIdSchema.safeParse({
      categoryId: formData.get("categoryId"),
    });

    if (!parsedId.success) {
      return {
        error: "Identifiant de catégorie manquant.",
        fieldErrors: fieldErrorsFromZod(parsedId.error),
      };
    }

    categoryId = parsedId.data.categoryId;
    const parsed = categoryInputSchema.safeParse(readCategoryInput(formData));

    if (!parsed.success) {
      return {
        error: "Vérifiez les champs du formulaire.",
        fieldErrors: fieldErrorsFromZod(parsed.error),
      };
    }

    await updateCategory(actor, categoryId, parsed.data);
  } catch (error) {
    return mutationErrorState(
      error,
      "La catégorie n'a pas pu être modifiée. Aucune modification n'a été enregistrée.",
    );
  }

  revalidateCategoryViews(categoryId);
  redirect(`/types-infractions/${categoryId}?succes=categorie_modifiee`);
}

export async function toggleCategoryStatusAction(
  _previousState: MutationFormState,
  formData: FormData,
): Promise<MutationFormState> {
  let categoryId: string;
  let nextActive: boolean;

  try {
    const actor = await requireActionPermission(PERMISSIONS.CATEGORIES_MANAGE);
    const parsed = categoryStatusSchema.safeParse({
      categoryId: formData.get("categoryId"),
      nextActive: formData.get("nextActive"),
    });

    if (!parsed.success) {
      return {
        error: "Paramètres de statut invalides.",
        fieldErrors: fieldErrorsFromZod(parsed.error),
      };
    }

    categoryId = parsed.data.categoryId;
    nextActive = parsed.data.nextActive;
    await setCategoryActive(actor, categoryId, nextActive);
  } catch (error) {
    return mutationErrorState(
      error,
      "Le statut de la catégorie n'a pas pu être modifié.",
    );
  }

  revalidateCategoryViews(categoryId);
  redirect(
    `/types-infractions/${categoryId}?succes=${nextActive ? "categorie_activee" : "categorie_desactivee"}`,
  );
}

export async function deleteCategoryAction(
  _previousState: MutationFormState,
  formData: FormData,
): Promise<MutationFormState> {
  try {
    const actor = await requireActionPermission(PERMISSIONS.CATEGORIES_MANAGE);
    const parsed = categoryIdSchema.safeParse({
      categoryId: formData.get("categoryId"),
    });

    if (!parsed.success) {
      return { error: "Identifiant de catégorie manquant." };
    }

    await deleteCategory(actor, parsed.data.categoryId);
  } catch (error) {
    return mutationErrorState(
      error,
      "La catégorie n'a pas pu être supprimée.",
    );
  }

  revalidateCategoryViews();
  redirect("/types-infractions?succes=categorie_supprimee");
}
