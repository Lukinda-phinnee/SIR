import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  BadgeCheck,
  Banknote,
  CircleDollarSign,
  Clock3,
  FileText,
  History,
  ReceiptText,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { SuccessBanner } from "@/components/shared/success-banner";
import { ErrorState } from "@/components/shared/error-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { requirePagePermission } from "@/lib/auth/guard";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { logServerError } from "@/lib/db/errors";
import { NotFoundError } from "@/lib/errors";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import { PAYMENT_METHOD_LABELS } from "@/types/domain";
import { getPaymentDetails } from "@/features/payments/payment.service";
import { RefundPaymentForm } from "./refund-payment-form";

export const metadata: Metadata = { title: "Détail du paiement" };
export const dynamic = "force-dynamic";

const HISTORY_LABELS: Record<string, string> = {
  PAYMENT_CREATED: "Paiement enregistré",
  PAYMENT_REFUNDED: "Paiement remboursé",
  PAYMENT_REVERSED: "Paiement annulé",
  PAYMENT_STATUS_CHANGED: "Statut du paiement modifié",
  VIOLATION_STATUS_CHANGED: "Statut de l'infraction modifié",
};

export default async function PaymentDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ succes?: string }>;
}) {
  const actor = await requirePagePermission(PERMISSIONS.PAYMENTS_READ);
  const { id } = await params;
  const { succes } = await searchParams;

  let payment;
  try {
    payment = await getPaymentDetails(actor, id);
  } catch (error) {
    if (error instanceof NotFoundError) {
      notFound();
    }
    logServerError("Détail du paiement", error);
    return (
      <PageContainer>
        <PageHeader title="Paiement" description="Détail du paiement simulé." />
        <ErrorState
          title="Le paiement n'a pas pu être chargé"
          description="La base de données a renvoyé une erreur. Aucune donnée n'est affichée par défaut."
        />
      </PageContainer>
    );
  }

  if (!payment) {
    notFound();
  }

  const canRefund =
    hasPermission(actor.role, PERMISSIONS.PAYMENTS_REFUND) &&
    payment.status === "COMPLETED" &&
    !payment.refund;

  return (
    <PageContainer>
      <SuccessBanner success={succes} />

      <div className="flex flex-col gap-3">
        <Button
          asChild
          variant="ghost"
          className="-ml-2 h-7 w-fit gap-1.5 px-2 text-[11px] text-muted-foreground print:hidden"
        >
          <Link href="/paiements">
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Retour aux paiements
          </Link>
        </Button>

        <PageHeader
          eyebrow="Paiement"
          title={payment.reference}
          description={`Enregistré le ${formatDateTime(payment.paymentDate)} · ${PAYMENT_METHOD_LABELS[payment.method]}`}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge kind="payment" status={payment.status} />
              <Button
                asChild
                variant="outline"
                className="h-9 gap-2 rounded-lg px-3 text-[13px]"
              >
                <Link href={`/paiements/${payment.id}/recu`}>
                  <ReceiptText className="size-4" aria-hidden="true" />
                  Reçu
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-9 gap-2 rounded-lg px-3 text-[13px]"
              >
                <Link href={`/infractions/${payment.violationId}`}>
                  <FileText className="size-4" aria-hidden="true" />
                  Procès-verbal
                </Link>
              </Button>
            </div>
          }
        />
      </div>

      {payment.refund ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning-container px-4 py-3.5 text-on-warning-container"
        >
          <BadgeCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-xs font-semibold">
              Ce paiement a été remboursé intégralement
            </p>
            <p className="mt-0.5 text-xs">
              Remboursement {payment.refund.reference} du{" "}
              {formatDateTime(payment.refund.createdAt)} par{" "}
              {payment.refund.authorizedByName}. Motif : {payment.refund.reason}
            </p>
          </div>
        </div>
      ) : null}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <article className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-muted-foreground">
              Montant du paiement
            </p>
            <span className="flex size-8 items-center justify-center rounded-md bg-primary-container text-on-primary-container">
              <Banknote className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="font-display text-[28px] leading-8 font-semibold tracking-tight tabular-nums">
            {formatCurrency(payment.amount)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Paiement simulé · {PAYMENT_METHOD_LABELS[payment.method]}
          </p>
        </article>

        <article className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-muted-foreground">
              Total net encaissé
            </p>
            <span className="flex size-8 items-center justify-center rounded-md bg-success-container text-on-success-container">
              <CircleDollarSign className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="font-display text-[28px] leading-8 font-semibold tracking-tight tabular-nums">
            {formatCurrency(payment.paidAmount)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Paiements confirmés moins remboursements
          </p>
        </article>

        <article className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-muted-foreground">
              Solde restant
            </p>
            <span className="flex size-8 items-center justify-center rounded-md bg-warning-container text-on-warning-container">
              <Clock3 className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="font-display text-[28px] leading-8 font-semibold tracking-tight tabular-nums">
            {formatCurrency(payment.outstandingAmount)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Sur une amende initiale de {formatCurrency(payment.fineAmount)}
          </p>
        </article>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-6">
          <section className="rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <div className="flex items-center gap-2 border-b border-border px-5 py-3.5">
              <FileText className="size-4 text-muted-foreground" aria-hidden="true" />
              <h2 className="text-xs font-semibold">Informations du procès-verbal</h2>
            </div>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 px-5 py-4 sm:grid-cols-2">
              <div>
                <dt className="text-[10px] tracking-wide text-muted-foreground uppercase">
                  Référence du PV
                </dt>
                <dd className="mt-0.5 font-mono text-xs font-medium">
                  <Link
                    href={`/infractions/${payment.violationId}`}
                    className="hover:text-primary hover:underline"
                  >
                    {payment.violationReference}
                  </Link>
                </dd>
              </div>
              <div>
                <dt className="text-[10px] tracking-wide text-muted-foreground uppercase">
                  Statut du PV
                </dt>
                <dd className="mt-1">
                  <StatusBadge
                    kind="violation"
                    status={payment.violationStatus}
                  />
                </dd>
              </div>
              <div>
                <dt className="text-[10px] tracking-wide text-muted-foreground uppercase">
                  Catégorie
                </dt>
                <dd className="mt-0.5 text-xs">{payment.categoryName}</dd>
              </div>
              <div>
                <dt className="text-[10px] tracking-wide text-muted-foreground uppercase">
                  Date de l&apos;infraction
                </dt>
                <dd className="mt-0.5 text-xs">
                  {formatDate(payment.violationDate)}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] tracking-wide text-muted-foreground uppercase">
                  Conducteur
                </dt>
                <dd className="mt-0.5 text-xs font-medium">{payment.driverName}</dd>
                <dd className="font-mono text-[10px] text-muted-foreground">
                  Permis {payment.driverLicenseNumber}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] tracking-wide text-muted-foreground uppercase">
                  Véhicule
                </dt>
                <dd className="mt-0.5 font-mono text-xs font-medium">
                  {payment.vehicleRegistration}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <div className="flex items-center gap-2 border-b border-border px-5 py-3.5">
              <ShieldCheck className="size-4 text-muted-foreground" aria-hidden="true" />
              <h2 className="text-xs font-semibold">Détails de la transaction</h2>
            </div>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 px-5 py-4 sm:grid-cols-2">
              <div>
                <dt className="text-[10px] tracking-wide text-muted-foreground uppercase">
                  Référence du paiement
                </dt>
                <dd className="mt-0.5 font-mono text-xs font-medium">
                  {payment.reference}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] tracking-wide text-muted-foreground uppercase">
                  Statut
                </dt>
                <dd className="mt-1">
                  <StatusBadge kind="payment" status={payment.status} />
                </dd>
              </div>
              <div>
                <dt className="text-[10px] tracking-wide text-muted-foreground uppercase">
                  Méthode
                </dt>
                <dd className="mt-0.5 text-xs">
                  {PAYMENT_METHOD_LABELS[payment.method]}{" "}
                  <span className="text-muted-foreground">(simulée)</span>
                </dd>
              </div>
              <div>
                <dt className="text-[10px] tracking-wide text-muted-foreground uppercase">
                  Date et heure
                </dt>
                <dd className="mt-0.5 text-xs">
                  {formatDateTime(payment.paymentDate)}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] tracking-wide text-muted-foreground uppercase">
                  Enregistré par
                </dt>
                <dd className="mt-0.5 text-xs font-medium">
                  {payment.recordedBy.name}
                </dd>
                <dd className="text-[10px] text-muted-foreground">
                  {payment.recordedBy.email}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] tracking-wide text-muted-foreground uppercase">
                  Créé le
                </dt>
                <dd className="mt-0.5 text-xs">
                  {formatDateTime(payment.createdAt)}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[10px] tracking-wide text-muted-foreground uppercase">
                  Notes / référence de transaction
                </dt>
                <dd className="mt-0.5 text-xs text-pretty">
                  {payment.notes ?? (
                    <span className="text-muted-foreground">Aucune note.</span>
                  )}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <div className="flex items-center gap-2 border-b border-border px-5 py-3.5">
              <Banknote className="size-4 text-muted-foreground" aria-hidden="true" />
              <h2 className="text-xs font-semibold">Paiements du procès-verbal</h2>
            </div>
            {payment.payments.length === 0 ? (
              <p className="px-5 py-4 text-xs text-muted-foreground">
                Aucun paiement.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {payment.payments.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/paiements/${entry.id}`}
                        className="font-mono text-[11px] font-medium hover:text-primary hover:underline"
                      >
                        {entry.reference}
                      </Link>
                      <p className="text-[10px] text-muted-foreground">
                        {formatDateTime(entry.paymentDate)} ·{" "}
                        {PAYMENT_METHOD_LABELS[entry.method]} ·{" "}
                        {entry.recordedByName}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-medium tabular-nums">
                        {formatCurrency(entry.amount)}
                      </span>
                      <StatusBadge kind="payment" status={entry.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          <section className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <h2 className="text-xs font-semibold">Comptabilité du PV</h2>
            <dl className="mt-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-xs text-muted-foreground">Amende initiale</dt>
                <dd className="text-xs font-medium tabular-nums">
                  {formatCurrency(payment.fineAmount)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-xs text-muted-foreground">Paiements confirmés</dt>
                <dd className="text-xs font-medium tabular-nums">
                  {formatCurrency(payment.paidAmount)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-xs text-muted-foreground">Remboursements</dt>
                <dd className="text-xs font-medium tabular-nums">
                  {formatCurrency(payment.refundedAmount)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
                <dt className="text-xs font-semibold">Solde restant</dt>
                <dd className="text-sm font-semibold tabular-nums">
                  {formatCurrency(payment.outstandingAmount)}
                </dd>
              </div>
            </dl>
          </section>

          {canRefund ? (
            <section className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
              <div className="flex items-start gap-2.5">
                <UserRound className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div>
                  <h2 className="text-xs font-semibold">Remboursement</h2>
                  <p className="mt-1 text-[11px] leading-4 text-muted-foreground">
                    Réservé aux administrateurs. Le paiement d&apos;origine reste
                    intact ; un mouvement de remboursement est créé et audité.
                  </p>
                </div>
              </div>
              <div className="mt-4">
                <RefundPaymentForm
                  paymentId={payment.id}
                  paymentReference={payment.reference}
                  amount={formatCurrency(payment.amount)}
                  idempotencyKey={crypto.randomUUID()}
                />
              </div>
            </section>
          ) : null}

          {payment.refund ? (
            <section className="rounded-xl border border-warning/30 bg-warning-container/50 p-5">
              <h2 className="text-xs font-semibold text-on-warning-container">
                Remboursement associé
              </h2>
              <dl className="mt-3 flex flex-col gap-2.5">
                <div>
                  <dt className="text-[10px] uppercase text-muted-foreground">
                    Référence
                  </dt>
                  <dd className="font-mono text-[11px]">
                    {payment.refund.reference}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase text-muted-foreground">
                    Montant
                  </dt>
                  <dd className="text-xs font-medium tabular-nums">
                    {formatCurrency(payment.refund.amount)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase text-muted-foreground">
                    Autorisé par
                  </dt>
                  <dd className="text-xs">
                    {payment.refund.authorizedByName} ·{" "}
                    {formatDateTime(payment.refund.createdAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase text-muted-foreground">
                    Motif
                  </dt>
                  <dd className="text-xs text-pretty">{payment.refund.reason}</dd>
                </div>
              </dl>
            </section>
          ) : null}

          <section className="rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <div className="flex items-center gap-2 border-b border-border px-5 py-3.5">
              <History className="size-4 text-muted-foreground" aria-hidden="true" />
              <h2 className="text-xs font-semibold">Historique d&apos;audit</h2>
            </div>
            {payment.history.length === 0 ? (
              <p className="px-5 py-4 text-xs text-muted-foreground">
                Aucun événement d&apos;audit.
              </p>
            ) : (
              <ol className="flex flex-col gap-0 px-5 py-2">
                {payment.history.map((entry, index) => (
                  <li
                    key={entry.id}
                    className="relative flex gap-3 border-b border-border py-3 last:border-0"
                  >
                    <span className="mt-1 size-1.5 shrink-0 rounded-full bg-primary" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium">
                        {HISTORY_LABELS[entry.action] ?? entry.action}
                      </p>
                      <p className="mt-0.5 text-[10px] leading-4 text-muted-foreground">
                        {entry.description}
                      </p>
                      <p className="mt-0.5 text-[10px] text-muted-foreground">
                        {formatDateTime(entry.createdAt)}
                        {entry.actorName ? ` · ${entry.actorName}` : ""}
                      </p>
                    </div>
                    <span className="sr-only">Événement {index + 1}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <Button
            asChild
            variant="ghost"
            className="h-9 justify-between rounded-lg px-2 text-xs text-muted-foreground print:hidden"
          >
            <Link href={`/paiements/nouveau?infraction=${payment.violationReference}`}>
              Enregistrer un autre paiement pour ce PV
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </aside>
      </div>
    </PageContainer>
  );
}
