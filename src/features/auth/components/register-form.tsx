"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Loader2, UserPlus } from "lucide-react";
import { registerAction } from "@/features/auth/actions/register";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError, FormAlert } from "@/components/shared/form-alert";

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(registerAction, undefined);
  const [showPassword, setShowPassword] = useState(false);

  const errors = state?.fieldErrors;
  const fieldProps = (name: string) => ({
    "aria-invalid": Boolean(errors?.[name]?.length),
    "aria-describedby": errors?.[name]?.length ? `${name}-error` : undefined,
  });

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      <FormAlert message={state?.error} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="firstName">Prénom</Label>
          <Input
            id="firstName"
            name="firstName"
            autoComplete="given-name"
            placeholder="Sarah"
            required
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
            placeholder="Martin"
            required
            className="h-10 rounded-lg bg-card px-3"
            disabled={pending}
            {...fieldProps("lastName")}
          />
          <FieldError messages={errors?.lastName} id="lastName-error" />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Adresse e-mail</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="prenom.nom@exemple.local"
          required
          className="h-10 rounded-lg bg-card px-3"
          disabled={pending}
          {...fieldProps("email")}
        />
        <FieldError messages={errors?.email} id="email-error" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="driverLicenseNumber">Numéro de permis</Label>
          <Input
            id="driverLicenseNumber"
            name="driverLicenseNumber"
            placeholder="RDC-2026-00123"
            autoComplete="off"
            required
            className="h-10 rounded-lg bg-card px-3 font-mono text-[13px] uppercase"
            disabled={pending}
            {...fieldProps("driverLicenseNumber")}
          />
          <FieldError
            messages={errors?.driverLicenseNumber}
            id="driverLicenseNumber-error"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="phone">Téléphone</Label>
          <Input
            id="phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="+243 81 000 00 00"
            required
            className="h-10 rounded-lg bg-card px-3"
            disabled={pending}
            {...fieldProps("phone")}
          />
          <FieldError messages={errors?.phone} id="phone-error" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="dateOfBirth">
            Date de naissance{" "}
            <span className="font-normal text-muted-foreground">(facultatif)</span>
          </Label>
          <Input
            id="dateOfBirth"
            name="dateOfBirth"
            type="date"
            autoComplete="bday"
            className="h-10 rounded-lg bg-card px-3"
            disabled={pending}
            {...fieldProps("dateOfBirth")}
          />
          <FieldError messages={errors?.dateOfBirth} id="dateOfBirth-error" />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="address">
            Adresse{" "}
            <span className="font-normal text-muted-foreground">(facultatif)</span>
          </Label>
          <Input
            id="address"
            name="address"
            autoComplete="street-address"
            placeholder="Lubumbashi, RDC"
            className="h-10 rounded-lg bg-card px-3"
            disabled={pending}
            {...fieldProps("address")}
          />
          <FieldError messages={errors?.address} id="address-error" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password">Mot de passe</Label>
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="10 caractères minimum"
              required
              className="h-10 rounded-lg bg-card pr-11 pl-3"
              disabled={pending}
              {...fieldProps("password")}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={
                showPassword
                  ? "Masquer les mots de passe"
                  : "Afficher les mots de passe"
              }
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </Button>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Au moins 10 caractères, une majuscule, une minuscule et un chiffre.
          </p>
          <FieldError messages={errors?.password} id="password-error" />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Répétez le mot de passe"
            required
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

      <Button
        type="submit"
        className="h-10 w-full gap-2 rounded-lg bg-primary text-sm font-medium text-primary-foreground hover:bg-primary-hover"
        disabled={pending}
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <UserPlus className="size-4" aria-hidden="true" />
        )}
        {pending ? "Création du compte…" : "Créer mon compte conducteur"}
      </Button>

      <p className="border-t border-border pt-4 text-center text-xs text-muted-foreground">
        Déjà inscrit ?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Se connecter
        </Link>
      </p>
    </form>
  );
}
