"use client";

import { useActionState } from "react";
import { Link2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError, FormAlert } from "@/components/shared/form-alert";
import { linkDriverAccountAction } from "@/features/drivers/driver.actions";

export function LinkDriverAccountForm({ driverId }: { driverId: string }) {
  const [state, formAction, pending] = useActionState(
    linkDriverAccountAction,
    undefined,
  );
  const errors = state?.fieldErrors;

  return (
    <form action={formAction} noValidate className="flex flex-col gap-3">
      <FormAlert message={state?.error} />
      <input type="hidden" name="driverId" value={driverId} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="link-email">Adresse e-mail du compte conducteur</Label>
        <Input
          id="link-email"
          name="email"
          type="email"
          placeholder="conducteur@exemple.local"
          autoComplete="off"
          required
          className="h-10 rounded-lg bg-card px-3"
          disabled={pending}
          aria-invalid={Boolean(errors?.email?.length)}
          aria-describedby={errors?.email?.length ? "link-email-error" : undefined}
        />
        <FieldError messages={errors?.email} id="link-email-error" />
      </div>
      <p className="text-[11px] leading-4 text-muted-foreground">
        Le compte doit avoir le rôle Conducteur, être actif et ne pas déjà être
        lié à un autre dossier.
      </p>
      <Button
        type="submit"
        variant="outline"
        className="h-9 w-max gap-2 rounded-lg bg-card"
        disabled={pending}
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Link2 className="size-4" aria-hidden="true" />
        )}
        {pending ? "Liaison…" : "Lier le compte portail"}
      </Button>
    </form>
  );
}
