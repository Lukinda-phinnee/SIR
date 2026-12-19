"use client";



import { useActionState, useEffect, useState } from "react";

import Link from "next/link";

import {

  CarFront,

  Check,

  ClipboardCheck,


  Loader2,

  MapPin,

  Save,

  Search,

  Tags,

  UserRound,

} from "lucide-react";

import { Button } from "@/components/ui/button";

import { Input } from "@/components/ui/input";

import { Label } from "@/components/ui/label";

import { Textarea } from "@/components/ui/textarea";

import { FieldError, FormAlert } from "@/components/shared/form-alert";

import { formatCurrency } from "@/lib/format";

import { VEHICLE_TYPE_LABELS } from "@/types/domain";

import type { ViolationFormOptions } from "@/features/violations/violation.service";

import { createViolationAction } from "@/features/violations/violation.actions";
import { searchViolationDrivers } from "@/features/violations/driver-search.actions";
import { searchViolationVehicles } from "@/features/violations/vehicle-search.actions";



type ViolationRegistrationFormProps = {

  idempotencyKey: string;

  initialDate: string;

  initialTime: string;

  options: ViolationFormOptions;

  initialDriverId?: string;

  initialVehicleId?: string;

};



function SectionHeading({

  step,

  icon: Icon,

  title,


}: {

  step: string;

  icon: typeof CarFront;

  title: string;


}) {

  return (

    <div className="mb-4 flex items-start gap-3">

      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-container text-sm font-semibold text-on-primary-container">

        {step}

      </span>

      <div className="flex min-w-0 flex-col">

        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">

          <Icon className="size-4 text-primary" aria-hidden="true" />

          {title}

        </h2>

      </div>

    </div>

  );

}



