import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  CarFront,
  ClipboardList,
  Mail,
  MapPin,
  Pencil,
  Phone,
  UserRound,
  Wallet,
} from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { SuccessBanner } from "@/components/shared/success-banner";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requirePagePermission } from "@/lib/auth/guard";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import {
  formatCurrency,
  formatDate,
  formatDateInput,
  formatDateTime,
  formatNumber,
} from "@/lib/format";
import { VEHICLE_TYPE_LABELS, type VehicleType } from "@/types/domain";
import { getDriverDetails } from "@/features/drivers/driver.service";

export const metadata: Metadata = { title: "Détail du conducteur" };
export const dynamic = "force-dynamic";

const cardClass =
  "rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]";

export default async function DriverDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ succes?: string }>;
}) {
  const actor = await requirePagePermission(PERMISSIONS.DRIVERS_READ);
  const { id } = await params;
  const { succes } = await searchParams;
  const driver = await getDriverDetails(actor, id);

  if (!driver) notFound();

  const canUpdate = hasPermission(actor.role, PERMISSIONS.DRIVERS_UPDATE);
  const fullName = `${driver.firstName} ${driver.lastName}`.trim();

  return (
    <PageContainer>
      <SuccessBanner success={succes} />

      <div>
        <Button
          asChild
          variant="ghost"
          className="h-8 gap-1.5 rounded-md px-2 text-[11px] text-muted-foreground"
        >
          <Link href="/conducteurs">
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Retour aux conducteurs
          </Link>
        </Button>
      </div>

      <PageHeader
        className="items-center rounded-2xl border border-slate-800 bg-slate-950 px-4 py-5 text-white sm:px-5 sm:py-6 [&_h1]:text-white [&_p]:text-slate-200"
        eyebrow="DOSSIER CONDUCTEUR"
        title={fullName}
        description="Dossier du conducteur, véhicules et historique d'infractions."
        actions={
          canUpdate ? (
            <Button
              asChild
              variant="outline"
              className="h-9 gap-2 rounded-lg bg-card"
            >
              <Link href={`/conducteurs/${driver.id}/modifier`}>
                <Pencil className="size-4" aria-hidden="true" />
                Modifier
              </Link>
            </Button>
          ) : null
        }
      />

      <section className="grid grid-cols-1 gap-3 lg:grid-cols-4">
        <article className={cardClass}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-muted-foreground">Véhicules</span>
            <CarFront className="size-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-3 text-3xl font-semibold tabular-nums">
            {formatNumber(driver.vehicleCount)}
          </p>
          <p className="mt-1 text-[10px] text-muted-foreground">
            Véhicules rattachés
          </p>
        </article>
        <article className={cardClass}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-muted-foreground">
              Infractions
            </span>
            <ClipboardList className="size-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-3 text-3xl font-semibold tabular-nums">
            {formatNumber(driver.violationCount)}
          </p>
          <p className="mt-1 text-[10px] text-muted-foreground">
            Historique complet
          </p>
        </article>
        <article className={cardClass}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-muted-foreground">
              Amendes en attente
            </span>
            <Wallet className="size-4 text-warning" aria-hidden="true" />
          </div>
          <p className="mt-3 text-3xl font-semibold tabular-nums">
            {formatNumber(driver.pendingCount)}
          </p>
          <p className="mt-1 text-[10px] text-muted-foreground">
            Dossiers non réglés
          </p>
        </article>
        <article className={cardClass}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-muted-foreground">
              Montant impayé
            </span>
            <Wallet className="size-4 text-warning" aria-hidden="true" />
          </div>
          <p className="mt-3 text-2xl font-semibold tabular-nums">
            {formatCurrency(driver.pendingAmount)}
          </p>
          <p className="mt-1 text-[10px] text-muted-foreground">
            Somme des infractions en attente
          </p>
          </article>
        </section>

      <section className="grid grid-cols-1 items-start gap-4 lg:grid-cols-4">
        <article className={`${cardClass} lg:col-span-3`}>
          <div className="mb-4 flex items-center gap-2">
            <UserRound className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Informations personnelles</h2>
          </div>
          <dl className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <dt className="text-muted-foreground">Numéro de permis</dt>
              <dd className="font-mono text-sm font-semibold">
                {driver.driverLicenseNumber}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-muted-foreground">Numéro d’identité</dt>
              <dd className="font-medium">{driver.nationalIdNumber || "Non renseigné"}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                <Phone className="size-3.5" aria-hidden="true" />
                Téléphone
              </dt>
              <dd className="font-medium">{driver.phone}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                <MapPin className="size-3.5" aria-hidden="true" />
                Adresse
              </dt>
              <dd className="font-medium">{driver.address || "Non renseignée"}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                <CalendarDays className="size-3.5" aria-hidden="true" />
                Date de naissance
              </dt>
              <dd className="font-medium">
                {driver.dateOfBirth
                  ? formatDateInput(driver.dateOfBirth)
                      .split("-")
                      .reverse()
                      .join("/")
                  : "Non renseignée"}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-muted-foreground">Créé le</dt>
              <dd className="font-medium">{formatDateTime(driver.createdAt)}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-muted-foreground">Modifié le</dt>
              <dd className="font-medium">{formatDateTime(driver.updatedAt)}</dd>
            </div>
          </dl>
        </article>

        <aside className="flex flex-col gap-4">
          <article className={`${cardClass} p-3`}>
            {driver.photoData ? <Image src={driver.photoData} alt={`Photo de ${fullName}`} width={480} height={600} unoptimized className="aspect-[4/5] w-full rounded-lg object-cover" /> : <div className="flex aspect-[4/5] items-center justify-center rounded-lg bg-blue-50 text-5xl font-semibold text-blue-800 dark:bg-slate-900 dark:text-blue-200">{driver.firstName.slice(0,1)}{driver.lastName.slice(0,1)}</div>}
            <p className="mt-2 text-xs font-medium text-foreground">Portrait du conducteur</p>
          </article>
          {driver.idCardPhotoData ? (
            <article className={`${cardClass} p-3`}>
              <Image src={driver.idCardPhotoData} alt={`Carte d’identité de ${fullName}`} width={640} height={400} unoptimized className="aspect-[1.6/1] w-full rounded-lg object-cover" />
              <p className="mt-2 text-xs font-medium text-foreground">Photo de la carte d’identité</p>
            </article>
          ) : null}
          <article className={cardClass}>
          <div className="mb-4 flex items-center gap-2">
            <Mail className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Compte historique</h2>
          </div>

          {driver.account ? (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-muted-foreground">E-mail</span>
                <span className="break-all text-xs font-medium">
                  {driver.account.email}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted-foreground">Statut</span>
                <span
                  className={
                    driver.account.isActive
                      ? "inline-flex items-center gap-1.5 rounded-full bg-success-container px-2 py-0.5 text-[10px] font-medium text-on-success-container"
                      : "inline-flex items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
                  }
                >
                  <span
                    className={
                      driver.account.isActive
                        ? "size-1.5 rounded-full bg-success"
                        : "size-1.5 rounded-full bg-muted-foreground"
                    }
                    aria-hidden="true"
                  />
                  {driver.account.isActive ? "Actif" : "Inactif"}
                </span>
              </div>
              <p className="text-[10px] leading-4 text-muted-foreground">
                Compte historique conservé. La connexion à l&apos;application
                est désactivée.
              </p>
            </div>
          ) : (
            <p className="text-xs leading-5 text-muted-foreground">
              Aucun compte utilisateur n&apos;est associé. Le dossier conducteur
              reste consultable indépendamment de toute connexion.
            </p>
          )}
          </article>
        </aside>
      </section>

      <section className={cardClass}>
        <div className="mb-4 flex items-center gap-2">
          <CarFront className="size-4 text-primary" aria-hidden="true" />
          <h2 className="text-sm font-semibold">Véhicules associés</h2>
        </div>

        {driver.vehicles.length === 0 ? (
          <EmptyState
            icon={CarFront}
            title="Aucun véhicule rattaché"
            description="Ajoutez un véhicule depuis le module Véhicules et rattachez-le à ce conducteur."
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
              {driver.vehicles.map((vehicle) => (
                <TableRow key={vehicle.id} className="border-border">
                  <TableCell className="px-2 py-2.5">
                    <Link
                      href={`/vehicules/${vehicle.id}`}
                      className="font-mono text-[11px] font-medium hover:text-primary hover:underline"
                    >
                      {vehicle.registrationNumber}
                    </Link>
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
      </section>

      <section className={cardClass}>
        <div className="mb-4 flex items-center gap-2">
          <ClipboardList className="size-4 text-primary" aria-hidden="true" />
          <h2 className="text-sm font-semibold">Historique des infractions</h2>
        </div>

        {driver.violations.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="Aucune infraction enregistrée"
            description="Le dossier ne contient aucun procès-verbal."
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
                  Montant
                </TableHead>
                <TableHead className="h-8 px-2 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Statut
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {driver.violations.map((violation) => (
                <TableRow key={violation.id} className="border-border">
                  <TableCell className="px-2 py-2.5 font-mono text-[11px] font-medium">
                    {violation.referenceNumber}
                  </TableCell>
                  <TableCell className="px-2 py-2.5">
                    <span className="block text-xs">{violation.categoryName}</span>
                    <span className="block text-[10px] text-muted-foreground">
                      {violation.plate} · {violation.location}
                    </span>
                  </TableCell>
                  <TableCell className="px-2 py-2.5 text-xs text-muted-foreground">
                    {formatDate(violation.violationDate)}
                  </TableCell>
                  <TableCell className="px-2 py-2.5 text-xs font-medium tabular-nums">
                    {formatCurrency(violation.amount)}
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
    </PageContainer>
  );
}
