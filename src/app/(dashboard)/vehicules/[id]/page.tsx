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
  "rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]";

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
    <PageContainer>
      <SuccessBanner success={succes} />

      <div>
        <Button
          asChild
          variant="ghost"
          className="h-8 gap-1.5 rounded-md px-2 text-[11px] text-muted-foreground"
        >
          <Link href="/vehicules">
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Retour aux véhicules
          </Link>
        </Button>
      </div>

      <PageHeader
        title={vehicle.registrationNumber}
        description={`${vehicle.make} ${vehicle.model} · ${VEHICLE_TYPE_LABELS[vehicle.vehicleType]}`}
        actions={
          canUpdate ? (
            <Button
              asChild
              variant="outline"
              className="h-9 gap-2 rounded-lg bg-card"
            >
              <Link href={`/vehicules/${vehicle.id}/modifier`}>
                <Pencil className="size-4" aria-hidden="true" />
                Modifier
              </Link>
            </Button>
          ) : null
        }
      />

      <section className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <article className={`${cardClass} lg:col-span-2`}>
          <div className="mb-4 flex items-center gap-2">
            <CarFront className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Caractéristiques</h2>
          </div>
          <dl className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <dt className="text-muted-foreground">Immatriculation</dt>
              <dd className="font-mono text-[12px] font-medium">
                {vehicle.registrationNumber}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-muted-foreground">Type</dt>
              <dd className="font-medium">
                {VEHICLE_TYPE_LABELS[vehicle.vehicleType as VehicleType]}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-muted-foreground">Marque et modèle</dt>
              <dd className="font-medium">
                {vehicle.make} {vehicle.model}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-muted-foreground">Couleur</dt>
              <dd className="font-medium">{vehicle.color}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-muted-foreground">Créé le</dt>
              <dd className="font-medium">{formatDateTime(vehicle.createdAt)}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-muted-foreground">Modifié le</dt>
              <dd className="font-medium">{formatDateTime(vehicle.updatedAt)}</dd>
            </div>
          </dl>
        </article>

        <div className="flex flex-col gap-3">
          <article className={cardClass}>
            <div className="mb-3 flex items-center gap-2">
              <UserRound className="size-4 text-primary" aria-hidden="true" />
              <h2 className="text-sm font-semibold">Conducteur associé</h2>
            </div>
            <Link
              href={`/conducteurs/${vehicle.driver.id}`}
              className="text-sm font-medium text-foreground hover:text-primary hover:underline"
            >
              {vehicle.driver.name}
            </Link>
            <p className="mt-1 font-mono text-[11px] text-muted-foreground">
              {vehicle.driver.driverLicenseNumber}
            </p>
            {vehicle.driver.accountEmail ? (
              <p className="mt-2 break-all text-[10px] text-muted-foreground">
                Compte portail : {vehicle.driver.accountEmail}
              </p>
            ) : (
              <p className="mt-2 text-[10px] text-muted-foreground">
                Aucun compte portail lié.
              </p>
            )}
          </article>

          <article className={cardClass}>
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">
                Infractions associées
              </span>
              <ClipboardList
                className="size-4 text-primary"
                aria-hidden="true"
              />
            </div>
            <p className="mt-3 text-3xl font-semibold tabular-nums">
              {formatNumber(vehicle.violationCount)}
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground">
              Le véhicule ne peut pas être supprimé si cet historique est non
              vide.
            </p>
          </article>
        </div>
      </section>

      <section className={cardClass}>
        <div className="mb-4">
          <h2 className="text-sm font-semibold">Historique des infractions</h2>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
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
              {vehicle.violations.map((violation) => (
                <TableRow key={violation.id} className="border-border">
                  <TableCell className="px-2 py-2.5 font-mono text-[11px] font-medium">
                    {violation.referenceNumber}
                  </TableCell>
                  <TableCell className="px-2 py-2.5">
                    <span className="block text-xs">{violation.categoryName}</span>
                    <span className="block text-[10px] text-muted-foreground">
                      {violation.location}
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
