"use client";

import { useActionState, useMemo, useState } from "react";
import {
  CarFront,
  Check,
  ClipboardCheck,
  FileText,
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

type ViolationRegistrationFormProps = {
  idempotencyKey: string;
  initialDate: string;
  initialTime: string;
  options: ViolationFormOptions;
};

function SectionHeading({
  step,
  icon: Icon,
  title,
  description,
}: {
  step: string;
  icon: typeof CarFront;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-container text-[11px] font-semibold text-on-primary-container">
        {step}
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Icon className="size-4 text-primary" aria-hidden="true" />
          {title}
        </h2>
        <p className="text-[11px] leading-4 text-muted-foreground">
          {description}
        </p>
      </div>
    </div>
  );
}

export function ViolationRegistrationForm({
  idempotencyKey,
  initialDate,
  initialTime,
  options,
}: ViolationRegistrationFormProps) {
  const [state, formAction, pending] = useActionState(
    createViolationAction,
    undefined,
  );
  const [vehicleSearch, setVehicleSearch] = useState("");
  const [selectedVehicleId, setSelectedVehicleId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [date, setDate] = useState(initialDate);
  const [time, setTime] = useState(initialTime);
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  const errors = state?.fieldErrors;

  const filteredVehicles = useMemo(() => {
    const normalized = vehicleSearch.trim().toLowerCase();
    const vehicles = normalized
      ? options.vehicles.filter((vehicle) =>
          [
            vehicle.registrationNumber,
            vehicle.make,
            vehicle.model,
            vehicle.driver.name,
          ].some((value) => value.toLowerCase().includes(normalized)),
        )
      : options.vehicles;

    return vehicles.slice(0, 8);
  }, [options.vehicles, vehicleSearch]);

  const selectedVehicle = options.vehicles.find(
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
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="vehicleId" value={selectedVehicleId} />

      <FormAlert message={state?.error} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <section className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <SectionHeading
              step="A"
              icon={CarFront}
              title="Identification du véhicule"
              description="Recherchez l'immatriculation, puis sélectionnez le véhicule contrôlé."
            />

            <div className="flex flex-col gap-3">
              <div className="relative">
                <label htmlFor="vehicle-search" className="sr-only">
                  Rechercher un véhicule par immatriculation
                </label>
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="vehicle-search"
                  type="search"
                  value={vehicleSearch}
                  onChange={(event) => setVehicleSearch(event.target.value)}
                  placeholder="Rechercher une immatriculation, marque ou conducteur…"
                  className="h-10 rounded-lg bg-background pl-9"
                  disabled={pending}
                />
              </div>

              <div
                className="flex max-h-64 flex-col gap-1 overflow-y-auto"
                role="listbox"
                aria-label="Véhicules disponibles"
              >
                {filteredVehicles.length === 0 ? (
                  <p className="rounded-lg bg-background px-3 py-3 text-xs text-muted-foreground">
                    Aucun véhicule ne correspond à cette recherche.
                  </p>
                ) : (
                  filteredVehicles.map((vehicle) => {
                    const selected = vehicle.id === selectedVehicleId;
                    return (
                      <button
                        key={vehicle.id}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => setSelectedVehicleId(vehicle.id)}
                        disabled={pending}
                        className={
                          selected
                            ? "flex items-center justify-between gap-3 rounded-lg border border-primary bg-primary-container/50 px-3 py-2 text-left"
                            : "flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2 text-left hover:bg-background"
                        }
                      >
                        <span className="flex min-w-0 flex-col">
                          <span className="font-mono text-[12px] font-medium">
                            {vehicle.registrationNumber}
                          </span>
                          <span className="truncate text-[11px] text-muted-foreground">
                            {vehicle.make} {vehicle.model} ·{" "}
                            {VEHICLE_TYPE_LABELS[vehicle.vehicleType]} ·{" "}
                            {vehicle.driver.name}
                          </span>
                        </span>
                        {selected ? (
                          <Check
                            className="size-4 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                        ) : null}
                      </button>
                    );
                  })
                )}
              </div>
              <FieldError messages={errors?.vehicleId} id="vehicleId-error" />
            </div>

            {selectedVehicle ? (
              <div className="mt-4 rounded-lg border border-border bg-background p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-sm font-semibold">
                    {selectedVehicle.registrationNumber}
                  </p>
                  <span className="text-[11px] text-muted-foreground">
                    {VEHICLE_TYPE_LABELS[selectedVehicle.vehicleType]}
                  </span>
                </div>
                <dl className="mt-3 grid grid-cols-1 gap-3 text-[11px] sm:grid-cols-3">
                  <div>
                    <dt className="text-muted-foreground">Véhicule</dt>
                    <dd className="mt-0.5 font-medium">
                      {selectedVehicle.make} {selectedVehicle.model}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Couleur</dt>
                    <dd className="mt-0.5 font-medium">
                      {selectedVehicle.color}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Conducteur</dt>
                    <dd className="mt-0.5 font-medium">
                      {selectedVehicle.driver.name}
                    </dd>
                  </div>
                </dl>
              </div>
            ) : null}
          </section>

          <section className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <SectionHeading
              step="B"
              icon={UserRound}
              title="Conducteur associé"
              description="Déterminé automatiquement par le véhicule. Il ne peut pas être remplacé ici."
            />

            {selectedVehicle ? (
              <dl className="grid grid-cols-1 gap-4 rounded-lg bg-background p-4 text-xs sm:grid-cols-3">
                <div>
                  <dt className="text-[10px] text-muted-foreground">
                    Nom complet
                  </dt>
                  <dd className="mt-1 font-medium">
                    {selectedVehicle.driver.name}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] text-muted-foreground">
                    Numéro de permis
                  </dt>
                  <dd className="mt-1 font-mono text-[11px] font-medium">
                    {selectedVehicle.driver.driverLicenseNumber}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] text-muted-foreground">
                    Téléphone
                  </dt>
                  <dd className="mt-1 font-medium">
                    {selectedVehicle.driver.phone}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="rounded-lg bg-background px-3 py-3 text-xs text-muted-foreground">
                Sélectionnez un véhicule à l&apos;étape A pour afficher son
                conducteur.
              </p>
            )}
          </section>

          <section className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <SectionHeading
              step="C"
              icon={Tags}
              title="Type d'infraction"
              description="Seules les catégories actives sont proposées. Le tarif est récupéré auprès de la base."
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
                className="h-10 rounded-lg border border-input bg-card px-3 text-sm focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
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

            {selectedCategory ? (
              <div className="mt-4 flex flex-col gap-2 rounded-lg border border-primary-container bg-primary-container/40 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">
                      {selectedCategory.name}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">
                      {selectedCategory.description ??
                        "Aucune description complémentaire."}
                    </p>
                  </div>
                  <p className="shrink-0 text-lg font-semibold tabular-nums">
                    {formatCurrency(selectedCategory.fineAmount)}
                  </p>
                </div>
                <p className="text-[10px] text-muted-foreground">
                  Ce tarif sera figé dans l&apos;infraction au moment de
                  l&apos;enregistrement.
                </p>
              </div>
            ) : null}
          </section>

          <section className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <SectionHeading
              step="D"
              icon={MapPin}
              title="Détails du constat"
              description="Renseignez la date, l'heure, le lieu et les observations utiles."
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
                <span className="font-normal text-muted-foreground">
                  (facultatif)
                </span>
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
          </section>
        </div>

        <aside className="lg:col-span-1">
          <div className="sticky top-24 flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <SectionHeading
              step="E"
              icon={ClipboardCheck}
              title="Vérification et confirmation"
              description="Contrôlez le récapitulatif avant d'enregistrer définitivement le procès-verbal."
            />

            <dl className="flex flex-col gap-3 text-xs">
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
                  {selectedVehicle?.driver.name ?? "Non déterminé"}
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

            <div className="rounded-lg bg-background p-3 text-[10px] leading-4 text-muted-foreground">
              Vous êtes identifié comme agent verbalisateur. Le montant et le
              conducteur seront relus en base au moment de l&apos;enregistrement.
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="flex items-start gap-2 text-[11px] leading-4">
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

            <p className="flex items-start gap-1.5 text-[10px] leading-4 text-muted-foreground">
              <FileText className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
              La référence et le tarif sont générés côté serveur. Une clé
              d&apos;idempotence empêche les doublons en cas de double clic.
            </p>
          </div>
        </aside>
      </div>
    </form>
  );
}
