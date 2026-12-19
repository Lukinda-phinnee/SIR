import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarClock,
  CarFront,
  ClipboardList,
  CreditCard,
  FileText,
  History,
  Image as ImageIcon,
  ImageOff,
  MapPin,
  Pencil,
  Plus,
  ShieldCheck,
  Tags,
  UserRound,
} from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { SuccessBanner } from "@/components/shared/success-banner";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { requirePagePermission } from "@/lib/auth/guard";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import {
  formatCurrency,
  formatDateTime,
  formatRelativeTime,
} from "@/lib/format";
import {
  PAYMENT_METHOD_LABELS,
  VEHICLE_TYPE_LABELS,
  type VehicleType,
} from "@/types/domain";
import {
  canEditViolation,
  getViolationDetails,
} from "@/features/violations/violation.service";
import { ViolationStatusActions } from "@/features/violations/components/violation-status-actions";

export const metadata: Metadata = { title: "Détail de l'infraction" };
export const dynamic = "force-dynamic";

const cardClass = "rounded-xl border border-border bg-white p-4 dark:bg-black sm:p-5";

export default async function ViolationDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ succes?: string }>;
}) {
  const actor = await requirePagePermission(PERMISSIONS.INFRACTIONS_READ);
  const { id } = await params;
  const { succes } = await searchParams;
  const violation = await getViolationDetails(actor, id);

  if (!violation) notFound();

  const canEdit = canEditViolation(actor, {
    officerId: violation.officer.id,
    status: violation.status,
  });
  const canCancel = hasPermission(actor.role, PERMISSIONS.INFRACTIONS_CANCEL);
  const canDispute = hasPermission(actor.role, PERMISSIONS.INFRACTIONS_DISPUTE);
  const canRegisterPayment =
    hasPermission(actor.role, PERMISSIONS.PAYMENTS_CREATE) &&
    violation.status !== "CANCELLED" &&
    violation.status !== "DISPUTED" &&
    violation.status !== "PAID" &&
    Number(violation.balance.outstandingAmount) > 0;

  return (
    <PageContainer className="gap-5 lg:gap-6">
      <SuccessBanner success={succes} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          asChild
          variant="ghost"
          className="h-10 gap-2 rounded-lg px-3 text-sm text-muted-foreground"
        >
          <Link href="/infractions">
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Retour aux infractions
          </Link>
        </Button>
      </div>

      <PageHeader
        className="rounded-2xl border border-blue-700 bg-blue-700 px-4 py-5 text-white shadow-[0_12px_32px_rgba(29,78,216,0.18)] sm:px-5 sm:py-6 [&_h1]:font-mono [&_h1]:text-3xl [&_h1]:tracking-[0.04em] [&_h1]:text-white [&_p]:text-blue-100"
        eyebrow="DOSSIER D’INFRACTION"
        title={violation.referenceNumber}
        description={`${violation.category.name} · ${formatDateTime(violation.violationDate)}`}
        actions={
          <div className="flex w-full flex-col items-end gap-2">
            <StatusBadge kind="violation" status={violation.status} />
            <div className="flex flex-wrap justify-end gap-2">
              {canEdit ? (
                <Button
                  asChild
                  variant="outline"
                  className="h-10 gap-2 rounded-lg border-white/30 bg-white text-blue-800 hover:bg-blue-50 hover:text-blue-900"
                >
                  <Link href={`/infractions/${violation.id}/modifier`}>
                    <Pencil className="size-4" aria-hidden="true" />
                    Modifier
                  </Link>
                </Button>
              ) : null}
              <Button
                asChild
                variant="outline"
                className="h-10 gap-2 rounded-lg border-white/30 bg-white text-blue-800 hover:bg-blue-50 hover:text-blue-900"
              >
                <Link href={`/infractions/${violation.id}/avis`}>
                  <FileText className="size-4" aria-hidden="true" />
                  Avis
                </Link>
              </Button>
              {canRegisterPayment ? (
                <Button asChild className="h-10 gap-2 rounded-lg border-white/30 bg-white px-3 text-sm text-blue-800 hover:bg-blue-50 hover:text-blue-900">
                  <Link
                    href={`/paiements/nouveau?infraction=${violation.referenceNumber}`}
                  >
                    <Plus className="size-4" aria-hidden="true" />
                    Encaisser
                  </Link>
                </Button>
              ) : null}
              <ViolationStatusActions
                violationId={violation.id}
                referenceNumber={violation.referenceNumber}
                status={violation.status}
                canCancel={canCancel}
                canDispute={canDispute}
              />
            </div>
          </div>
        }
      />

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <article className={`${cardClass} lg:col-span-2`}>
          <div className="mb-4 flex items-center gap-2">
            <ClipboardList className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-lg font-semibold tracking-tight">Informations du constat</h2>
          </div>

          <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                <Tags className="size-3.5" aria-hidden="true" />
                Catégorie
              </dt>
              <dd>
                <Link
                  href={`/types-infractions/${violation.category.id}`}
                  className="font-medium text-foreground hover:text-primary hover:underline"
                >
                  {violation.category.name}
                </Link>
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                <CalendarClock className="size-3.5" aria-hidden="true" />
                Date et heure
              </dt>
              <dd className="font-medium">
                {formatDateTime(violation.violationDate)}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                <MapPin className="size-3.5" aria-hidden="true" />
                Lieu
              </dt>
              <dd className="font-medium">{violation.location}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-muted-foreground">Montant figé</dt>
              <dd className="text-base font-semibold tabular-nums">
                {formatCurrency(violation.fineAmountSnapshot)}
              </dd>
            </div>
            {violation.description ? (
              <div className="flex flex-col gap-1 sm:col-span-2">
                <dt className="text-muted-foreground">Observations</dt>
                <dd className="leading-5">{violation.description}</dd>
              </div>
            ) : null}
          </dl>

          {violation.status === "CANCELLED" &&
          violation.cancellationReason ? (
            <div className="mt-4 rounded-lg border border-critical/20 bg-critical-container/40 p-3 text-sm leading-5 text-on-critical-container">
              <strong>Motif d&apos;annulation :</strong>{" "}
              {violation.cancellationReason}
            </div>
          ) : null}
          {violation.disputeReason ? (
            <div className="mt-4 rounded-lg border border-warning/20 bg-warning-container/50 p-3 text-sm leading-5 text-on-warning-container">
              <strong>Contestation :</strong> {violation.disputeReason}
            </div>
          ) : null}
        </article>

        <div className="flex flex-col gap-3">
          <article className={cardClass}>
            <div className="mb-3 flex items-center gap-2">
              <UserRound className="size-4 text-primary" aria-hidden="true" />
              <h2 className="text-base font-semibold tracking-tight">Conducteur</h2>
            </div>
            <Link
              href={`/conducteurs/${violation.driver.id}`}
              className="text-sm font-medium hover:text-primary hover:underline"
            >
              {violation.driver.name}
            </Link>
            <p className="mt-1 font-mono text-sm text-muted-foreground">
              {violation.driver.driverLicenseNumber ?? "Permis non renseigné"}
            </p>
            <dl className="mt-3 flex flex-col gap-2 border-t border-border pt-3 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Téléphone</dt>
                <dd className="font-medium">{violation.driver.phone}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Adresse</dt>
                <dd className="max-w-[62%] text-right font-medium">
                  {violation.driver.address || "Non renseignée"}
                </dd>
              </div>
              {violation.driver.accountEmail ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Compte</dt>
                  <dd className="max-w-[62%] break-all text-right font-medium">
                    {violation.driver.accountEmail}
                  </dd>
                </div>
              ) : null}
            </dl>
          </article>

          <article className={cardClass}>
            <div className="mb-3 flex items-center gap-2">
              <CarFront className="size-4 text-primary" aria-hidden="true" />
              <h2 className="text-base font-semibold tracking-tight">Véhicule</h2>
            </div>
            <Link
              href={`/vehicules/${violation.vehicle.id}`}
              className="font-mono text-sm font-medium hover:text-primary hover:underline"
            >
              {violation.vehicle.registrationNumber}
            </Link>
            <p className="mt-1 text-sm">
              {violation.vehicle.make} {violation.vehicle.model}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {VEHICLE_TYPE_LABELS[violation.vehicle.vehicleType as VehicleType]}{" "}
              · {violation.vehicle.color}
            </p>
          </article>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <article className={cardClass}>
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-base font-semibold tracking-tight">Agent verbalisateur</h2>
          </div>
          <p className="text-sm font-medium">{violation.officer.name}</p>
          <p className="mt-1 break-all text-sm text-muted-foreground">
            {violation.officer.email}
          </p>
          <p className="mt-3 border-t border-border pt-3 text-sm text-muted-foreground">
            Enregistrée le {formatDateTime(violation.createdAt)} · mise à jour{" "}
            {formatRelativeTime(violation.updatedAt)}
          </p>
        </article>

        {hasPermission(actor.role, PERMISSIONS.PAYMENTS_READ) ? (
        <article className={cardClass}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CreditCard className="size-4 text-primary" aria-hidden="true" />
              <h2 className="text-base font-semibold tracking-tight">Solde et paiements</h2>
            </div>
          </div>

          <dl className="flex flex-col gap-2 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Amende initiale</dt>
              <dd className="font-medium tabular-nums">
                {formatCurrency(violation.balance.fineAmount)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Total net encaissé</dt>
              <dd className="font-medium tabular-nums">
                {formatCurrency(violation.balance.paidAmount)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Remboursements</dt>
              <dd className="font-medium tabular-nums">
                {formatCurrency(violation.balance.refundedAmount)}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-t border-border pt-2">
              <dt className="font-semibold">Solde restant</dt>
              <dd className="text-sm font-semibold tabular-nums">
                {formatCurrency(violation.balance.outstandingAmount)}
              </dd>
            </div>
          </dl>

          <div className="mt-3 border-t border-border pt-3">
            {violation.payments.length === 0 ? (
              <p className="text-sm leading-5 text-muted-foreground">
                Aucun paiement associé.
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {violation.payments.map((payment) => (
                  <li
                    key={payment.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/paiements/${payment.id}`}
                        className="font-mono text-sm font-medium hover:text-primary hover:underline"
                      >
                        {payment.reference}
                      </Link>
                      <p className="text-sm text-muted-foreground">
                        {formatDateTime(payment.paymentDate)} ·{" "}
                        {PAYMENT_METHOD_LABELS[payment.method]}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium tabular-nums">
                        {formatCurrency(payment.amount)}
                      </span>
                      <StatusBadge kind="payment" status={payment.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {canRegisterPayment ? (
            <Button
              asChild
              variant="outline"
              className="mt-3 h-8 w-full gap-1.5 rounded-lg text-sm"
            >
              <Link
                href={`/paiements/nouveau?infraction=${violation.referenceNumber}`}
              >
                <Plus className="size-3.5" aria-hidden="true" />
                Enregistrer un paiement
              </Link>
            </Button>
          ) : null}
        </article>
        ) : (
          <article className={cardClass}>
            <div className="mb-3 flex items-center gap-2">
              <CreditCard className="size-4 text-primary" aria-hidden="true" />
              <h2 className="text-base font-semibold tracking-tight">Amende évaluée</h2>
            </div>
            <p className="text-lg font-semibold tabular-nums">
              {formatCurrency(violation.balance.fineAmount)}
            </p>
          </article>
        )}

        <article className={cardClass}>
          <div className="mb-3 flex items-center gap-2">
            <History className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-base font-semibold tracking-tight">Historique</h2>
          </div>
          {violation.history.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Aucun évènement enregistré.
            </p>
          ) : (
            <ol className="flex flex-col gap-3">
              {violation.history.map((entry) => (
                <li key={entry.id} className="flex gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <p className="text-sm leading-4 text-foreground">
                      {entry.description}
                    </p>
                    <span className="text-sm text-muted-foreground">
                      {entry.actorName ?? "Système"} ·{" "}
                      {formatDateTime(entry.createdAt)}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </article>
      </section>
      <article className={cardClass}>
        <div className="mb-4 flex items-center gap-2.5">
          <ImageIcon className="size-5 text-primary" aria-hidden="true" />
          <h2 className="text-lg font-semibold tracking-tight">Preuves photographiques</h2>
        </div>
        {violation.evidencePhotoData.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {violation.evidencePhotoData.map((photo, index) => (
              <Image
                key={`${violation.id}-evidence-${index}`}
                src={photo}
                alt={`Photo de preuve ${index + 1}`}
                width={960}
                height={640}
                unoptimized
                className="max-h-96 w-full rounded-lg border border-border bg-background object-contain"
              />
            ))}
          </div>
        ) : (
          <div className="flex min-h-28 items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-background px-4 py-6 text-sm text-muted-foreground">
            <ImageOff className="size-5 shrink-0" aria-hidden="true" />
            <p>Aucune photo de preuve n’a été ajoutée à ce constat.</p>
          </div>
        )}
      </article>


    </PageContainer>
  );
}
