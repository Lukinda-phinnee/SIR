"use client";

import { PLATE_TYPES, PLATE_LABELS } from "../vehicle-utils";





import type { DriverOption } from "@/features/drivers/driver.service";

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

import type { VehicleDetails } from "@/features/vehicles/vehicle.service";

import {

  createVehicleAction,

  updateVehicleAction,

} from "@/features/vehicles/vehicle.actions";



type VehicleFormProps = {

  drivers?: DriverOption[];

  mode: "create" | "edit";

  continueViolation?: boolean;

  continueDriverId?: string;

  defaultRegistrationNumber?: string;

  vehicle?: Pick<

    VehicleDetails,

    | "id"

    | "registrationNumber"

    | "make"

    | "model"

    | "color"

    | "vehicleType"

    | "ownerName"

    | "ownerPhone" | "ownerIdNumber"

    | "plateType" | "registrationPlace" | "chassisNumber" | "manufacturingYear"

    | "certificateReference" | "registrationDate" | "documentNotes" | "habitualDriverId"

  >;

};



export function VehicleForm({

  drivers = [],

  mode,

  continueViolation = false,

  continueDriverId,

  defaultRegistrationNumber,

  vehicle,

}: VehicleFormProps) {

  const action = mode === "create" ? createVehicleAction : updateVehicleAction;

  const [state, formAction, pending] = useActionState(action, undefined);

  const errors = state?.fieldErrors;



  const fieldProps = (name: string) => ({

    "aria-invalid": Boolean(errors?.[name]?.length),

    "aria-describedby": errors?.[name]?.length ? `${name}-error` : undefined,

  });



  const registrationDefaultValue = mode === "create" && defaultRegistrationNumber

    ? defaultRegistrationNumber

    : vehicle?.registrationNumber;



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



      {mode === "create" && continueViolation ? (

        <input type="hidden" name="continueViolation" value="true" />

      ) : null}

      {mode === "create" && continueDriverId ? (

        <input type="hidden" name="driverId" value={continueDriverId} />

      ) : null}

      {mode === "edit" && vehicle ? (

        <input type="hidden" name="vehicleId" value={vehicle.id} />

      ) : null}



      <h2 className="font-semibold">Identification du véhicule</h2>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="plateType">Type de plaque</Label>
        <select id="plateType" name="plateType" defaultValue={vehicle?.plateType ?? ""} className="h-10 rounded-lg border bg-card px-3">
          <option value="">Non précisé</option>
          {PLATE_TYPES.map(t => <option key={t} value={t}>{PLATE_LABELS[t]}</option>)}
        </select>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">

        <div className="flex flex-col gap-1.5">

          <Label htmlFor="registrationNumber">Immatriculation</Label>

          <Input

            id="registrationNumber"

            name="registrationNumber"

            defaultValue={registrationDefaultValue}

            placeholder="4821 AB 01 ou AB 482"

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



      <h2 className="font-semibold">Propriétaire enregistré</h2>

      <div className="grid gap-4 sm:grid-cols-2">

        <div className="flex flex-col gap-1.5">

          <Label htmlFor="ownerName">Nom du propriétaire</Label>

          <Input

            id="ownerName"

            name="ownerName"

            defaultValue={vehicle?.ownerName ?? ""}

            placeholder="Nom complet du propriétaire"

            required

            maxLength={100}

            className="h-10 rounded-lg bg-card px-3"

            disabled={pending}

            {...fieldProps("ownerName")}

          />

          <FieldError messages={errors?.ownerName} id="ownerName-error" />

        </div>



        <div className="flex flex-col gap-1.5">

          <Label htmlFor="ownerPhone">Téléphone du propriétaire</Label>

          <Input

            id="ownerPhone"

            name="ownerPhone"

            type="tel"

            defaultValue={vehicle?.ownerPhone ?? ""}

            placeholder="+243 …"

            required

            maxLength={30}

            className="h-10 rounded-lg bg-card px-3"

            disabled={pending}

            {...fieldProps("ownerPhone")}

          />

          <FieldError messages={errors?.ownerPhone} id="ownerPhone-error" />

        </div>

      </div>



      <div className="flex flex-col gap-1.5">
        <Label htmlFor="ownerIdNumber">Numéro de pièce d’identité du propriétaire</Label>
        <Input id="ownerIdNumber" name="ownerIdNumber" defaultValue={vehicle?.ownerIdNumber ?? ""} placeholder="Numéro de la pièce d’identité" maxLength={100} {...fieldProps("ownerIdNumber")} />
        <FieldError messages={errors?.ownerIdNumber} id="ownerIdNumber-error" />
      </div>
      <h2 className="font-semibold">Conducteur habituel</h2>

      <select name="habitualDriverId" aria-label="Conducteur habituel" defaultValue={vehicle?.habitualDriverId ?? ""} className="h-10 rounded-lg border bg-card px-3">

        <option value="">Non renseigné</option>

        {drivers.map(d => <option key={d.id} value={d.id}>{d.label} · {d.driverLicenseNumber}</option>)}

      </select>

      <div className="flex flex-col gap-1.5 sm:max-w-[calc(50%-0.5rem)]">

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



      <h2 className="font-semibold">Informations administratives</h2>

      <div className="grid gap-4 sm:grid-cols-2">

        {([

          ["registrationPlace", "Lieu d’immatriculation", vehicle?.registrationPlace, "text"],

          ["chassisNumber", "Numéro de châssis", vehicle?.chassisNumber, "text"],

          ["manufacturingYear", "Année de fabrication", vehicle?.manufacturingYear, "number"],

          ["certificateReference", "Référence de la carte rose", vehicle?.certificateReference, "text"],

          ["registrationDate", "Date d’immatriculation", vehicle?.registrationDate?.toISOString().slice(0,10), "date"],

          ["documentNotes", "Documents / assurance (observations)", vehicle?.documentNotes, "text"],

        ] as const).map(([name, label, value, type]) => (

          <div key={name} className="flex flex-col gap-1.5">

            <Label htmlFor={name}>{label}</Label>

            <Input id={name} name={name} type={type} defaultValue={value ?? ""} {...fieldProps(name)} />

            <FieldError messages={errors?.[name]} id={name + "-error"} />

          </div>

        ))}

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

