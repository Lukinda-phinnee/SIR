import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { SigsirLogo } from "@/components/brand/sigsir-logo";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { requirePagePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";
import { NotFoundError } from "@/lib/errors";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import {
  PAYMENT_METHOD_LABELS,
  VIOLATION_STATUS_LABELS,
} from "@/types/domain";
import { getPaymentDetails } from "@/features/payments/payment.service";
import { PrintReceiptButton } from "./print-receipt-button";

export const metadata: Metadata = { title: "Reçu de paiement" };
export const dynamic = "force-dynamic";

function Row({
  label,
  value,
  mono = false,
  strong = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
  strong?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-6 border-b border-border py-2.5 last:border-0">
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd
        className={[
          "text-right text-[11px]",
          mono ? "font-mono" : "",
          strong ? "font-semibold" : "font-medium",
        ].join(" ")}
      >
        {value}
      </dd>
    </div>
  );
}

export default async function PaymentReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requirePagePermission(PERMISSIONS.PAYMENTS_READ);
  const { id } = await params;

  let payment;
  try {
    payment = await getPaymentDetails(actor, id);
  } catch (error) {
    if (error instanceof NotFoundError) {
      notFound();
    }
    throw error;
  }

  if (!payment) {
    notFound();
  }

  return (
    <div className="mx-auto flex w-full max-w-[820px] flex-col gap-4">
      <style>{`@media print { @page { size: A4; margin: 12mm; } body { background: #fff !important; } }`}</style>

      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Button
          asChild
          variant="ghost"
          className="-ml-2 h-8 gap-1.5 px-2 text-[11px] text-muted-foreground"
        >
          <Link href={`/paiements/${payment.id}`}>
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Retour au paiement
          </Link>
        </Button>
        <PrintReceiptButton />
      </div>

      <article className="overflow-hidden rounded-xl border border-border bg-white text-foreground shadow-[0_1px_3px_rgba(16,24,40,0.06)] print:rounded-none print:border-0 print:shadow-none">
        <header className="flex flex-col gap-4 border-b border-border px-8 py-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <SigsirLogo size={40} />
            <div>
              <p className="text-base font-semibold tracking-tight">SIGSIR</p>
              <p className="text-[10px] text-muted-foreground">
                Système Intelligent de Gestion et de Suivi des Infractions
                Routières
              </p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">
                République Démocratique du Congo · Prototype éducatif
              </p>
            </div>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
              Reçu de paiement
            </p>
            <p className="mt-1 font-mono text-sm font-semibold">{payment.reference}</p>
            <div className="mt-2 flex sm:justify-end">
              <StatusBadge kind="payment" status={payment.status} />
            </div>
          </div>
        </header>

        <div className="border-b border-warning/30 bg-warning-container px-8 py-2.5 text-center text-[10px] font-medium tracking-wide text-on-warning-container uppercase">
          Paiement simulé — document de démonstration, sans valeur officielle
        </div>

        <div className="grid grid-cols-1 gap-x-8 gap-y-6 px-8 py-6 sm:grid-cols-2">
          <section>
            <h2 className="mb-2 text-[9px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              Procès-verbal
            </h2>
            <dl>
              <Row label="Référence" value={payment.violationReference} mono />
              <Row label="Catégorie" value={payment.categoryName} />
              <Row
                label="Date de l'infraction"
                value={formatDate(payment.violationDate)}
              />
              <Row
                label="Statut du PV"
                value={VIOLATION_STATUS_LABELS[payment.violationStatus]}
              />
            </dl>
          </section>

          <section>
            <h2 className="mb-2 text-[9px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              Conducteur et véhicule
            </h2>
            <dl>
              <Row label="Conducteur" value={payment.driverName} />
              <Row
                label="Permis"
                value={payment.driverLicenseNumber}
                mono
              />
              <Row
                label="Véhicule"
                value={payment.vehicleRegistration}
                mono
              />
            </dl>
          </section>
        </div>

        <div className="border-t border-border px-8 py-6">
          <h2 className="mb-2 text-[9px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            Détail de l&apos;encaissement
          </h2>
          <dl className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
            <div>
              <Row
                label="Amende initiale"
                value={formatCurrency(payment.fineAmount)}
              />
              <Row
                label="Montant reçu"
                value={formatCurrency(payment.amount)}
                strong
              />
            </div>
            <div>
              <Row
                label="Total net encaissé sur le PV"
                value={formatCurrency(payment.paidAmount)}
              />
              <Row
                label="Solde restant"
                value={formatCurrency(payment.outstandingAmount)}
                strong
              />
            </div>
          </dl>
        </div>

        <div className="grid grid-cols-1 gap-x-8 gap-y-4 border-t border-border px-8 py-5 sm:grid-cols-2">
          <div>
            <p className="text-[9px] tracking-wide text-muted-foreground uppercase">
              Méthode de paiement
            </p>
            <p className="mt-0.5 text-[11px] font-medium">
              {PAYMENT_METHOD_LABELS[payment.method]}{" "}
              <span className="font-normal text-muted-foreground">(simulée)</span>
            </p>
          </div>
          <div>
            <p className="text-[9px] tracking-wide text-muted-foreground uppercase">
              Date et heure
            </p>
            <p className="mt-0.5 text-[11px] font-medium">
              {formatDateTime(payment.paymentDate)}
            </p>
          </div>
          <div>
            <p className="text-[9px] tracking-wide text-muted-foreground uppercase">
              Agent ayant enregistré
            </p>
            <p className="mt-0.5 text-[11px] font-medium">
              {payment.recordedBy.name}
            </p>
            <p className="text-[10px] text-muted-foreground">
              {payment.recordedBy.email}
            </p>
          </div>
          <div>
            <p className="text-[9px] tracking-wide text-muted-foreground uppercase">
              Note de transaction
            </p>
            <p className="mt-0.5 text-[11px]">
              {payment.notes ?? "Aucune note."}
            </p>
          </div>
        </div>

        {payment.refund ? (
          <div className="border-t border-border bg-warning-container/60 px-8 py-3">
            <p className="text-[10px] font-medium text-on-warning-container">
              Ce paiement a été remboursé le{" "}
              {formatDateTime(payment.refund.createdAt)}. Référence du
              remboursement : {payment.refund.reference}. Motif :{" "}
              {payment.refund.reason}.
            </p>
          </div>
        ) : null}

        <footer className="flex flex-col gap-4 border-t border-border px-8 py-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-start gap-2 text-[10px] leading-4 text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <p className="max-w-md">
              Ce document est généré par SIGSIR dans le cadre d&apos;un projet
              pédagogique. Il atteste uniquement d&apos;un encaissement simulé
              dans la base de démonstration et ne constitue ni un reçu officiel
              ni une preuve de paiement gouvernemental.
            </p>
          </div>
          <div className="text-right text-[9px] text-muted-foreground">
            <p>Document généré le {formatDateTime(new Date())}</p>
            <p className="mt-0.5 font-mono">{payment.reference}</p>
          </div>
        </footer>
      </article>
    </div>
  );
}
