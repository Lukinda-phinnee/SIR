"use client";

import { useActionState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError, FormAlert } from "@/components/shared/form-alert";
import { formatDateInput } from "@/lib/format";
import type { DriverDetails } from "@/features/drivers/driver.service";
import {
  createDriverAction,
  updateDriverAction,
} from "@/features/drivers/driver.actions";

type DriverFormProps = {
  mode: "create" | "edit";
  continueViolation?: boolean;
  driver?: Pick<
    DriverDetails,
    | "id"
    | "firstName"
    | "lastName"
    | "driverLicenseNumber"
    | "nationalIdNumber"
    | "photoData"
    | "phone"
    | "address"
    | "dateOfBirth"
    | "account"
  >;
};

export function DriverForm({
  mode,
  driver,
  continueViolation = false,
}: DriverFormProps) {
  const action = mode === "create" ? createDriverAction : updateDriverAction;
  const [state, formAction, pending] = useActionState(action, undefined);
  const errors = state?.fieldErrors;

  const fieldProps = (name: string) => ({
    "aria-invalid": Boolean(errors?.[name]?.length),
    "aria-describedby": errors?.[name]?.length ? `${name}-error` : undefined,
  });

  return (
    <form
      id="driver-form"
      action={formAction}
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        if (pending) event.preventDefault();
      }}
    >
      <FormAlert message={state?.error} />

      {mode === "create" && continueViolation ? (
        <input type="hidden" name="continueViolation" value="true" />
      ) : null}

      {mode === "edit" && driver ? (
        <input type="hidden" name="driverId" value={driver.id} />
      ) : null}

      {driver?.account ? (
        <div className="rounded-lg border border-primary-container bg-primary-container/50 px-3 py-2.5 text-[11px] leading-5 text-on-primary-container">
          Compte historique lié (connexion désactivée) :{" "}
          <strong>{driver.account.email}</strong>. La mise à jour du dossier
          synchronise le nom de ce compte conservé.
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="firstName">Prénom</Label>
          <Input
            id="firstName"
            name="firstName"
            defaultValue={driver?.firstName}
            placeholder="Sarah"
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
            defaultValue={driver?.lastName}
            placeholder="Martin"
            required
            maxLength={80}
            className="h-10 rounded-lg bg-card px-3"
            disabled={pending}
            {...fieldProps("lastName")}
          />
          <FieldError messages={errors?.lastName} id="lastName-error" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="driverLicenseNumber">Numéro de permis</Label>
          <Input
            id="driverLicenseNumber"
            name="driverLicenseNumber"
            defaultValue={driver?.driverLicenseNumber ?? ""}
            placeholder="AA000000KN"
            autoComplete="off"
            maxLength={40}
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
            defaultValue={driver?.phone}
            placeholder="+243 81 000 00 00"
            autoComplete="tel"
            required
            maxLength={25}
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

          </Label>
          <Input
            id="dateOfBirth"
            name="dateOfBirth"
            type="date"
            defaultValue={
              driver?.dateOfBirth ? formatDateInput(driver.dateOfBirth) : ""
            }
            className="h-10 rounded-lg bg-card px-3"
            disabled={pending}
            {...fieldProps("dateOfBirth")}
          />
          <FieldError messages={errors?.dateOfBirth} id="dateOfBirth-error" />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="address">
            Adresse{" "}

          </Label>
          <Input
            id="address"
            name="address"
            defaultValue={driver?.address ?? ""}
            placeholder="Lubumbashi, RDC"
            maxLength={200}
            autoComplete="street-address"
            className="h-10 rounded-lg bg-card px-3"
            disabled={pending}
            {...fieldProps("address")}
          />
          <FieldError messages={errors?.address} id="address-error" />
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-border pt-5 sm:flex-row sm:justify-end">
        <Button asChild type="button" variant="outline" className="h-9 rounded-lg">
          <Link
            href={
              mode === "edit" && driver
                ? `/conducteurs/${driver.id}`
                : "/conducteurs"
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
              ? "Enregistrer le conducteur"
              : "Enregistrer les modifications"}
        </Button>
      </div>
    </form>
  );
}
