import type { Metadata } from "next";
import Link from "next/link";
import { CarFront, Plus, Search, ArrowRight } from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { SuccessBanner } from "@/components/shared/success-banner";
import { ErrorState } from "@/components/shared/error-state";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { requirePagePermission } from "@/lib/auth/guard";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { logServerError } from "@/lib/db/errors";
import { formatNumber } from "@/lib/format";
import { vehicleListQuerySchema } from "@/features/vehicles/vehicle.validation";
import { listVehicles } from "@/features/vehicles/vehicle.service";
import { lookupVehicleByPlate, searchVehiclesByPlate, type VehicleLookupResult, type VehiclePartialMatchResult } from "@/features/vehicles/vehicle-lookup";
import { VehiclePlateSearch } from "@/features/vehicles/components/vehicle-plate-search";
import { normalizePlate } from "@/features/vehicles/vehicle-utils";
import { VEHICLE_TYPES, VEHICLE_TYPE_LABELS } from "@/types/domain";
import { buildListHref } from "@/lib/pagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pagination } from "@/components/shared/pagination";

export const metadata: Metadata = { title: "Véhicules" };
export const dynamic = "force-dynamic";

type SearchParams = {
  plate?: string;
  type?: string;
  proprietaire?: string;
  page?: string;
  succes?: string;
  q?: string;
};

export default async function VehiclesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const actor = await requirePagePermission(PERMISSIONS.VEHICLES_READ);
  const rawParams = await searchParams;
  const canManage = hasPermission(actor.role, PERMISSIONS.VEHICLES_CREATE);

  const plateSearch = normalizePlate(rawParams.q ?? rawParams.plate ?? "");
  const isPlateSearch = Boolean(rawParams.plate && normalizePlate(rawParams.plate));

  let exactVehicle: VehicleLookupResult | null = null;
  let partialMatches: VehiclePartialMatchResult[] = [];
  let listResult: Awaited<ReturnType<typeof listVehicles>> | null = null;

  try {
    if (rawParams.plate !== undefined && isPlateSearch) {
      exactVehicle = await lookupVehicleByPlate(actor, plateSearch);
      partialMatches = await searchVehiclesByPlate(actor, plateSearch, 10);
    } else if (rawParams.plate === undefined) {
      const query = vehicleListQuerySchema.parse({
        q: rawParams.q,
        type: rawParams.type,
        proprietaire: rawParams.proprietaire,
        page: rawParams.page,
      });
      listResult = await listVehicles(actor, query);
    }
  } catch (error) {
    logServerError("Recherche véhicules", error);
    return (
      <PageContainer className="gap-5 lg:gap-6">
        <PageHeader
          title="Véhicules"
          description="Recherchez un véhicule par son immatriculation."
        />
        <ErrorState
          title="La recherche a échoué"
          description="Une erreur est survenue lors de la recherche. Veuillez réessayer."
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="gap-5 lg:gap-6">
      <SuccessBanner success={rawParams.succes} />

      <PageHeader
        className="items-center rounded-2xl border border-slate-800 bg-slate-950 px-4 py-5 text-white shadow-[0_12px_32px_rgba(15,23,42,0.16)] sm:px-5 sm:py-6 [&_h1]:text-3xl [&_h1]:tracking-tight [&_h1]:text-white [&_p]:text-slate-200"
        eyebrow="GESTION DE FLOTTE"
        title="Véhicules"
        description="Recherchez un véhicule par son numéro d'immatriculation pour consulter son dossier ou en créer un nouveau."
        actions={
          canManage ? (
            <Button
              asChild
              className="h-11 gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-slate-100"
            >
              <Link href="/vehicules/nouveau">
                <Plus className="size-4" aria-hidden="true" />
                Nouveau véhicule
              </Link>
            </Button>
          ) : null
        }
      />

      {/* Prominent plate search */}
      <section className="rounded-2xl border border-blue-200 bg-white p-4 shadow-sm dark:border-blue-900 dark:bg-black sm:p-5">
        <VehiclePlateSearch initialValue={plateSearch} />
      </section>

      {/* Search Results / Vehicle Profile */}
      {rawParams.plate !== undefined && !isPlateSearch ? (
        <EmptyState
          icon={Search}
          title="Saisissez une immatriculation"
          description="Entrez au moins un caractère pour rechercher un véhicule."
        />
      ) : isPlateSearch ? (
        exactVehicle ? (
          <VehicleFoundCard
            vehicle={exactVehicle}
            canManage={canManage}
            partialMatches={partialMatches.filter((v) => v.id !== exactVehicle.id)}
          />
        ) : partialMatches.length > 0 ? (
          <PartialMatchesCard
            plateSearch={plateSearch}
            matches={partialMatches}
            canManage={canManage}
          />
        ) : (
          <NoVehicleFoundCard plateSearch={plateSearch} canManage={canManage} />
        )
      ) : listResult ? (
        <VehicleListView
          result={listResult}
          canManage={canManage}
          query={vehicleListQuerySchema.parse({
            q: rawParams.q,
            type: rawParams.type,
            proprietaire: rawParams.proprietaire,
            page: rawParams.page,
          })}
        />
      ) : null}
    </PageContainer>
  );
}

