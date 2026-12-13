import type { Metadata } from "next";
import Link from "next/link";
import { CarFront, Plus, Search } from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { SuccessBanner } from "@/components/shared/success-banner";
import { ErrorState } from "@/components/shared/error-state";
import { EmptyState } from "@/components/shared/empty-state";
import { SearchField } from "@/components/shared/search-field";
import { Pagination } from "@/components/shared/pagination";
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
import { logServerError } from "@/lib/db/errors";
import { formatNumber } from "@/lib/format";
import { buildListHref } from "@/lib/pagination";
import {
  VEHICLE_TYPES,
  VEHICLE_TYPE_LABELS,
  type VehicleType,
} from "@/types/domain";
import { vehicleListQuerySchema } from "@/features/vehicles/vehicle.validation";
import { listVehicles } from "@/features/vehicles/vehicle.service";
import { getDriverOptions } from "@/features/drivers/driver.service";

export const metadata: Metadata = { title: "Véhicules" };
export const dynamic = "force-dynamic";

export default async function VehiclesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    type?: string;
    conducteur?: string;
    page?: string;
    succes?: string;
  }>;
}) {
  const actor = await requirePagePermission(PERMISSIONS.VEHICLES_READ);
  const rawParams = await searchParams;
  const query = vehicleListQuerySchema.parse({
    q: rawParams.q,
    type: rawParams.type,
    conducteur: rawParams.conducteur,
    page: rawParams.page,
  });
  const canManage = hasPermission(actor.role, PERMISSIONS.VEHICLES_CREATE);
  const isFiltered =
    Boolean(query.q) ||
    query.type !== "all" ||
    (query.conducteur && query.conducteur !== "all");

  let result;
  let drivers;
  try {
    [result, drivers] = await Promise.all([
      listVehicles(actor, query),
      getDriverOptions(actor),
    ]);
  } catch (error) {
    logServerError("Liste des véhicules", error);
    return (
      <PageContainer>
        <PageHeader
          title="Véhicules"
          description="Registre des véhicules et de leurs conducteurs."
        />
        <ErrorState
          title="Les véhicules n'ont pas pu être chargés"
          description="La base de données a renvoyé une erreur. Aucune donnée n'est affichée par défaut."
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <SuccessBanner success={rawParams.succes} />

      <PageHeader
        title="Véhicules"
        description="Recherchez les véhicules enregistrés, leurs caractéristiques et leur conducteur associé."
        actions={
          canManage ? (
            <Button
              asChild
              className="h-9 gap-2 rounded-lg bg-primary px-3.5 text-[13px] hover:bg-primary-hover"
            >
              <Link href="/vehicules/nouveau">
                <Plus className="size-4" aria-hidden="true" />
                Nouveau véhicule
              </Link>
            </Button>
          ) : null
        }
      />

      <section className="rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        <form
          method="get"
          className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end"
        >
          <div className="w-full sm:max-w-xs">
            <label
              htmlFor="vehicle-search"
              className="mb-1 block text-[11px] font-medium text-muted-foreground"
            >
              Rechercher
            </label>
            <SearchField
              id="vehicle-search"
              name="q"
              defaultValue={query.q}
              placeholder="Immatriculation, marque, modèle…"
              label="Rechercher un véhicule par immatriculation, marque ou modèle"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="type"
              className="text-[11px] font-medium text-muted-foreground"
            >
              Type
            </label>
            <select
              id="type"
              name="type"
              defaultValue={query.type}
              className="h-9 rounded-lg border border-input bg-card px-3 text-[13px] text-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              <option value="all">Tous les types</option>
              {VEHICLE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {VEHICLE_TYPE_LABELS[type as VehicleType]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1 sm:max-w-52">
            <label
              htmlFor="conducteur"
              className="text-[11px] font-medium text-muted-foreground"
            >
              Conducteur
            </label>
            <select
              id="conducteur"
              name="conducteur"
              defaultValue={query.conducteur || "all"}
              className="h-9 max-w-full rounded-lg border border-input bg-card px-3 text-[13px] text-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              <option value="all">Tous les conducteurs</option>
              {drivers.map((driver) => (
                <option key={driver.id} value={driver.id}>
                  {driver.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Button type="submit" className="h-9 rounded-lg px-3.5 text-[13px]">
              Filtrer
            </Button>
            {isFiltered ? (
              <Button
                asChild
                variant="ghost"
                className="h-9 rounded-lg px-3 text-[13px] text-muted-foreground"
              >
                <Link href="/vehicules">Réinitialiser</Link>
              </Button>
            ) : null}
          </div>
        </form>
      </section>

      {result.items.length === 0 ? (
        <EmptyState
          icon={isFiltered ? Search : CarFront}
          title={
            isFiltered ? "Aucun véhicule ne correspond" : "Aucun véhicule enregistré"
          }
          description={
            isFiltered
              ? "Modifiez votre recherche ou réinitialisez les filtres."
              : "Enregistrez le premier véhicule et rattachez-le à un conducteur."
          }
          action={
            isFiltered ? (
              <Button asChild variant="outline" className="h-9 rounded-lg">
                <Link href="/vehicules">Réinitialiser les filtres</Link>
              </Button>
            ) : canManage ? (
              <Button asChild className="h-9 rounded-lg">
                <Link href="/vehicules/nouveau">
                  <Plus className="size-4" aria-hidden="true" />
                  Nouveau véhicule
                </Link>
              </Button>
            ) : null
          }
        />
      ) : (
        <section className="rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
            <p className="text-[11px] text-muted-foreground">
              {formatNumber(result.total)} véhicule
              {result.total > 1 ? "s" : ""}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Un véhicule ne peut pas être supprimé s&apos;il possède un
              historique.
            </p>
          </div>

          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="h-9 px-5 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Immatriculation
                </TableHead>
                <TableHead className="h-9 px-3 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Véhicule
                </TableHead>
                <TableHead className="h-9 px-3 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Type
                </TableHead>
                <TableHead className="h-9 px-3 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Conducteur
                </TableHead>
                <TableHead className="h-9 px-3 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Infractions
                </TableHead>
                <TableHead className="h-9 px-5 text-right text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.items.map((vehicle) => (
                <TableRow key={vehicle.id} className="border-border">
                  <TableCell className="px-5 py-3">
                    <Link
                      href={`/vehicules/${vehicle.id}`}
                      className="font-mono text-[12px] font-medium hover:text-primary hover:underline"
                    >
                      {vehicle.registrationNumber}
                    </Link>
                  </TableCell>
                  <TableCell className="px-3 py-3">
                    <span className="text-xs font-medium">
                      {vehicle.make} {vehicle.model}
                    </span>
                    <span className="block text-[10px] text-muted-foreground">
                      {vehicle.color}
                    </span>
                  </TableCell>
                  <TableCell className="px-3 py-3 text-xs text-muted-foreground">
                    {VEHICLE_TYPE_LABELS[vehicle.vehicleType]}
                  </TableCell>
                  <TableCell className="px-3 py-3">
                    <Link
                      href={`/conducteurs/${vehicle.driver.id}`}
                      className="text-xs text-foreground hover:text-primary hover:underline"
                    >
                      {vehicle.driver.name}
                    </Link>
                    <span className="block font-mono text-[10px] text-muted-foreground">
                      {vehicle.driver.driverLicenseNumber}
                    </span>
                  </TableCell>
                  <TableCell className="px-3 py-3 text-xs tabular-nums">
                    {formatNumber(vehicle.violationCount)}
                  </TableCell>
                  <TableCell className="px-5 py-3">
                    <div className="flex items-center justify-end">
                      <Button
                        asChild
                        variant="ghost"
                        className="h-8 rounded-md px-2 text-xs"
                      >
                        <Link href={`/vehicules/${vehicle.id}`}>Détails</Link>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="border-t border-border px-5 py-3">
            <Pagination
              currentPage={result.page}
              totalPages={result.totalPages}
              createHref={(page) =>
                buildListHref(
                  "/vehicules",
                  {
                    q: query.q,
                    type: query.type,
                    conducteur: query.conducteur,
                  },
                  page,
                )
              }
            />
          </div>
        </section>
      )}
    </PageContainer>
  );
}
