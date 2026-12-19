import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Search, UsersRound } from "lucide-react";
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
import { formatCurrency, formatNumber } from "@/lib/format";
import { buildListHref } from "@/lib/pagination";
import { driverListQuerySchema } from "@/features/drivers/driver.validation";
import { listDrivers } from "@/features/drivers/driver.service";

export const metadata: Metadata = { title: "Conducteurs" };
export const dynamic = "force-dynamic";

export default async function DriversPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    compte?: string;
    page?: string;
    succes?: string;
  }>;
}) {
  const actor = await requirePagePermission(PERMISSIONS.DRIVERS_READ);
  const rawParams = await searchParams;
  const query = driverListQuerySchema.parse({
    q: rawParams.q,
    compte: rawParams.compte,
    page: rawParams.page,
  });
  const canManage = hasPermission(actor.role, PERMISSIONS.DRIVERS_CREATE);
  const isFiltered = Boolean(query.q) || query.compte !== "all";

  let result;
  try {
    result = await listDrivers(actor, query);
  } catch (error) {
    logServerError("Liste des conducteurs", error);
    return (
      <PageContainer className="gap-5 lg:gap-6">
        <PageHeader
          title="Conducteurs"
          description="Dossiers des conducteurs, permis et coordonnées."
        />
        <ErrorState
          title="Les conducteurs n'ont pas pu être chargés"
          description="La base de données a renvoyé une erreur. Aucune donnée n'est affichée par défaut."
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="gap-5 lg:gap-6">
      <SuccessBanner success={rawParams.succes} />

      <PageHeader
        className="items-center rounded-2xl border border-slate-800 bg-slate-950 px-4 py-5 text-white sm:px-5 sm:py-6 [&_h1]:text-3xl [&_h1]:text-white [&_p]:text-slate-200"
        eyebrow="GESTION DES CONDUCTEURS"
        title="Conducteurs"
        description="Consultez les dossiers conducteurs, leurs coordonnées, leurs véhicules et leur historique d'infractions."
        actions={
          canManage ? (
            <Button
              asChild
              className="h-11 gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-slate-100"
            >
              <Link href="/conducteurs/nouveau">
                <Plus className="size-4" aria-hidden="true" />
                Nouveau conducteur
              </Link>
            </Button>
          ) : null
        }
      />

      <section className="rounded-2xl border border-blue-200 bg-white p-4 dark:border-blue-900 dark:bg-black sm:p-5">
        <form
          method="get"
          className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end"
        >
          <div className="w-full sm:max-w-sm">
            <label
              htmlFor="driver-search"
              className="mb-2 block text-sm font-semibold text-foreground"
            >
              Rechercher
            </label>
            <SearchField
              id="driver-search"
              name="q"
              defaultValue={query.q}
              placeholder="Nom, permis ou téléphone…"
              label="Rechercher un conducteur par nom, permis ou téléphone"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="compte"
              className="text-sm font-semibold text-foreground"
            >
              Compte historique
            </label>
            <select
              id="compte"
              name="compte"
              defaultValue={query.compte}
              className="h-11 rounded-lg border-2 border-blue-300 bg-blue-50 px-3 text-sm text-slate-950 dark:border-blue-700 dark:bg-slate-950 dark:text-white focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              <option value="all">Tous les conducteurs</option>
              <option value="linked">Compte lié</option>
              <option value="unlinked">Sans compte lié</option>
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
                <Link href="/conducteurs">Réinitialiser</Link>
              </Button>
            ) : null}
          </div>
        </form>
      </section>

      {result.items.length === 0 ? (
        <EmptyState
          icon={isFiltered ? Search : UsersRound}
          title={
            isFiltered
              ? "Aucun conducteur ne correspond"
              : "Aucun conducteur enregistré"
          }
          description={
            isFiltered
              ? "Modifiez votre recherche ou réinitialisez les filtres."
              : "Enregistrez le premier dossier conducteur pour commencer."
          }
          action={
            isFiltered ? (
              <Button asChild variant="outline" className="h-9 rounded-lg">
                <Link href="/conducteurs">Réinitialiser les filtres</Link>
              </Button>
            ) : canManage ? (
              <Button asChild className="h-9 rounded-lg">
                <Link href="/conducteurs/nouveau">
                  <Plus className="size-4" aria-hidden="true" />
                  Nouveau conducteur
                </Link>
              </Button>
            ) : null
          }
        />
      ) : (
        <section className="overflow-hidden rounded-xl border border-border bg-white dark:bg-black">
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
            <p className="text-sm text-foreground">
              {formatNumber(result.total)} conducteur
              {result.total > 1 ? "s" : ""}
            </p>
            <p className="text-sm text-foreground">
              Les données sensibles sont réservées aux rôles autorisés.
            </p>
          </div>

          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="h-11 bg-slate-900 px-5 text-xs font-semibold tracking-wide text-white uppercase">
                  Conducteur
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">
                  Permis
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">
                  Téléphone
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">
                  Véhicules
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">
                  Infractions
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">
                  Impayés
                </TableHead>
                <TableHead className="h-9 px-5 text-right text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.items.map((driver) => (
                <TableRow key={driver.id} className="border-border/70 odd:bg-white even:bg-blue-50/80 hover:bg-blue-100 dark:odd:bg-black dark:even:bg-slate-950">
                  <TableCell className="px-5 py-2.5">
                    <Link
                      href={`/conducteurs/${driver.id}`}
                      className="text-sm font-semibold text-foreground hover:text-primary hover:underline"
                    >
                      {driver.firstName} {driver.lastName}
                    </Link>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      {driver.account ? (
                        <span className="text-[10px] text-muted-foreground">
                          {driver.account.email}
                        </span>
                      ) : (
                        <span className="text-[10px] text-muted-foreground">
                          Aucun compte historique lié
                        </span>
                      )}
                      {driver.account && !driver.account.isActive ? (
                        <span className="rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-medium text-muted-foreground">
                          Compte inactif
                        </span>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="px-3 py-2.5 font-mono text-sm">
                    {driver.driverLicenseNumber}
                  </TableCell>
                  <TableCell className="px-3 py-2.5 text-sm text-foreground">
                    {driver.phone}
                  </TableCell>
                  <TableCell className="px-3 py-2.5 text-xs tabular-nums">
                    {formatNumber(driver.vehicleCount)}
                  </TableCell>
                  <TableCell className="px-3 py-2.5 text-xs tabular-nums">
                    {formatNumber(driver.violationCount)}
                  </TableCell>
                  <TableCell className="px-3 py-2.5">
                    <span className="text-[11px] font-medium tabular-nums">
                      {formatCurrency(driver.pendingAmount)}
                    </span>
                    {driver.pendingCount > 0 ? (
                      <span className="ml-1 text-[10px] text-muted-foreground">
                        · {formatNumber(driver.pendingCount)}
                      </span>
                    ) : null}
                  </TableCell>
                  <TableCell className="px-5 py-2.5">
                    <div className="flex items-center justify-end">
                      <Button
                        asChild
                        variant="ghost"
                        className="h-9 rounded-lg px-3 text-sm"
                      >
                        <Link href={`/conducteurs/${driver.id}`}>
                          Détails
                        </Link>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="border-t border-border px-5 py-2.5">
            <Pagination
              currentPage={result.page}
              totalPages={result.totalPages}
              createHref={(page) =>
                buildListHref(
                  "/conducteurs",
                  { q: query.q, compte: query.compte },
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
