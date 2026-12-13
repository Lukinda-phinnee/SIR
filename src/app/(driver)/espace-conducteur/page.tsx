import type { Metadata } from "next";
import {
  CalendarDays,
  CarFront,
  ClipboardList,
  CreditCard,
  MapPin,
  Phone,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { MetricCard } from "@/components/shared/metric-card";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requirePageRole } from "@/lib/auth/guard";
import { logServerError } from "@/lib/db/errors";
import {
  formatCurrency,
  formatDate,
  formatDateInput,
  formatDateTime,
} from "@/lib/format";
import {
  PAYMENT_METHOD_LABELS,
  VEHICLE_TYPE_LABELS,
  type VehicleType,
} from "@/types/domain";
import { getDriverPortalData } from "@/features/drivers/driver-portal.service";

export const metadata: Metadata = {
  title: "Espace conducteur",
};

export const dynamic = "force-dynamic";

const cardClass =
  "rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]";

export default async function DriverPortalPage() {
  const actor = await requirePageRole(["DRIVER"]);

  let data;

  try {
    data = await getDriverPortalData(actor);
  } catch (error) {
    logServerError("Chargement de l'espace conducteur", error);
    return (
      <PageContainer>
        <PageHeader title="Mon espace conducteur" />
        <ErrorState
          title="Votre espace n'a pas pu être chargé"
          description="La connexion à la base de données a échoué. Vos données ne sont ni affichées ni inventées."
        />
      </PageContainer>
    );
  }

  if (!data) {
    return (
      <PageContainer>
        <PageHeader title="Mon espace conducteur" />
        <EmptyState
          icon={UserRound}
          title="Aucun dossier conducteur associé"
          description="Votre compte existe, mais aucun dossier de conducteur n'y est relié. Contactez l'administration pour rattacher votre permis."
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        title="Mon espace conducteur"
        description="Consultation sécurisée de votre profil, de vos véhicules et de votre historique personnel."
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success-container px-2.5 py-1 text-[11px] font-medium text-on-success-container">
            <ShieldCheck className="size-3.5" aria-hidden="true" />
            Accès limité à votre dossier
          </span>
        }
      />

      <section aria-label="Mes indicateurs">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            label="Mes infractions"
            value={data.metrics.totalViolations.toLocaleString("fr-FR")}
            hint="Historique personnel"
            icon={ClipboardList}
            tone="primary"
          />
          <MetricCard
            label="En attente de paiement"
            value={data.metrics.pendingCount.toLocaleString("fr-FR")}
            hint={
              data.metrics.pendingCount > 0
                ? `${formatCurrency(data.metrics.pendingAmount)} à régler (simulation)`
                : "Aucune amende en attente"
            }
            icon={CreditCard}
            tone="warning"
          />
          <MetricCard
            label="Mes véhicules"
            value={data.metrics.vehicleCount.toLocaleString("fr-FR")}
            hint="Véhicules rattachés à votre permis"
            icon={CarFront}
            tone="primary"
          />
          <MetricCard
            label="Montant réglé"
            value={formatCurrency(data.metrics.paidAmount)}
            hint={`${data.metrics.paidCount} infraction${data.metrics.paidCount > 1 ? "s" : ""} payée${data.metrics.paidCount > 1 ? "s" : ""} (simulation)`}
            icon={ShieldCheck}
            tone="success"
          />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <article className={cardClass}>
          <div className="mb-4 flex items-center gap-2">
            <UserRound className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Mon profil conducteur</h2>
          </div>
          <dl className="flex flex-col gap-3 text-xs">
            <div className="flex items-start justify-between gap-3">
              <dt className="text-muted-foreground">Numéro de permis</dt>
              <dd className="text-right font-mono text-[11px] font-medium text-foreground">
                {data.driver.driverLicenseNumber}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                <Phone className="size-3.5" aria-hidden="true" />
                Téléphone
              </dt>
              <dd className="text-right text-foreground">{data.driver.phone}</dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                <MapPin className="size-3.5" aria-hidden="true" />
                Adresse
              </dt>
              <dd className="max-w-[60%] text-right text-foreground">
                {data.driver.address || "Non renseignée"}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                <CalendarDays className="size-3.5" aria-hidden="true" />
                Date de naissance
              </dt>
              <dd className="text-right text-foreground">
                {data.driver.dateOfBirth
                  ? formatDateInput(data.driver.dateOfBirth).split("-").reverse().join("/")
                  : "Non renseignée"}
              </dd>
            </div>
          </dl>
        </article>

        <article className={`${cardClass} lg:col-span-2`}>
          <div className="mb-4 flex items-center gap-2">
            <CarFront className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Mes véhicules</h2>
          </div>

          {data.vehicles.length === 0 ? (
            <EmptyState
              icon={CarFront}
              title="Aucun véhicule rattaché"
              description="L'administration peut rattacher vos véhicules à votre dossier conducteur."
              className="border-0 bg-background"
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="h-8 px-2 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                    Immatriculation
                  </TableHead>
                  <TableHead className="h-8 px-2 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                    Marque / modèle
                  </TableHead>
                  <TableHead className="h-8 px-2 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                    Type
                  </TableHead>
                  <TableHead className="h-8 px-2 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                    Couleur
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.vehicles.map((vehicle) => (
                  <TableRow key={vehicle.id} className="border-border">
                    <TableCell className="px-2 py-2.5 font-mono text-[11px] font-medium">
                      {vehicle.registrationNumber}
                    </TableCell>
                    <TableCell className="px-2 py-2.5 text-xs">
                      {vehicle.make} {vehicle.model}
                    </TableCell>
                    <TableCell className="px-2 py-2.5 text-xs text-muted-foreground">
                      {VEHICLE_TYPE_LABELS[vehicle.vehicleType as VehicleType]}
                    </TableCell>
                    <TableCell className="px-2 py-2.5 text-xs text-muted-foreground">
                      {vehicle.color}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </article>
      </section>

      <section className={cardClass}>
        <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <ClipboardList className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Mes infractions</h2>
          </div>
          <p className="text-[11px] text-muted-foreground">
            {data.violations.length} dossier
            {data.violations.length > 1 ? "s" : ""} au total
          </p>
        </div>

        {data.violations.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="Aucune infraction enregistrée"
            description="Votre historique personnel est vide pour le moment."
            className="border-0 bg-background"
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="h-8 px-2 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Référence
                </TableHead>
                <TableHead className="h-8 px-2 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Infraction
                </TableHead>
                <TableHead className="h-8 px-2 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Date
                </TableHead>
                <TableHead className="h-8 px-2 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Amende
                </TableHead>
                <TableHead className="h-8 px-2 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Solde dû
                </TableHead>
                <TableHead className="h-8 px-2 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Statut
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.violations.map((violation) => (
                <TableRow key={violation.id} className="border-border">
                  <TableCell className="px-2 py-2.5 font-mono text-[11px] font-medium">
                    {violation.referenceNumber}
                  </TableCell>
                  <TableCell className="px-2 py-2.5">
                    <span className="block text-xs text-foreground">
                      {violation.categoryName}
                    </span>
                    <span className="block text-[10px] text-muted-foreground">
                      {violation.location} · {violation.plate}
                    </span>
                  </TableCell>
                  <TableCell className="px-2 py-2.5 text-xs text-muted-foreground">
                    {formatDate(violation.violationDate)}
                  </TableCell>
                  <TableCell className="px-2 py-2.5 text-xs font-medium tabular-nums">
                    {formatCurrency(violation.fineAmount)}
                  </TableCell>
                  <TableCell className="px-2 py-2.5 text-xs font-medium tabular-nums">
                    {formatCurrency(violation.outstandingAmount)}
                  </TableCell>
                  <TableCell className="px-2 py-2.5">
                    <StatusBadge kind="violation" status={violation.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      <section className={cardClass}>
        <div className="mb-4 flex items-center gap-2">
          <CreditCard className="size-4 text-primary" aria-hidden="true" />
          <h2 className="text-sm font-semibold">
            Mes paiements simulés
          </h2>
        </div>

        {data.payments.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title="Aucun paiement enregistré"
            description="Les paiements simulés associés à vos infractions apparaîtront ici."
            className="border-0 bg-background"
          />
        ) : (
          <ul className="divide-y divide-border">
            {data.payments.map((payment) => (
              <li
                key={payment.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-mono text-[11px] font-medium">
                    {payment.paymentReference}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {payment.violationReference} ·{" "}
                    {PAYMENT_METHOD_LABELS[payment.paymentMethod]} ·{" "}
                    {formatDateTime(payment.paymentDate)}
                  </span>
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
        <p className="mt-4 border-t border-border pt-3 text-[10px] leading-4 text-muted-foreground">
          Aucun paiement réel n&apos;est traité par SIGSIR. Ce prototype
          éducatif simule uniquement l&apos;enregistrement des paiements.
        </p>
      </section>
    </PageContainer>
  );
}
