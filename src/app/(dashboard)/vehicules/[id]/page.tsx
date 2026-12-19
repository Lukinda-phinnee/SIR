import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CarFront,
  ClipboardList,
  Pencil,
  UserRound,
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
  formatDateTime,
  formatNumber,
} from "@/lib/format";
import {
  VEHICLE_TYPE_LABELS,
  type VehicleType,
} from "@/types/domain";
import { getVehicleDetails } from "@/features/vehicles/vehicle.service";
export const metadata: Metadata = { title: "Détail du véhicule" };
export const dynamic = "force-dynamic";
const cardClass =
  "rounded-xl border border-border bg-white p-4 dark:bg-black sm:p-5";
export default async function VehicleDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ succes?: string }>;
}) {
  const actor = await requirePagePermission(PERMISSIONS.VEHICLES_READ);
  const { id } = await params;
  const { succes } = await searchParams;
  const vehicle = await getVehicleDetails(actor, id);
  if (!vehicle) notFound();
  const canUpdate = hasPermission(actor.role, PERMISSIONS.VEHICLES_UPDATE);
  return (
    <PageContainer className="gap-5 lg:gap-6">
      <SuccessBanner success={succes} />
      <div>
        <Button
          asChild
          variant="ghost"
          className="h-10 gap-2 rounded-lg px-3 text-sm text-muted-foreground"
        >
          <Link href="/vehicules">
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Retour aux véhicules
          </Link>
        </Button>
      </div>
      <PageHeader
        className="rounded-2xl border border-blue-700 bg-blue-700 px-4 py-5 text-white shadow-[0_12px_32px_rgba(29,78,216,0.18)] sm:px-5 sm:py-6 [&_h1]:font-mono [&_h1]:text-3xl [&_h1]:tracking-[0.04em] [&_h1]:text-white [&_p]:text-blue-100"
        eyebrow="DOSSIER VÉHICULE"
        title={vehicle.registrationNumber}
        description={`${vehicle.make} ${vehicle.model} · ${VEHICLE_TYPE_LABELS[vehicle.vehicleType]} · ${vehicle.color}`}
        actions={
          canUpdate ? (
            <Button
              asChild
              variant="outline"
              className="h-11 gap-2 rounded-lg border-white/30 bg-white px-4 font-semibold text-blue-800 hover:bg-blue-50 hover:text-blue-900"
            >
              <Link href={`/vehicules/${vehicle.id}/modifier`}>
                <Pencil className="size-4" aria-hidden="true" />
                Modifier
              </Link>
            </Button>
          ) : null
        }
      />
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <article className={`${cardClass} lg:col-span-2`}>
          <div className="mb-5 flex items-center gap-2.5">
            <CarFront className="size-5 text-primary" aria-hidden="true" />
            <h2 className="text-lg font-semibold tracking-tight">Caractéristiques</h2>
          </div>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-5 text-sm sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <dt className="text-muted-foreground">Immatriculation</dt>
              <dd className="font-mono text-lg font-semibold tracking-wide">
                {vehicle.registrationNumber}
              </dd>
            </div>
            <div className="flex flex-col gap-1.5">
              <dt className="text-muted-foreground">Type</dt>
              <dd className="font-medium">
                {VEHICLE_TYPE_LABELS[vehicle.vehicleType as VehicleType]}
              </dd>
            </div>
            <div className="flex flex-col gap-1.5">
              <dt className="text-muted-foreground">Marque et modèle</dt>
              <dd className="font-medium">
                {vehicle.make} {vehicle.model}
              </dd>
            </div>
            <div className="flex flex-col gap-1.5">
              <dt className="text-muted-foreground">Couleur</dt>
              <dd className="font-medium">{vehicle.color}</dd>
            </div>
            <div className="flex flex-col gap-1.5">
              <dt className="text-muted-foreground">Créé le</dt>
              <dd className="font-medium">{formatDateTime(vehicle.createdAt)}</dd>
            </div>
            <div className="flex flex-col gap-1.5">
              <dt className="text-muted-foreground">Modifié le</dt>
              <dd className="font-medium">{formatDateTime(vehicle.updatedAt)}</dd>
            </div>
          </dl>
        </article>
        <div className="flex flex-col gap-4">
          <article className={cardClass}>
            <div className="mb-4 flex items-center gap-2.5">
              <UserRound className="size-5 text-primary" aria-hidden="true" />
              <h2 className="text-base font-semibold tracking-tight">Propriétaire enregistré</h2>
            </div>
            {vehicle.ownerIdNumber && <p className="text-sm">Pièce d’identité : {vehicle.ownerIdNumber}</p>}
            {vehicle.ownerName ? (
              <>
                <p className="text-base font-semibold">{vehicle.ownerName}</p>
                <p className="mt-2 font-mono text-sm text-muted-foreground">
                  {vehicle.ownerPhone}
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">
                Les anciennes données ne précisaient pas le propriétaire.
              </p>
            )}
          </article>
          <article className={cardClass}>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">
                Infractions associées
              </span>
              <ClipboardList
                className="size-5 text-primary"
                aria-hidden="true"
              />
            </div>
            <p className="mt-4 text-4xl font-semibold tracking-tight tabular-nums">
              {formatNumber(vehicle.violationCount)}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Le véhicule ne peut pas être supprimé si cet historique est non
              vide.
            </p>
          </article>
        </div>
      </section>
      <section className={`${cardClass} overflow-hidden`}>
        <div className="mb-4">
          <h2 className="text-lg font-semibold">Historique des infractions</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Procès-verbaux enregistrés pour ce véhicule.
          </p>
        </div>
        {vehicle.violations.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="Aucune infraction associée"
            description="Ce véhicule ne possède aucun procès-verbal enregistré."
            className="border-0 bg-background"
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="h-11 bg-slate-900 px-4 text-xs font-semibold tracking-wide text-white uppercase">
                  Référence
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-4 text-xs font-semibold tracking-wide text-white uppercase">
                  Infraction
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-4 text-xs font-semibold tracking-wide text-white uppercase">
                  Date
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-4 text-xs font-semibold tracking-wide text-white uppercase">
                  Montant
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-4 text-xs font-semibold tracking-wide text-white uppercase">
                  Statut
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vehicle.violations.map((violation) => (
                <TableRow key={violation.id} className="border-border/70 odd:bg-white even:bg-blue-50/80 hover:bg-blue-100 dark:odd:bg-black dark:even:bg-slate-950">
                  <TableCell className="px-4 py-2.5 font-mono text-sm font-medium">
                    {violation.referenceNumber}
                  </TableCell>
                  <TableCell className="px-4 py-2.5">
                    <span className="block text-sm">{violation.categoryName}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {violation.location}
                    </span>
                  </TableCell>
                  <TableCell className="px-4 py-2.5 text-sm text-foreground">
                    {formatDate(violation.violationDate)}
                  </TableCell>
                  <TableCell className="px-4 py-2.5 text-sm font-medium tabular-nums">
                    {formatCurrency(violation.amount)}
                  </TableCell>
                  <TableCell className="px-4 py-2.5">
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
