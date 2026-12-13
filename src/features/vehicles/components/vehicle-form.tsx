"use client";

import { useActionState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError, FormAlert } from "@/components/shared/form-alert";
import {
  VEHICLE_TYPES,
  VEHICLE_TYPE_LABELS,
  type VehicleType,
} from "@/types/domain";
import type {
  DriverOption,
} from "@/features/drivers/driver.service";
import type { VehicleDetails } from "@/features/vehicles/vehicle.service";
import {
  createVehicleAction,
  updateVehicleAction,
} from "@/features/vehicles/vehicle.actions";

type VehicleFormProps = {
  mode: "create" | "edit";
  driverOptions: DriverOption[];
  vehicle?: Pick<
    VehicleDetails,
    | "id"
    | "registrationNumber"
    | "make"
    | "model"
    | "color"
    | "vehicleType"
    | "driver"
  >;
};

export function VehicleForm({
  mode,
  driverOptions,
  vehicle,
}: VehicleFormProps) {
  const action = mode === "create" ? createVehicleAction : updateVehicleAction;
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

      {mode === "edit" && vehicle ? (
        <input type="hidden" name="vehicleId" value={vehicle.id} />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="registrationNumber">Immatriculation</Label>
          <Input
            id="registrationNumber"
            name="registrationNumber"
            defaultValue={vehicle?.registrationNumber}
            placeholder="AB-482-CD"
            required
            maxLength={20}
            className="h-10 rounded-lg bg-card px-3 font-mono text-[13px] uppercase"
            disabled={pending}
            {...fieldProps("registrationNumber")}
          />
          <FieldError
            messages={errors?.registrationNumber}
            id="registrationNumber-error"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="vehicleType">Type de véhicule</Label>
          <select
            id="vehicleType"
            name="vehicleType"
            defaultValue={vehicle?.vehicleType ?? "CAR"}
            className="h-10 rounded-lg border border-input bg-card px-3 text-sm focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            disabled={pending}
            aria-invalid={Boolean(errors?.vehicleType?.length)}
            aria-describedby={
              errors?.vehicleType?.length ? "vehicleType-error" : undefined
            }
          >
            {VEHICLE_TYPES.map((type) => (
              <option key={type} value={type}>
                {VEHICLE_TYPE_LABELS[type as VehicleType]}
              </option>
            ))}
          </select>
          <FieldError messages={errors?.vehicleType} id="vehicleType-error" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="make">Marque</Label>
          <Input
            id="make"
            name="make"
            defaultValue={vehicle?.make}
            placeholder="Toyota"
            required
            maxLength={50}
            className="h-10 rounded-lg bg-card px-3"
            disabled={pending}
            {...fieldProps("make")}
          />
          <FieldError messages={errors?.make} id="make-error" />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="model">Modèle</Label>
          <Input
            id="model"
            name="model"
            defaultValue={vehicle?.model}
            placeholder="Corolla"
            required
            maxLength={50}
            className="h-10 rounded-lg bg-card px-3"
            disabled={pending}
            {...fieldProps("model")}
          />
          <FieldError messages={errors?.model} id="model-error" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="color">Couleur</Label>
          <Input
            id="color"
            name="color"
            defaultValue={vehicle?.color}
            placeholder="Gris"
            required
            maxLength={30}
            className="h-10 rounded-lg bg-card px-3"
            disabled={pending}
            {...fieldProps("color")}
          />
          <FieldError messages={errors?.color} id="color-error" />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="driverId">Conducteur associé</Label>
          <select
            id="driverId"
            name="driverId"
            defaultValue={vehicle?.driver.id}
            required
            className="h-10 rounded-lg border border-input bg-card px-3 text-sm focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            disabled={pending}
            aria-invalid={Boolean(errors?.driverId?.length)}
            aria-describedby={
              errors?.driverId?.length ? "driverId-error" : undefined
            }
          >
            <option value="">Sélectionner un conducteur…</option>
            {driverOptions.map((driver) => (
              <option key={driver.id} value={driver.id}>
                {driver.label} · {driver.driverLicenseNumber}
              </option>
            ))}
          </select>
          <FieldError messages={errors?.driverId} id="driverId-error" />
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-border pt-5 sm:flex-row sm:justify-end">
        <Button asChild variant="outline" className="h-9 rounded-lg">
          <Link
            href={
              mode === "edit" && vehicle
                ? `/vehicules/${vehicle.id}`
                : "/vehicules"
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
              ? "Enregistrer le véhicule"
              : "Enregistrer les modifications"}
        </Button>
      </div>
    </form>
  );
}
