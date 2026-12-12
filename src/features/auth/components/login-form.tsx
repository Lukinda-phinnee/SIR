"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { loginAction } from "@/features/auth/actions/login";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError, FormAlert } from "@/components/shared/form-alert";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, undefined);
  const [showPassword, setShowPassword] = useState(false);

  const emailErrors = state?.fieldErrors?.email;
  const passwordErrors = state?.fieldErrors?.password;

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      <FormAlert message={state?.error} />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Adresse e-mail</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          placeholder="prenom.nom@sigsir.local"
          required
          aria-invalid={Boolean(emailErrors?.length)}
          aria-describedby={emailErrors?.length ? "email-error" : undefined}
          className="h-10 rounded-lg bg-card px-3"
          disabled={pending}
        />
        <FieldError messages={emailErrors} id="email-error" />
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="password">Mot de passe</Label>
          <span className="text-[11px] text-muted-foreground">
            10 caractères minimum
          </span>
        </div>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Votre mot de passe"
            required
            aria-invalid={Boolean(passwordErrors?.length)}
            aria-describedby={passwordErrors?.length ? "password-error" : undefined}
            className="h-10 rounded-lg bg-card pr-11 pl-3"
            disabled={pending}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={
              showPassword
                ? "Masquer le mot de passe"
                : "Afficher le mot de passe"
            }
          >
            {showPassword ? (
              <EyeOff className="size-4" aria-hidden="true" />
            ) : (
              <Eye className="size-4" aria-hidden="true" />
            )}
          </Button>
        </div>
        <FieldError messages={passwordErrors} id="password-error" />
      </div>

      <Button
        type="submit"
        className="mt-1 h-10 w-full gap-2 rounded-lg bg-primary text-sm font-medium text-primary-foreground hover:bg-primary-hover"
        disabled={pending}
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <LogIn className="size-4" aria-hidden="true" />
        )}
        {pending ? "Connexion en cours…" : "Se connecter"}
      </Button>

      <div className="border-t border-border pt-4 text-center">
        <p className="text-xs text-muted-foreground">
          Pas encore de compte conducteur ?{" "}
          <Link
            href="/register"
            className="font-medium text-primary hover:underline"
          >
            Créer un compte
          </Link>
        </p>
        <p className="mt-2 text-[11px] text-muted-foreground">
          Les comptes agents et administrateurs sont créés par
          l&apos;administration.
        </p>
      </div>
    </form>
  );
}
