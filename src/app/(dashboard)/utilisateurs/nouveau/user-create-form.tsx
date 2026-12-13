"use client";

import { useActionState } from "react";
import Link from "next/link";
import { KeyRound, Loader2, ShieldCheck, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError, FormAlert } from "@/components/shared/form-alert";
import { createUserAction } from "@/features/users/user.actions";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, ROLES } from "@/types/domain";

export function UserCreateForm() {
  const [state, formAction, pending] = useActionState(
    createUserAction,
    undefined,
  );
  const errors = state?.fieldErrors;

  const fieldProps = (name: string) => ({
    "aria-invalid": Boolean(errors?.[name]?.length),
    "aria-describedby": errors?.[name]?.length ? `${name}-error` : undefined,
  });

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <FormAlert message={state?.error} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <UserPlus className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Identité du compte</h2>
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
              autoComplete="email"
              required
              maxLength={254}
              placeholder="agent@sigsir.cd"
              className="h-10 rounded-lg bg-card px-3"
              disabled={pending}
              {...fieldProps("email")}
            />
            <FieldError messages={errors?.email} id="email-error" />
          </div>

          <div className="mt-4 flex flex-col gap-1.5">
            <Label htmlFor="role">Rôle</Label>
            <select
              id="role"
              name="role"
              defaultValue="OFFICER"
              disabled={pending}
              aria-describedby="role-hint"
              className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]}
                </option>
              ))}
            </select>
            <p id="role-hint" className="text-[10px] text-muted-foreground">
              Le rôle détermine les modules accessibles. Un conducteur n&apos;a
              accès qu&apos;à son espace personnel.
            </p>
            <FieldError messages={errors?.role} id="role-error" />
          </div>

          <div className="mt-6 mb-4 flex items-center gap-2 border-t border-border pt-5">
            <KeyRound className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Mot de passe initial</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password">Mot de passe</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={10}
                maxLength={128}
                className="h-10 rounded-lg bg-card px-3"
                disabled={pending}
                {...fieldProps("password")}
              />
              <FieldError messages={errors?.password} id="password-error" />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={10}
                maxLength={128}
                className="h-10 rounded-lg bg-card px-3"
                disabled={pending}
                {...fieldProps("confirmPassword")}
              />
              <FieldError
                messages={errors?.confirmPassword}
                id="confirmPassword-error"
              />
            </div>
          </div>

          <p className="mt-2 text-[10px] leading-4 text-muted-foreground">
            Au moins 10 caractères, avec une majuscule, une minuscule et un
            chiffre. Le mot de passe est haché par Better Auth avant écriture ;
            il n&apos;est jamais stocké ni affiché en clair.
          </p>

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
                <UserPlus className="size-4" aria-hidden="true" />
              )}
              {pending ? "Création…" : "Créer le compte"}
            </Button>
          </div>
        </section>

        <aside className="flex flex-col gap-4">
          <section className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
              <h2 className="text-sm font-semibold">Règles de sécurité</h2>
            </div>
            <ul className="mt-3 flex flex-col gap-2.5 text-[11px] leading-4 text-muted-foreground">
              <li>Le rôle et le statut sont contrôlés côté serveur.</li>
              <li>Une adresse e-mail ne peut être utilisée qu&apos;une fois.</li>
              <li>
                Le mot de passe transite uniquement vers le serveur et est haché
                par Better Auth.
              </li>
              <li>
                Un administrateur ne peut pas désactiver son propre compte ni
                retirer ses droits.
              </li>
            </ul>
          </section>

          <section className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <h2 className="text-xs font-semibold">Rôles disponibles</h2>
            <dl className="mt-3 flex flex-col gap-3">
              {ROLES.map((role) => (
                <div key={role}>
                  <dt className="text-[11px] font-medium">
                    {ROLE_LABELS[role]}
                  </dt>
                  <dd className="mt-0.5 text-[10px] leading-4 text-muted-foreground">
                    {ROLE_DESCRIPTIONS[role]}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </aside>
      </div>
    </form>
  );
}
