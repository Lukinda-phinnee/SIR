"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Loader2, Save, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError, FormAlert } from "@/components/shared/form-alert";
import { updateUserAction } from "@/features/users/user.actions";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, ROLES } from "@/types/domain";
import type { Role } from "@/types/domain";

type UserEditFormProps = {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  role: Role;
  isSelf: boolean;
};

export function UserEditForm({
  userId,
  firstName,
  lastName,
  email,
  role,
  isSelf,
}: UserEditFormProps) {
  const [state, formAction, pending] = useActionState(
    updateUserAction,
    undefined,
  );
  const errors = state?.fieldErrors;

  const fieldProps = (name: string) => ({
    "aria-invalid": Boolean(errors?.[name]?.length),
    "aria-describedby": errors?.[name]?.length ? `${name}-error` : undefined,
  });

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="userId" value={userId} />
      <FormAlert message={state?.error} />

      <section className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        <div className="mb-4 flex items-center gap-2">
          <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
          <h2 className="text-sm font-semibold">Identité et accès</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="firstName">Prénom</Label>
            <Input
              id="firstName"
              name="firstName"
              autoComplete="given-name"
              required
              maxLength={80}
              defaultValue={firstName}
              className="h-10 rounded-lg bg-card px-3"
              disabled={pending}
              {...fieldProps("firstName")}
            />
            <FieldError messages={errors?.firstName} id="firstName-error" />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="lastName">Nom</Label>
            <Input
              id="lastName"
              name="lastName"
              autoComplete="family-name"
              required
              maxLength={80}
              defaultValue={lastName}
              className="h-10 rounded-lg bg-card px-3"
              disabled={pending}
              {...fieldProps("lastName")}
            />
            <FieldError messages={errors?.lastName} id="lastName-error" />
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-1.5">
          <Label htmlFor="email">Adresse e-mail</Label>
          <Input
            id="email"
            name="email"
            type="email"
            value={email}
            readOnly
            disabled
            className="h-10 rounded-lg bg-muted/40 px-3 text-muted-foreground"
          />
          <p className="text-[10px] text-muted-foreground">
            L&apos;adresse e-mail sert d&apos;identifiant de connexion et
            n&apos;est pas modifiable dans ce module.
          </p>
        </div>

        <div className="mt-4 flex flex-col gap-1.5">
          <Label htmlFor="role">Rôle</Label>
          {isSelf ? (
            <>
              <input type="hidden" name="role" value="ADMIN" />
              <select
                id="role"
                value="ADMIN"
                disabled
                className="h-10 w-full appearance-none rounded-lg border border-input bg-muted/40 px-3 text-sm text-muted-foreground"
              >
                <option value="ADMIN">{ROLE_LABELS.ADMIN}</option>
              </select>
              <p className="text-[10px] text-muted-foreground">
                Vous ne pouvez pas retirer vos propres droits
                d&apos;administration.
              </p>
            </>
          ) : (
            <select
              id="role"
              name="role"
              defaultValue={role}
              disabled={pending}
              aria-describedby="role-hint"
              className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              {ROLES.map((option) => (
                <option key={option} value={option}>
                  {ROLE_LABELS[option]}
                </option>
              ))}
            </select>
          )}
          <p id="role-hint" className="text-[10px] text-muted-foreground">
            {ROLE_DESCRIPTIONS[isSelf ? "ADMIN" : role]}
          </p>
          <FieldError messages={errors?.role} id="role-error" />
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2 border-t border-border pt-5 sm:flex-row sm:justify-end">
          <Button asChild variant="outline" className="h-9 rounded-lg">
            <Link href="/utilisateurs">Annuler</Link>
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
            {pending ? "Enregistrement…" : "Enregistrer les modifications"}
          </Button>
        </div>
      </section>
    </form>
  );
}
