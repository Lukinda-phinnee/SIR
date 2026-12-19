"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  CreditCard,
  LoaderCircle,
  Search,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormAlert, FieldError } from "@/components/shared/form-alert";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  createPaymentAction,
  lookupViolationForPaymentAction,
} from "@/features/payments/payment.actions";
import type { PaymentPreview } from "@/features/payments/payment.service";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
} from "@/types/domain";

type PaymentRegistrationFormProps = {
  defaultViolationReference?: string;
  idempotencyKey: string;
};

const inputClass =
  "h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.03)] placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30";

export function PaymentRegistrationForm({
  defaultViolationReference = "",
  idempotencyKey,
}: PaymentRegistrationFormProps) {
  const [reference, setReference] = useState(defaultViolationReference);
  const [preview, setPreview] = useState<PaymentPreview | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [isLookingUp, startLookup] = useTransition();
  const [state, formAction, isSubmitting] = useActionState(
    createPaymentAction,
    undefined,
  );

  function handleLookup() {
    setLookupError(null);
    setPreview(null);
    startLookup(async () => {
      const result = await lookupViolationForPaymentAction(reference);
      if (!("preview" in result)) {
        setLookupError(
          result.error ?? "L'infraction n'a pas pu être vérifiée.",
        );
        return;
      }
      setPreview(result.preview);
      setAmount(
        Number(result.preview.outstandingAmount) > 0
          ? result.preview.outstandingAmount
          : "",
      );
    });
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="flex min-w-0 flex-col gap-6">
        <section className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-container text-on-primary-container">
              <Search className="size-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold">1. Identifier l&apos;infraction</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Saisissez la référence du procès-verbal. Le serveur recharge le
                conducteur, le véhicule et le solde réel.
              </p>
            </div>
          </div>

          <form
            className="mt-4 flex flex-col gap-2 sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault();
              handleLookup();
            }}
          >
            <div className="flex-1">
              <label htmlFor="violation-reference" className="sr-only">
                Référence de l&apos;infraction
              </label>
              <input
                id="violation-reference"
                name="violationReferenceLookup"
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                placeholder="INF-2026-000001"
                autoComplete="off"
                spellCheck={false}
                className={cn(inputClass, "font-mono uppercase")}
                aria-invalid={Boolean(lookupError)}
                aria-describedby={lookupError ? "lookup-error" : undefined}
              />
              {lookupError ? (
                <p
                  id="lookup-error"
                  className="mt-1.5 text-xs font-medium text-destructive"
                >
                  {lookupError}
                </p>
              ) : null}
            </div>
            <Button
              type="submit"
              disabled={isLookingUp || reference.trim().length === 0}
              className="h-10 gap-2 rounded-lg px-4 text-[13px]"
            >
              {isLookingUp ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Search className="size-4" aria-hidden="true" />
              )}
              {isLookingUp ? "Recherche…" : "Rechercher"}
            </Button>
          </form>
        </section>

        {preview ? (
          <>
            <section className="rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
              <div className="flex flex-col gap-2 border-b border-border px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                    Procès-verbal
                  </p>
                  <h2 className="mt-0.5 font-mono text-sm font-semibold">
                    {preview.violationReference}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {preview.categoryName} · constatée le{" "}
                    {formatDate(preview.violationDate)}
                  </p>
                </div>
                <StatusBadge kind="violation" status={preview.violationStatus} />
              </div>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-4 px-5 py-4 sm:grid-cols-4">
                <div className="col-span-2">
                  <dt className="text-[10px] tracking-wide text-muted-foreground uppercase">
                    Conducteur
                  </dt>
                  <dd className="mt-0.5 text-xs font-medium">
                    {preview.driverName}
                  </dd>
                  <dd className="font-mono text-[10px] text-muted-foreground">
                    Permis {preview.driverLicenseNumber}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[10px] tracking-wide text-muted-foreground uppercase">
                    Véhicule
                  </dt>
                  <dd className="mt-0.5 font-mono text-xs font-medium">
                    {preview.vehicleRegistration}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] tracking-wide text-muted-foreground uppercase">
                    Amende initiale
                  </dt>
                  <dd className="mt-0.5 text-xs font-medium tabular-nums">
                    {formatCurrency(preview.fineAmount)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] tracking-wide text-muted-foreground uppercase">
                    Déjà payé
                  </dt>
                  <dd className="mt-0.5 text-xs font-medium tabular-nums">
                    {formatCurrency(preview.paidAmount)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] tracking-wide text-muted-foreground uppercase">
                    Remboursé
                  </dt>
                  <dd className="mt-0.5 text-xs font-medium tabular-nums">
                    {formatCurrency(preview.refundedAmount)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] tracking-wide text-muted-foreground uppercase">
                    Solde restant
                  </dt>
                  <dd className="mt-0.5 text-xs font-semibold tabular-nums">
                    {formatCurrency(preview.outstandingAmount)}
                  </dd>
                </div>
              </dl>

              <div className="border-t border-border px-5 py-3">
                <p className="mb-2 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Historique des paiements
                </p>
                {preview.payments.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Aucun paiement enregistré pour ce procès-verbal.
                  </p>
                ) : (
                  <ul className="divide-y divide-border">
                    {preview.payments.map((payment) => (
                      <li
                        key={payment.id}
                        className="flex flex-wrap items-center justify-between gap-2 py-2"
                      >
                        <div className="min-w-0">
                          <p className="font-mono text-[10px] font-medium">
                            {payment.reference}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            {formatDateTime(payment.paymentDate)} ·{" "}
                            {PAYMENT_METHOD_LABELS[payment.method]} ·{" "}
                            {payment.recordedByName}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-medium tabular-nums">
                            {formatCurrency(payment.amount)}
                          </span>
                          <StatusBadge kind="payment" status={payment.status} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            {!preview.canPay ? (
              <div
                role="status"
                className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning-container px-4 py-3.5 text-on-warning-container"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold">
                    Ce procès-verbal ne peut pas recevoir de paiement
                  </p>
                  <p className="mt-0.5 text-xs">
                    {preview.blockReason ??
                      "Le statut ou le solde ne permet pas d'enregistrer un paiement."}
                  </p>
                </div>
              </div>
            ) : null}

            <section
              className={cn(
                "rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]",
                !preview.canPay && "opacity-60",
              )}
            >
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-container text-on-primary-container">
                  <Banknote className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold">2. Enregistrer le paiement</h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Paiement simulé à des fins pédagogiques. Aucun argent réel
                    n&apos;est transféré.
                  </p>
                </div>
              </div>

              <form action={formAction} className="mt-4 flex flex-col gap-4">
                <input
                  type="hidden"
                  name="violationReference"
                  value={preview.violationReference}
                />
                <input
                  type="hidden"
                  name="idempotencyKey"
                  value={idempotencyKey}
                />

                <FormAlert message={state?.error} />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="amount"
                      className="text-xs font-medium text-foreground"
                    >
                      Montant reçu
                      <span className="text-destructive" aria-hidden="true">
                        {" "}
                        *
                      </span>
                    </label>
                    <div className="relative">
                      <input
                        id="amount"
                        name="amount"
                        inputMode="decimal"
                        autoComplete="off"
                        value={amount}
                        onChange={(event) => setAmount(event.target.value)}
                        placeholder="0.00"
                        disabled={!preview.canPay || isSubmitting}
                        aria-invalid={Boolean(state?.fieldErrors?.amount)}
                        aria-describedby={
                          state?.fieldErrors?.amount ? "amount-error" : "amount-hint"
                        }
                        className={cn(
                          inputClass,
                          "pr-12 text-right font-medium tabular-nums",
                        )}
                      />
                      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[11px] text-muted-foreground">
                        EUR
                      </span>
                    </div>
                    <p id="amount-hint" className="text-[10px] text-muted-foreground">
                      Maximum : {formatCurrency(preview.outstandingAmount)}
                    </p>
                    <FieldError
                      id="amount-error"
                      messages={state?.fieldErrors?.amount}
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="paymentMethod"
                      className="text-xs font-medium text-foreground"
                    >
                      Méthode de paiement
                      <span className="text-destructive" aria-hidden="true">
                        {" "}
                        *
                      </span>
                    </label>
                    <select
                      id="paymentMethod"
                      name="paymentMethod"
                      defaultValue="CASH"
                      disabled={!preview.canPay || isSubmitting}
                      aria-describedby="method-hint"
                      className={cn(inputClass, "text-[13px]")}
                    >
                      {PAYMENT_METHODS.map((method) => (
                        <option key={method} value={method}>
                          {PAYMENT_METHOD_LABELS[method]} — simulé
                        </option>
                      ))}
                    </select>
                    <p id="method-hint" className="text-[10px] text-muted-foreground">
                      Méthodes simulées : aucun prestataire réel n&apos;est
                      connecté.
                    </p>
                    <FieldError
                      id="method-error"
                      messages={state?.fieldErrors?.paymentMethod}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="notes"
                    className="text-xs font-medium text-foreground"
                  >
                    Référence ou notes de transaction{" "}
                    <span className="font-normal text-muted-foreground">
                      (facultatif)
                    </span>
                  </label>
                  <textarea
                    id="notes"
                    name="notes"
                    rows={2}
                    maxLength={500}
                    disabled={!preview.canPay || isSubmitting}
                    placeholder="N° de reçu, bordereau, précision sur l'encaissement…"
                    className="w-full resize-y rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                  />
                  <FieldError
                    id="notes-error"
                    messages={state?.fieldErrors?.notes}
                  />
                </div>

                <label className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-xs">
                  <input
                    type="checkbox"
                    name="confirmed"
                    value="true"
                    disabled={!preview.canPay || isSubmitting}
                    className="mt-0.5 size-4 rounded border-input accent-primary"
                    aria-describedby="confirm-hint"
                  />
                  <span id="confirm-hint">
                    Je confirme avoir vérifié le montant, la méthode et
                    l&apos;identité du procès-verbal. Ce paiement est simulé et
                    sera enregistré de façon définitive.
                  </span>
                </label>
                <FieldError
                  id="confirmed-error"
                  messages={state?.fieldErrors?.confirmed}
                />

                <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
                  <Button
                    asChild
                    type="button"
                    variant="ghost"
                    className="h-10 rounded-lg text-[13px]"
                  >
                    <Link href="/paiements">Annuler</Link>
                  </Button>
                  <Button
                    type="submit"
                    disabled={!preview.canPay || isSubmitting}
                    className="h-10 gap-2 rounded-lg px-4 text-[13px]"
                  >
                    {isSubmitting ? (
                      <LoaderCircle
                        className="size-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <ShieldCheck className="size-4" aria-hidden="true" />
                    )}
                    {isSubmitting ? "Enregistrement…" : "Confirmer le paiement"}
                  </Button>
                </div>
              </form>
            </section>
          </>
        ) : null}
      </div>

      <aside className="flex flex-col gap-4">
        <section className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <p className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
            Récapitulatif
          </p>
          <dl className="mt-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-xs text-muted-foreground">Amende initiale</dt>
              <dd className="text-xs font-medium tabular-nums">
                {preview ? formatCurrency(preview.fineAmount) : "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-xs text-muted-foreground">Total encaissé</dt>
              <dd className="text-xs font-medium tabular-nums">
                {preview ? formatCurrency(preview.paidAmount) : "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-xs text-muted-foreground">Remboursements</dt>
              <dd className="text-xs font-medium tabular-nums">
                {preview ? formatCurrency(preview.refundedAmount) : "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
              <dt className="text-xs font-semibold">Solde restant</dt>
              <dd className="text-sm font-semibold tabular-nums">
                {preview ? formatCurrency(preview.outstandingAmount) : "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-xs text-muted-foreground">Montant saisi</dt>
              <dd className="text-xs font-semibold tabular-nums text-primary">
                {amount ? formatCurrency(amount) : "—"}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl border border-border bg-muted/40 p-4">
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 size-4 shrink-0 text-success"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs font-semibold">Paiement simulé</p>
              <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">
                VIAROUTE est un prototype éducatif. Aucun prestataire de paiement
                réel n&apos;est connecté et aucune somme n&apos;est débitée.
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-start gap-2.5">
            <CreditCard
              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs font-semibold">Calcul serveur</p>
              <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">
                Le solde et le statut sont recalculés côté serveur à partir des
                paiements confirmés. Le montant envoyé par le navigateur
                n&apos;est jamais considéré comme la référence.
              </p>
            </div>
          </div>
        </section>

        <Button
          asChild
          variant="ghost"
          className="h-9 justify-between rounded-lg px-2 text-xs text-muted-foreground"
        >
          <Link href="/paiements">
            Consulter le registre des paiements
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </Button>
      </aside>
    </div>
  );
}
