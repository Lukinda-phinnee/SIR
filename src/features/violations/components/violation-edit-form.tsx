"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  Loader2,
  MapPin,
  Save,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FieldError, FormAlert } from "@/components/shared/form-alert";
import { formatCurrency } from "@/lib/format";
import type { ViolationDetails } from "@/features/violations/violation.service";
import { updateViolationAction } from "@/features/violations/violation.actions";

export function ViolationEditForm({
  violation,
  initialDate,
  initialTime,
}: {
  violation: ViolationDetails;
  initialDate: string;
  initialTime: string;
}) {
  const [state, formAction, pending] = useActionState(
    updateViolationAction,
    undefined,
  );
  const errors = state?.fieldErrors;

  const fieldProps = (name: string) => ({
    "aria-invalid": Boolean(errors?.[name]?.length),
    "aria-describedby": errors?.[name]?.length ? `${name}-error` : undefined,
  });

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="violationId" value={violation.id} />
      <FormAlert message={state?.error} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <CalendarClock className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Informations modifiables</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="date">Date de l&apos;infraction</Label>
              <Input
                id="date"
                name="date"
                type="date"
                defaultValue={initialDate}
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
                defaultValue={initialTime}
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
              defaultValue={violation.location}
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
              defaultValue={violation.description ?? ""}
              rows={5}
              maxLength={1000}
              className="rounded-lg bg-card"
              disabled={pending}
              {...fieldProps("description")}
            />
            <FieldError messages={errors?.description} id="description-error" />
          </div>

          <div className="mt-5 flex flex-col-reverse gap-2 border-t border-border pt-5 sm:flex-row sm:justify-end">
            <Button asChild variant="outline" className="h-9 rounded-lg">
              <Link href={`/infractions/${violation.id}`}>Annuler</Link>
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

        <aside className="flex flex-col gap-4">
          <section className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <div className="mb-3 flex items-center gap-2">
              <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
              <h2 className="text-sm font-semibold">Informations figées</h2>
            </div>
            <dl className="flex flex-col gap-3 text-[11px]">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-muted-foreground">Référence</dt>
                <dd className="font-mono font-medium">
                  {violation.referenceNumber}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-muted-foreground">Conducteur</dt>
                <dd className="max-w-[60%] text-right font-medium">
                  {violation.driver.name}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-muted-foreground">Véhicule</dt>
                <dd className="font-mono font-medium">
                  {violation.vehicle.registrationNumber}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-muted-foreground">Catégorie</dt>
                <dd className="max-w-[60%] text-right font-medium">
                  {violation.category.name}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-muted-foreground">Montant figé</dt>
                <dd className="font-medium tabular-nums">
                  {formatCurrency(violation.fineAmountSnapshot)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-muted-foreground">Agent</dt>
                <dd className="max-w-[60%] text-right font-medium">
                  {violation.officer.name}
                </dd>
              </div>
            </dl>
            <p className="mt-4 border-t border-border pt-3 text-[10px] leading-4 text-muted-foreground">
              Ces informations ne sont pas modifiables depuis cette page. Le
              statut et les paiements suivent leur propre cycle de vie.
            </p>
          </section>

          <section className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <div className="flex items-center gap-2">
              <MapPin className="size-4 text-primary" aria-hidden="true" />
              <h2 className="text-sm font-semibold">Traçabilité</h2>
            </div>
            <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
              Chaque modification est enregistrée dans le journal
              d&apos;activités avec votre identité et l&apos;horodatage serveur.
            </p>
          </section>
        </aside>
      </div>
    </form>
  );
}
