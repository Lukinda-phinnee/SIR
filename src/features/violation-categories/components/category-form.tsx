"use client";

import { useActionState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FieldError, FormAlert } from "@/components/shared/form-alert";
import type { CategoryDetails } from "@/features/violation-categories/category.service";
import {
  createCategoryAction,
  updateCategoryAction,
} from "@/features/violation-categories/category.actions";

type CategoryFormProps = {
  mode: "create" | "edit";
  category?: Pick<
    CategoryDetails,
    "id" | "name" | "description" | "fineAmount"
  >;
};

export function CategoryForm({ mode, category }: CategoryFormProps) {
  const action =
    mode === "create" ? createCategoryAction : updateCategoryAction;
  const [state, formAction, pending] = useActionState(action, undefined);
  const errors = state?.fieldErrors;

  const fieldProps = (name: string) => ({
    "aria-invalid": Boolean(errors?.[name]?.length),
    "aria-describedby": errors?.[name]?.length ? `${name}-error` : undefined,
  });

  return (
    <form
      action={formAction}
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        if (pending) event.preventDefault();
      }}
    >
      <FormAlert message={state?.error} />

      {mode === "edit" && category ? (
        <input type="hidden" name="categoryId" value={category.id} />
      ) : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="name">Nom de la catégorie</Label>
        <Input
          id="name"
          name="name"
          defaultValue={category?.name}
          placeholder="Excès de vitesse"
          required
          maxLength={80}
          className="h-10 rounded-lg bg-card px-3"
          disabled={pending}
          {...fieldProps("name")}
        />
        <FieldError messages={errors?.name} id="name-error" />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="description">
          Description{" "}
          <span className="font-normal text-muted-foreground">(facultatif)</span>
        </Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={category?.description ?? ""}
          placeholder="Décrivez le comportement sanctionné…"
          rows={4}
          maxLength={500}
          className="rounded-lg bg-card"
          disabled={pending}
          {...fieldProps("description")}
        />
        <FieldError messages={errors?.description} id="description-error" />
      </div>

      <div className="flex flex-col gap-1.5 sm:max-w-xs">
        <Label htmlFor="fineAmount">Montant de l&apos;amende (€)</Label>
        <Input
          id="fineAmount"
          name="fineAmount"
          type="number"
          inputMode="decimal"
          min="0.01"
          max="999999.99"
          step="0.01"
          defaultValue={category?.fineAmount}
          placeholder="135.00"
          required
          className="h-10 rounded-lg bg-card px-3 tabular-nums"
          disabled={pending}
          {...fieldProps("fineAmount")}
        />
        <p className="text-[11px] leading-4 text-muted-foreground">
          Le tarif est copié dans chaque nouvelle infraction. Modifier ce
          montant ne change jamais les montants historiques.
        </p>
        <FieldError messages={errors?.fineAmount} id="fineAmount-error" />
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-border pt-5 sm:flex-row sm:justify-end">
        <Button asChild type="button" variant="outline" className="h-9 rounded-lg">
          <Link
            href={
              mode === "edit" && category
                ? `/types-infractions/${category.id}`
                : "/types-infractions"
            }
          >
            Annuler
          </Link>
        </Button>
        <Button
          type="submit"
          className="h-9 gap-2 rounded-lg bg-primary px-4 hover:bg-primary-hover"
          disabled={pending}
        >
          {pending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="size-4" aria-hidden="true" />
          )}
          {pending
            ? "Enregistrement…"
            : mode === "create"
              ? "Créer la catégorie"
              : "Enregistrer les modifications"}
        </Button>
      </div>
    </form>
  );
}