export function ViolationRegistrationForm({

  idempotencyKey,

  initialDate,

  initialTime,

  options,

  initialDriverId,

  initialVehicleId,

}: ViolationRegistrationFormProps) {

  const initialVehicle = options.vehicles.find(

    (vehicle) => vehicle.id === initialVehicleId,

  );

  const initialDriver = options.drivers.find((driver) => driver.id === initialDriverId);

  const [state, formAction, pending] = useActionState(

    createViolationAction,

    undefined,

  );

  const [driverSearch, setDriverSearch] = useState("");
  const [driverResults, setDriverResults] = useState(options.drivers);
  const [driverSearchPending, setDriverSearchPending] = useState(false);
  const [manualDriver, setManualDriver] = useState(false);
  const [driverFirstName, setDriverFirstName] = useState("");
  const [driverLastName, setDriverLastName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [driverLicenseNumber, setDriverLicenseNumber] = useState("");

  const [selectedDriverId, setSelectedDriverId] = useState(

    initialDriver?.id ?? "",

  );

  const [vehicleSearch, setVehicleSearch] = useState("");
  const [vehicleResults, setVehicleResults] = useState(options.vehicles);
  const [vehicleSearchPending, setVehicleSearchPending] = useState(false);

  const [selectedVehicleId, setSelectedVehicleId] = useState(

    initialVehicle?.id ?? "",

  );

  const [categoryId, setCategoryId] = useState("");

  const [date, setDate] = useState(initialDate);

  const [time, setTime] = useState(initialTime);

  const [location, setLocation] = useState("");

  const [description, setDescription] = useState("");
  const [proofPhotos, setProofPhotos] = useState<[File | null, File | null]>([null, null]);

  const [confirmed, setConfirmed] = useState(false);



  const errors = state?.fieldErrors;



  useEffect(() => {
    const query = driverSearch.trim();
    if (query.length < 2) return;

    let active = true;
    const timer = window.setTimeout(() => {
      void searchViolationDrivers(query)
        .then((results) => { if (active) setDriverResults(results); })
        .catch(() => { if (active) setDriverResults([]); })
        .finally(() => { if (active) setDriverSearchPending(false); });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [driverSearch, options.drivers]);

  useEffect(() => {
    const query = vehicleSearch.trim();
    if (query.length < 2) return;

    let active = true;
    const timer = window.setTimeout(() => {
      void searchViolationVehicles(query)
        .then((results) => { if (active) setVehicleResults(results); })
        .catch(() => { if (active) setVehicleResults([]); })
        .finally(() => { if (active) setVehicleSearchPending(false); });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [vehicleSearch]);



  const selectedDriver = driverResults.find(
    (driver) => driver.id === selectedDriverId,
  ) ?? options.drivers.find((driver) => driver.id === selectedDriverId);
  const currentDriverName = selectedDriver?.label ?? `${driverFirstName} ${driverLastName}`.trim();

  const selectedVehicle = (vehicleResults.length ? vehicleResults : options.vehicles).find(

    (vehicle) => vehicle.id === selectedVehicleId,

  );

  const selectedCategory = options.categories.find(

    (category) => category.id === categoryId,

  );



  const fieldProps = (name: string) => ({

    "aria-invalid": Boolean(errors?.[name]?.length),

    "aria-describedby": errors?.[name]?.length ? `${name}-error` : undefined,

  });



  return (

    <form action={formAction} noValidate className="flex flex-col gap-4 font-sans text-sm">

      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />

      <input type="hidden" name="vehicleId" value={selectedVehicleId} />

      <input type="hidden" name="driverId" value={selectedDriverId} />



      <FormAlert message={state?.error} />



      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">

        <div className="flex flex-col gap-4">

          <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <SectionHeading
              step="A"
              icon={CarFront}
              title="Identification du véhicule"
            />

            <div className="flex flex-col gap-3">
              <div className="relative">
                <label htmlFor="vehicle-search" className="sr-only">Rechercher un véhicule contrôlé</label>
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  id="vehicle-search"
                  type="search"
                  role="combobox"
                  aria-autocomplete="list"
                  aria-expanded={vehicleSearch.trim().length >= 2}
                  aria-controls="vehicle-search-results"
                  value={vehicleSearch}
                  onChange={(event) => {
                    const value = event.target.value;
                    setVehicleSearch(value);
                    setSelectedVehicleId("");
                    setVehicleSearchPending(value.trim().length >= 2);
                    if (value.trim().length < 2) setVehicleResults([]);
                  }}
                  placeholder="Immatriculation, marque ou nom du propriétaire…"
                  className="h-11 rounded-lg border-2 border-blue-300 bg-blue-50 pl-9 text-slate-950 placeholder:text-slate-500 dark:border-blue-700 dark:bg-slate-950 dark:text-white"
                  disabled={pending}
                />
              </div>
              {vehicleSearch.trim().length >= 2 ? (
                <div id="vehicle-search-results" role="listbox" aria-label="Véhicules disponibles" className="flex max-h-64 flex-col gap-1 overflow-y-auto">
                  {vehicleSearchPending ? (
                    <p className="rounded-lg bg-background px-3 py-3 text-sm text-muted-foreground">Recherche des véhicules…</p>
                  ) : vehicleResults.length === 0 ? (
                    <p className="rounded-lg bg-background px-3 py-3 text-sm text-muted-foreground">
                      Aucun véhicule ne correspond. <Link href={`/vehicules/nouveau?continueViolation=true`} className="font-medium text-primary underline underline-offset-2">Enregistrer un véhicule et poursuivre</Link>.
                    </p>
                  ) : vehicleResults.map((vehicle) => {
                    const selected = vehicle.id === selectedVehicleId;
                    return (
                      <button key={vehicle.id} type="button" role="option" aria-selected={selected} onClick={() => { setSelectedVehicleId(vehicle.id); setVehicleResults([vehicle]); }} disabled={pending}
                        className={selected ? "flex items-center justify-between gap-3 rounded-lg border border-primary bg-primary-container/50 px-3 py-2 text-left" : "flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2 text-left hover:bg-background"}>
                        <span className="flex min-w-0 flex-col">
                          <span className="font-mono text-sm font-medium">{vehicle.registrationNumber}</span>
                          <span className="truncate text-sm text-muted-foreground">{vehicle.make} {vehicle.model} · {VEHICLE_TYPE_LABELS[vehicle.vehicleType]} · Propriétaire : {vehicle.ownerName ?? "Non renseigné"}</span>
                        </span>
                        {selected ? <Check className="size-4 shrink-0 text-primary" aria-hidden="true" /> : null}
                      </button>
                    );
                  })}
                </div>
              ) : null}
              <FieldError messages={errors?.vehicleId} id="vehicleId-error" />
            </div>

            {selectedVehicle ? (
              <div className="mt-4 rounded-lg border border-border bg-background p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-sm font-semibold">{selectedVehicle.registrationNumber}</p>
                  <span className="text-sm text-muted-foreground">{VEHICLE_TYPE_LABELS[selectedVehicle.vehicleType]}</span>
                </div>
                <dl className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                  <div><dt className="text-muted-foreground">Véhicule</dt><dd className="mt-0.5 font-medium">{selectedVehicle.make} {selectedVehicle.model}</dd></div>
                  <div><dt className="text-muted-foreground">Couleur</dt><dd className="mt-0.5 font-medium">{selectedVehicle.color}</dd></div>
                  <div><dt className="text-muted-foreground">Propriétaire enregistré</dt><dd className="mt-0.5 font-medium">{selectedVehicle.ownerName ?? "Non renseigné"}</dd></div>
                </dl>
              </div>
            ) : null}
          </section>

          <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <SectionHeading
              step="B"
              icon={UserRound}
              title="Identification du conducteur"
            />

            <div className="flex flex-col gap-3">
              {!manualDriver ? <>
                <div className="relative">
                  <label htmlFor="driver-search" className="sr-only">Rechercher le conducteur par nom, permis ou téléphone</label>
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input id="driver-search" type="search" role="combobox" aria-autocomplete="list" aria-expanded={driverSearch.trim().length >= 2} aria-controls="driver-search-results"
                    value={driverSearch} onChange={(event) => {
                      const value = event.target.value;
                      setDriverSearch(value);
                      setDriverSearchPending(value.trim().length >= 2);
                      if (value.trim().length < 2) setDriverResults(options.drivers);
                      setSelectedDriverId("");
                    }} placeholder="Nom, numéro de permis ou téléphone…"
                    className="h-11 rounded-lg border-2 border-blue-300 bg-blue-50 pl-9 text-slate-950 placeholder:text-slate-500 dark:border-blue-700 dark:bg-slate-950 dark:text-white" disabled={pending} />
                </div>
                {driverSearch.trim().length >= 2 ? (
                  <div id="driver-search-results" role="listbox" aria-label="Résultats des conducteurs" className="flex max-h-56 flex-col gap-1 overflow-y-auto">
                    {driverSearchPending ? <p className="px-3 py-3 text-sm text-muted-foreground">Recherche des dossiers…</p> : driverResults.length === 0 ? (
                      <p className="rounded-lg bg-background px-3 py-3 text-sm text-muted-foreground">Aucun résultat. Saisissez le conducteur manuellement.</p>
                    ) : driverResults.map((driver) => {
                      const selected = driver.id === selectedDriverId;
                      return <button key={driver.id} type="button" role="option" aria-selected={selected} onClick={() => { setSelectedDriverId(driver.id); setManualDriver(false); }} disabled={pending}
                        className={selected ? "flex items-center justify-between gap-3 rounded-lg border border-primary bg-primary-container/50 px-3 py-2 text-left" : "flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2 text-left hover:bg-background"}>
                        <span className="flex min-w-0 flex-col"><span className="truncate text-sm font-medium">{driver.label}</span><span className="text-sm text-muted-foreground">{driver.driverLicenseNumber || "Permis non renseigné"} · {driver.phone}</span></span>
                        {selected ? <Check className="size-4 text-primary" aria-hidden="true" /> : null}
                      </button>;
                    })}
                  </div>
                ) : null}
                <button type="button" onClick={() => { setManualDriver(true); setSelectedDriverId(""); }} className="w-fit text-sm font-medium text-primary underline underline-offset-2" disabled={pending}>Saisir un conducteur manuellement</button>
              </> : <>
                <div className="flex justify-end"><button type="button" onClick={() => setManualDriver(false)} className="text-sm text-primary underline underline-offset-2" disabled={pending}>Rechercher un dossier</button></div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5"><Label htmlFor="driverFirstName">Prénom</Label><Input id="driverFirstName" name="driverFirstName" value={driverFirstName} onChange={(event) => setDriverFirstName(event.target.value)} required maxLength={80} className="h-10 rounded-lg bg-background" disabled={pending} {...fieldProps("driverFirstName")} /><FieldError messages={errors?.driverFirstName} id="driverFirstName-error" /></div>
                  <div className="flex flex-col gap-1.5"><Label htmlFor="driverLastName">Nom</Label><Input id="driverLastName" name="driverLastName" value={driverLastName} onChange={(event) => setDriverLastName(event.target.value)} required maxLength={80} className="h-10 rounded-lg bg-background" disabled={pending} {...fieldProps("driverLastName")} /><FieldError messages={errors?.driverLastName} id="driverLastName-error" /></div>
                  <div className="flex flex-col gap-1.5"><Label htmlFor="driverPhone">Téléphone</Label><Input id="driverPhone" name="driverPhone" type="tel" value={driverPhone} onChange={(event) => setDriverPhone(event.target.value)} required maxLength={25} placeholder="+243…" className="h-10 rounded-lg bg-background" disabled={pending} {...fieldProps("driverPhone")} /><FieldError messages={errors?.driverPhone} id="driverPhone-error" /></div>
                  <div className="flex flex-col gap-1.5"><Label htmlFor="driverLicenseNumber">Numéro de permis <span className="font-normal text-muted-foreground">(si disponible)</span></Label><Input id="driverLicenseNumber" name="driverLicenseNumber" value={driverLicenseNumber} onChange={(event) => setDriverLicenseNumber(event.target.value)} maxLength={30} className="h-10 rounded-lg bg-background" disabled={pending} {...fieldProps("driverLicenseNumber")} /><FieldError messages={errors?.driverLicenseNumber} id="driverLicenseNumber-error" /></div>
                </div>
              </>}
              <FieldError messages={errors?.driverId} id="driverId-error" />
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-4 sm:p-5">

            <SectionHeading

              step="C"

              icon={Tags}

              title="Type d'infraction"

            />



            <div className="flex flex-col gap-1.5">

              <Label htmlFor="categoryId">Catégorie</Label>

              <select

                id="categoryId"

                name="categoryId"

                value={categoryId}

                onChange={(event) => setCategoryId(event.target.value)}

                disabled={pending}

                aria-invalid={Boolean(errors?.categoryId?.length)}

                aria-describedby={

                  errors?.categoryId?.length

                    ? "categoryId-error"

                    : undefined

                }

                className="h-11 rounded-lg border-2 border-blue-300 bg-blue-50 px-3 text-sm text-slate-950 dark:border-blue-700 dark:bg-slate-950 dark:text-white focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"

              >

                <option value="">Sélectionner une catégorie…</option>

                {options.categories.map((category) => (

                  <option key={category.id} value={category.id}>

                    {category.name} — {formatCurrency(category.fineAmount)}

                  </option>

                ))}

              </select>

              <FieldError messages={errors?.categoryId} id="categoryId-error" />

            </div>

          </section>



          <section className="rounded-xl border border-border bg-card p-4 sm:p-5">

            <SectionHeading

              step="D"

              icon={MapPin}

              title="Détails du constat"

            />



            <div className="grid gap-4 sm:grid-cols-2">

              <div className="flex flex-col gap-1.5">

                <Label htmlFor="date">Date de l&apos;infraction</Label>

                <Input

                  id="date"

                  name="date"

                  type="date"

                  value={date}

                  onChange={(event) => setDate(event.target.value)}

                  required

                  className="h-10 rounded-lg bg-card px-3"

                  disabled={pending}

                  {...fieldProps("date")}

                />

                <FieldError messages={errors?.date} id="date-error" />

              </div>

              <div className="flex flex-col gap-1.5">

                <Label htmlFor="time">Heure de l&apos;infraction</Label>

                <Input

                  id="time"

                  name="time"

                  type="time"

                  value={time}

                  onChange={(event) => setTime(event.target.value)}

                  required

                  className="h-10 rounded-lg bg-card px-3"

                  disabled={pending}

                  {...fieldProps("time")}

                />

                <FieldError messages={errors?.time} id="time-error" />

              </div>

            </div>



            <div className="mt-4 flex flex-col gap-1.5">

              <Label htmlFor="location">Lieu</Label>

              <Input

                id="location"

                name="location"

                value={location}

                onChange={(event) => setLocation(event.target.value)}

                placeholder="Ex. Avenue Lumumba, Lubumbashi"

                required

                maxLength={200}

                className="h-10 rounded-lg bg-card px-3"

                disabled={pending}

                {...fieldProps("location")}

              />

              <FieldError messages={errors?.location} id="location-error" />

            </div>



            <div className="mt-4 flex flex-col gap-1.5">

              <Label htmlFor="description">

                Observations{" "}

              </Label>

              <Textarea

                id="description"

                name="description"

                value={description}

                onChange={(event) => setDescription(event.target.value)}

                placeholder="Circonstances, éléments constatés, remarques…"

                rows={4}

                maxLength={1000}

                className="rounded-lg bg-card"

                disabled={pending}

                aria-invalid={Boolean(errors?.description?.length)}

                aria-describedby={

                  errors?.description?.length

                    ? "description-error"

                    : undefined

                }

              />

              <FieldError

                messages={errors?.description}

                id="description-error"

              />

            </div>

            <div className="mt-4 flex flex-col gap-2">
              <div>
                <Label>Preuves photographiques</Label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {[0, 1].map((index) => (
                  <label key={index} htmlFor={`evidencePhoto${index + 1}`} className="flex cursor-pointer flex-col gap-2 rounded-lg border border-dashed border-border bg-background p-3 text-sm hover:border-primary">
                    <span className="font-medium">Photo {index + 1} <span className="font-normal text-muted-foreground">· 1 Mo max.</span></span>
                    <Input id={`evidencePhoto${index + 1}`} name={`evidencePhoto${index + 1}`} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="h-auto cursor-pointer rounded-md bg-card px-2 py-2 text-sm" disabled={pending}
                      onChange={(event) => setProofPhotos((current) => {
                        const next: [File | null, File | null] = [...current];
                        next[index] = event.target.files?.[0] ?? null;
                        return next;
                      })} />
                    {proofPhotos[index] ? <span className="truncate text-sm text-muted-foreground">{proofPhotos[index].name}</span> : null}
                  </label>
                ))}
              </div>
            </div>

          </section>

        </div>



        <aside className="lg:col-span-1">

          <div className="sticky top-24 flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:p-5">

            <SectionHeading

              step="E"

              icon={ClipboardCheck}

              title="Vérification et confirmation"

            />



            <dl className="flex flex-col gap-3 text-sm">

              <div className="flex items-start justify-between gap-3 border-b border-border pb-2">

                <dt className="text-muted-foreground">Véhicule</dt>

                <dd className="max-w-[60%] text-right font-medium">

                  {selectedVehicle

                    ? `${selectedVehicle.registrationNumber} · ${selectedVehicle.make} ${selectedVehicle.model}`

                    : "Non sélectionné"}

                </dd>

              </div>

              <div className="flex items-start justify-between gap-3 border-b border-border pb-2">

                <dt className="text-muted-foreground">Conducteur</dt>

                <dd className="max-w-[60%] text-right font-medium">

                  {currentDriverName || "Non déterminé"}

                </dd>

              </div>

              <div className="flex items-start justify-between gap-3 border-b border-border pb-2">

                <dt className="text-muted-foreground">Catégorie</dt>

                <dd className="max-w-[60%] text-right font-medium">

                  {selectedCategory?.name ?? "Non sélectionnée"}

                </dd>

              </div>

              <div className="flex items-start justify-between gap-3 border-b border-border pb-2">

                <dt className="text-muted-foreground">Date et heure</dt>

                <dd className="text-right font-medium">

                  {date

                    ? `${date.split("-").reverse().join("/")} à ${time}`

                    : "Non renseignées"}

                </dd>

              </div>

              <div className="flex items-start justify-between gap-3 border-b border-border pb-2">

                <dt className="text-muted-foreground">Lieu</dt>

                <dd className="max-w-[60%] text-right font-medium">

                  {location || "Non renseigné"}

                </dd>

              </div>

              <div className="flex items-start justify-between gap-3">

                <dt className="text-muted-foreground">Montant figé</dt>

                <dd className="text-right text-base font-semibold tabular-nums">

                  {selectedCategory

                    ? formatCurrency(selectedCategory.fineAmount)

                    : "—"}

                </dd>

              </div>

            </dl>



            <div className="flex flex-col gap-1.5">

              <label className="flex items-start gap-2 text-sm leading-4">

                <input

                  type="checkbox"

                  name="confirmed"

                  value="true"

                  checked={confirmed}

                  onChange={(event) => setConfirmed(event.target.checked)}

                  disabled={pending}

                  className="mt-0.5 size-3.5 rounded border-border"

                  required

                  aria-invalid={Boolean(errors?.confirmed?.length)}

                  aria-describedby={

                    errors?.confirmed?.length ? "confirmed-error" : undefined

                  }

                />

                <span>

                  Je confirme avoir vérifié le véhicule, le conducteur, la

                  catégorie et le montant avant enregistrement.

                </span>

              </label>

              <FieldError

                messages={errors?.confirmed}

                id="confirmed-error"

              />

            </div>



            <Button

              type="submit"

              disabled={pending}

              className="h-10 w-full gap-2 rounded-lg bg-primary text-sm hover:bg-primary-hover"

            >

              {pending ? (

                <Loader2 className="size-4 animate-spin" aria-hidden="true" />

              ) : (

                <Save className="size-4" aria-hidden="true" />

              )}

              {pending ? "Enregistrement…" : "Enregistrer l'infraction"}

            </Button>

          </div>

        </aside>

      </div>

    </form>

  );

}

