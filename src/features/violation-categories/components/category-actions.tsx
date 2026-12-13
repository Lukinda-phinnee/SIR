"use client";

import { useActionState } from "react";
import { Loader2, Power, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { FormAlert } from "@/components/shared/form-alert";
import {
  deleteCategoryAction,
  toggleCategoryStatusAction,
} from "@/features/violation-categories/category.actions";

export function CategoryStatusButton({
  categoryId,
  categoryName,
  isActive,
}: {
  categoryId: string;
  categoryName: string;
  isActive: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    toggleCategoryStatusAction,
    undefined,
  );

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="h-9 gap-2 rounded-lg bg-card"
        >
          <Power className="size-4" aria-hidden="true" />
          {isActive ? "Désactiver" : "Activer"}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {isActive ? "Désactiver" : "Activer"} cette catégorie ?
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isActive
              ? `« ${categoryName} » ne pourra plus être sélectionnée pour de nouvelles infractions. Les infractions et montants historiques restent inchangés.`
              : `« ${categoryName} » redeviendra sélectionnable pour de nouvelles infractions.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <form action={formAction} className="flex flex-col gap-3">
          <input type="hidden" name="categoryId" value={categoryId} />
          <input
            type="hidden"
            name="nextActive"
            value={isActive ? "false" : "true"}
          />
          <FormAlert message={state?.error} />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Annuler</AlertDialogCancel>
            <Button
              type="submit"
              className="h-9 gap-2 rounded-lg"
              disabled={pending}
            >
              {pending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Power className="size-4" aria-hidden="true" />
              )}
              {pending
                ? "Enregistrement…"
                : isActive
                  ? "Désactiver"
                  : "Activer"}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function CategoryDeleteButton({
  categoryId,
  categoryName,
}: {
  categoryId: string;
  categoryName: string;
}) {
  const [state, formAction, pending] = useActionState(
    deleteCategoryAction,
    undefined,
  );

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="h-9 gap-2 rounded-lg border-critical/20 bg-card text-critical hover:bg-critical-container"
        >
          <Trash2 className="size-4" aria-hidden="true" />
          Supprimer
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Supprimer cette catégorie ?</AlertDialogTitle>
          <AlertDialogDescription>
            « {categoryName} » ne possède aucune infraction. Cette action est
            définitive et sera enregistrée dans le journal d&apos;activités.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <form action={formAction} className="flex flex-col gap-3">
          <input type="hidden" name="categoryId" value={categoryId} />
          <FormAlert message={state?.error} />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Annuler</AlertDialogCancel>
            <Button
              type="submit"
              variant="destructive"
              className="h-9 gap-2 rounded-lg"
              disabled={pending}
            >
              {pending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="size-4" aria-hidden="true" />
              )}
              {pending ? "Suppression…" : "Supprimer définitivement"}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