// Vehicle found - exact match
function VehicleFoundCard({
  vehicle,
  canManage,
  partialMatches,
}: {
  vehicle: VehicleLookupResult;
  canManage: boolean;
  partialMatches: VehiclePartialMatchResult[];
}) {
  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-success/30 bg-success-container/30 p-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-success text-on-success">
            <CarFront className="size-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold text-success">Véhicule trouvé</p>
            <p className="text-xs text-success/80">
              Correspondance exacte pour l&apos;immatriculation <strong>{vehicle.registrationNumber}</strong>
            </p>
          </div>
        </div>
      </div>

      <article className="rounded-xl border border-border bg-card p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-primary-container text-on-primary-container">
              <CarFront className="size-7" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-xl font-bold tabular-nums font-mono">{vehicle.registrationNumber}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {VEHICLE_TYPE_LABELS[vehicle.vehicleType as keyof typeof VEHICLE_TYPE_LABELS]} · {vehicle.color}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:ml-4">
            <Button
              asChild
              variant="outline"
              className="h-11 gap-2 rounded-lg bg-card"
            >
              <Link href={`/vehicules/${vehicle.id}`}>
                Voir le dossier complet
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
            {canManage && (
              <Button
                asChild
                className="h-11 gap-2 rounded-lg bg-primary hover:bg-primary-hover"
              >
                <Link href={`/vehicules/${vehicle.id}/modifier`}>
                  Modifier
                </Link>
              </Button>
            )}
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-5 border-t border-border pt-5 sm:grid-cols-3">
          <div className="flex flex-col gap-2">
            <dt className="text-sm text-muted-foreground">Marque / Modèle</dt>
            <dd className="font-medium">{vehicle.make} {vehicle.model}</dd>
          </div>
          <div className="flex flex-col gap-2">
            <dt className="text-sm text-muted-foreground">Propriétaire</dt>
            <dd className="font-medium">{vehicle.ownerName ?? "Non renseigné"}</dd>
            {vehicle.ownerPhone ? (
              <dd className="font-mono text-sm text-muted-foreground">{vehicle.ownerPhone}</dd>
            ) : null}
          </div>
          <div className="flex flex-col gap-2">
            <dt className="text-sm text-muted-foreground">Infractions</dt>
            <dd className="font-medium tabular-nums">{formatNumber(vehicle.violationCount)}</dd>
          </div>
        </dl>
      </article>

      {partialMatches.length > 0 && (
        <section className="rounded-xl border border-border bg-card p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <h3 className="text-base font-semibold">Autres correspondances partielles</h3>
          <ul className="mt-3 divide-y divide-border">
            {partialMatches.slice(0, 5).map((match) => (
              <li key={match.id} className="py-3 flex items-center justify-between">
                <Link
                  href={`/vehicules/${match.id}`}
                  className="flex items-center gap-3 text-sm hover:text-primary"
                >
                  <span className="font-mono font-medium">{match.registrationNumber}</span>
                  <span className="text-muted-foreground">{match.make} {match.model}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

// Partial matches found - no exact match
function PartialMatchesCard({
  plateSearch,
  matches,
  canManage,
}: {
  plateSearch: string;
  matches: VehiclePartialMatchResult[];
  canManage: boolean;
}) {
  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-warning/30 bg-warning-container/30 p-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-warning text-on-warning">
            <Search className="size-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold text-warning">Aucune correspondance exacte</p>
            <p className="text-xs text-warning/80">
              {matches.length} véhicule{ matches.length > 1 ? "s" : "" } trouvé{ matches.length > 1 ? "s" : "" } contenant <strong>{plateSearch.toUpperCase()}</strong>
            </p>
          </div>
        </div>

        <section className="rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <ul className="divide-y divide-border">
            {matches.map((match) => (
              <li key={match.id}>
                <Link
                  href={`/vehicules/${match.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 p-5 hover:bg-background"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-primary-container text-on-primary-container">
                      <CarFront className="size-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-mono font-medium">{match.registrationNumber}</p>
                      <p className="text-sm text-muted-foreground">
                        {match.make} {match.model} · {VEHICLE_TYPE_LABELS[match.vehicleType as keyof typeof VEHICLE_TYPE_LABELS]} · {match.color}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Propriétaire : {match.ownerName ?? "Non renseigné"}
                        {match.ownerPhone ? ` · ${match.ownerPhone}` : ""}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm text-muted-foreground">{formatNumber(match.violationCount)} infraction{match.violationCount > 1 ? "s" : ""}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {canManage && (
          <div className="rounded-xl border-2 border-dashed border-primary/30 bg-primary-container/20 p-5 text-center">
            <p className="text-sm text-muted-foreground">
              L&apos;immatriculation <strong className="font-mono">{plateSearch.toUpperCase()}</strong> n&apos;est pas enregistrée.
            </p>
            <Button
              asChild
              className="mt-3 h-11 gap-2 rounded-lg bg-primary px-5 hover:bg-primary-hover"
            >
              <Link href={`/vehicules/nouveau?plate=${encodeURIComponent(plateSearch)}`}>
                <Plus className="size-4" aria-hidden="true" />
                Enregistrer ce véhicule
              </Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

// No vehicle found at all
function NoVehicleFoundCard({
  plateSearch,
  canManage,
}: {
  plateSearch: string;
  canManage: boolean;
}) {
  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-critical/30 bg-critical-container/30 p-5 text-center">
        <div className="flex size-14 items-center justify-center mx-auto rounded-full bg-critical-container text-on-critical-container">
          <CarFront className="size-7" aria-hidden="true" />
        </div>
        <h3 className="mt-4 text-lg font-semibold">Aucun véhicule trouvé</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          L&apos;immatriculation <strong className="font-mono">{plateSearch.toUpperCase()}</strong> ne correspond à aucun véhicule enregistré.
        </p>
      </div>

      {canManage && (
        <div className="rounded-xl border-2 border-dashed border-primary/30 bg-primary-container/20 p-6 text-center">
          <p className="text-sm text-muted-foreground">
            Voulez-vous enregistrer ce véhicule ?
          </p>
          <Button
            asChild
            className="mt-4 h-11 gap-2 rounded-lg bg-primary px-5 hover:bg-primary-hover"
          >
            <Link href={`/vehicules/nouveau?plate=${encodeURIComponent(plateSearch)}`}>
              <Plus className="size-4" aria-hidden="true" />
              Créer le véhicule {plateSearch.toUpperCase()}
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}

// Legacy list view when no plate search
function VehicleListView({
  result,
  canManage,
  query,
}: {
  result: Awaited<ReturnType<typeof listVehicles>>;
  canManage: boolean;
  query: ReturnType<typeof vehicleListQuerySchema.parse>;
}) {
  const isFiltered =
    Boolean(query.q) ||
    query.type !== "all" ||
    Boolean(query.proprietaire);

  if (result.items.length === 0) {
    return (
      <EmptyState
        icon={isFiltered ? Search : CarFront}
        title={isFiltered ? "Aucun véhicule ne correspond" : "Aucun véhicule enregistré"}
        description={
          isFiltered
            ? "Modifiez votre recherche ou réinitialisez les filtres."
            : "Enregistrez le premier véhicule avec les coordonnées de son propriétaire."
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
    );
  }

  return (
    <>
      <section className="rounded-2xl border border-blue-200 bg-white p-4 shadow-sm dark:border-blue-900 dark:bg-black sm:p-5">
        <form method="get" className="flex flex-col gap-5 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="w-full sm:max-w-xs">
            <label htmlFor="vehicle-search" className="mb-2 block text-sm font-medium text-muted-foreground">
              Recherche avancée
            </label>
            <input
              id="vehicle-search"
              name="q"
              type="search"
              defaultValue={query.q}
              placeholder="Immatriculation, marque, modèle, propriétaire…"
              className="h-11 w-full rounded-lg border border-input bg-card px-3 pr-3 text-sm focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
              aria-label="Rechercher un véhicule"
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="type" className="text-sm font-medium text-muted-foreground">Type</label>
            <select
              id="type"
              name="type"
              defaultValue={query.type}
              className="h-11 rounded-lg border border-input bg-card px-3 text-sm focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              <option value="all">Tous les types</option>
              {VEHICLE_TYPES.map((type) => (
                <option key={type} value={type}>{VEHICLE_TYPE_LABELS[type]}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1 sm:max-w-52">
            <label htmlFor="proprietaire" className="text-sm font-medium text-muted-foreground">Propriétaire</label>
            <input
              id="proprietaire"
              name="proprietaire"
              type="search"
              defaultValue={query.proprietaire}
              placeholder="Nom du propriétaire"
              className="h-11 w-full rounded-lg border border-input bg-card px-3 text-sm focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            />
          </div>
          <div className="flex items-center gap-2">
            <Button type="submit" className="h-9 rounded-lg px-3.5 text-sm">Filtrer</Button>
            {isFiltered ? (
              <Button asChild variant="ghost" className="h-9 rounded-lg px-3 text-sm text-muted-foreground">
                <Link href="/vehicules">Réinitialiser</Link>
              </Button>
            ) : null}
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-border bg-white dark:bg-black">
        <div className="flex items-center justify-between gap-3 border-b border-border bg-white px-4 py-2.5 dark:bg-black">
          <p className="text-sm font-medium text-foreground">
            {formatNumber(result.total)} véhicule{result.total > 1 ? "s" : ""}
          </p>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="h-11 bg-slate-900 px-6 text-xs font-semibold tracking-wide text-white uppercase">Immatriculation</TableHead>
              <TableHead className="h-11 bg-slate-900 px-4 text-xs font-semibold tracking-wide text-white uppercase">Véhicule</TableHead>
              <TableHead className="h-11 bg-slate-900 px-4 text-xs font-semibold tracking-wide text-white uppercase">Type</TableHead>
              <TableHead className="h-11 bg-slate-900 px-4 text-xs font-semibold tracking-wide text-white uppercase">Propriétaire</TableHead>
              <TableHead className="h-11 bg-slate-900 px-4 text-xs font-semibold tracking-wide text-white uppercase">Infractions</TableHead>
              <TableHead className="h-11 bg-slate-900 px-5 text-right text-xs font-semibold tracking-wide text-white uppercase">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.items.map((vehicle) => (
              <TableRow key={vehicle.id} className="border-border/70 odd:bg-white even:bg-blue-50/80 hover:bg-blue-100 dark:odd:bg-black dark:even:bg-slate-950">
                <TableCell className="px-6 py-2.5">
                  <Link href={`/vehicules/${vehicle.id}`} className="font-mono text-sm font-semibold tracking-wide text-slate-900 hover:text-primary hover:underline">
                    {vehicle.registrationNumber}
                  </Link>
                </TableCell>
                <TableCell className="px-4 py-2.5">
                  <span className="text-sm font-medium">{vehicle.make} {vehicle.model}</span>
                  <span className="block text-sm text-muted-foreground">{vehicle.color}</span>
                </TableCell>
                <TableCell className="px-4 py-2.5 text-sm text-foreground">{VEHICLE_TYPE_LABELS[vehicle.vehicleType]}</TableCell>
                <TableCell className="px-4 py-2.5">
                  <span className="text-sm text-foreground">{vehicle.ownerName ?? "Non renseigné"}</span>
                  {vehicle.ownerPhone ? (
                    <span className="block font-mono text-sm text-muted-foreground">{vehicle.ownerPhone}</span>
                  ) : null}
                </TableCell>
                <TableCell className="px-4 py-2.5 text-sm font-semibold tabular-nums">{formatNumber(vehicle.violationCount)}</TableCell>
                <TableCell className="px-6 py-2">
                  <div className="flex items-center justify-end">
                    <Button asChild variant="ghost" className="h-10 rounded-lg px-3 text-sm">
                      <Link href={`/vehicules/${vehicle.id}`}>Détails</Link>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className="border-t border-border px-4 py-3">
          <Pagination
            currentPage={result.page}
            totalPages={result.totalPages}
            createHref={(page) => buildListHref("/vehicules", { q: query.q, type: query.type, proprietaire: query.proprietaire }, page)}
          />
        </div>
      </section>
    </>
  );
}
