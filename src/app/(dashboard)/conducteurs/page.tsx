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
      <PageContainer>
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
    <PageContainer>
      <SuccessBanner success={rawParams.succes} />

      <PageHeader
        title="Conducteurs"
        description="Consultez les dossiers conducteurs, leurs coordonnées, leurs véhicules et leur historique d'infractions."
        actions={
          canManage ? (
            <Button
              asChild
              className="h-9 gap-2 rounded-lg bg-primary px-3.5 text-[13px] hover:bg-primary-hover"
            >
              <Link href="/conducteurs/nouveau">
                <Plus className="size-4" aria-hidden="true" />
                Nouveau conducteur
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
          <div className="w-full sm:max-w-sm">
            <label
              htmlFor="driver-search"
              className="mb-1 block text-[11px] font-medium text-muted-foreground"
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
              className="text-[11px] font-medium text-muted-foreground"
            >
              Compte portail
            </label>
            <select
              id="compte"
              name="compte"
              defaultValue={query.compte}
              className="h-9 rounded-lg border border-input bg-card px-3 text-[13px] text-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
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
        <section className="rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
            <p className="text-[11px] text-muted-foreground">
              {formatNumber(result.total)} conducteur
              {result.total > 1 ? "s" : ""}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Les données sensibles sont réservées aux rôles autorisés.
            </p>
          </div>

          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="h-9 px-5 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Conducteur
                </TableHead>
                <TableHead className="h-9 px-3 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Permis
                </TableHead>
                <TableHead className="h-9 px-3 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Téléphone
                </TableHead>
                <TableHead className="h-9 px-3 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Véhicules
                </TableHead>
                <TableHead className="h-9 px-3 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Infractions
                </TableHead>
                <TableHead className="h-9 px-3 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Impayés
                </TableHead>
                <TableHead className="h-9 px-5 text-right text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.items.map((driver) => (
                <TableRow key={driver.id} className="border-border">
                  <TableCell className="px-5 py-3">
                    <Link
                      href={`/conducteurs/${driver.id}`}
                      className="text-[13px] font-medium text-foreground hover:text-primary hover:underline"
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
                          Sans compte portail
                        </span>
                      )}
                      {driver.account && !driver.account.isActive ? (
                        <span className="rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-medium text-muted-foreground">
                          Compte inactif
                        </span>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="px-3 py-3 font-mono text-[11px]">
                    {driver.driverLicenseNumber}
                  </TableCell>
                  <TableCell className="px-3 py-3 text-[11px] text-muted-foreground">
                    {driver.phone}
                  </TableCell>
                  <TableCell className="px-3 py-3 text-xs tabular-nums">
                    {formatNumber(driver.vehicleCount)}
                  </TableCell>
                  <TableCell className="px-3 py-3 text-xs tabular-nums">
                    {formatNumber(driver.violationCount)}
                  </TableCell>
                  <TableCell className="px-3 py-3">
                    <span className="text-[11px] font-medium tabular-nums">
                      {formatCurrency(driver.pendingAmount)}
                    </span>
                    {driver.pendingCount > 0 ? (
                      <span className="ml-1 text-[10px] text-muted-foreground">
                        · {formatNumber(driver.pendingCount)}
                      </span>
                    ) : null}
                  </TableCell>
                  <TableCell className="px-5 py-3">
                    <div className="flex items-center justify-end">
                      <Button
                        asChild
                        variant="ghost"
                        className="h-8 rounded-md px-2 text-xs"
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

          <div className="border-t border-border px-5 py-3">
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
