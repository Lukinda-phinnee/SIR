import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList, Plus, Search } from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { SuccessBanner } from "@/components/shared/success-banner";
import { ErrorState } from "@/components/shared/error-state";
import { EmptyState } from "@/components/shared/empty-state";
import { SearchField } from "@/components/shared/search-field";
import { Pagination } from "@/components/shared/pagination";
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
import { logServerError } from "@/lib/db/errors";
import {
  formatCurrency,
  formatDateTime,
  formatNumber,
} from "@/lib/format";
import { buildListHref } from "@/lib/pagination";
import {
  PAYMENT_STATUS_LABELS,
  VIOLATION_STATUSES,
  VIOLATION_STATUS_LABELS,
} from "@/types/domain";
import { violationListQuerySchema } from "@/features/violations/violation.validation";
import {
  getViolationListFilterOptions,
  listViolations,
} from "@/features/violations/violation.service";

export const metadata: Metadata = { title: "Infractions" };
export const dynamic = "force-dynamic";

export default async function InfractionsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    categorie?: string;
    statut?: string;
    agent?: string;
    du?: string;
    au?: string;
    page?: string;
    succes?: string;
  }>;
}) {
  const actor = await requirePagePermission(PERMISSIONS.INFRACTIONS_READ);
  const rawParams = await searchParams;
  const query = violationListQuerySchema.parse({
    q: rawParams.q,
    categorie: rawParams.categorie,
    statut: rawParams.statut,
    agent: rawParams.agent,
    du: rawParams.du,
    au: rawParams.au,
    page: rawParams.page,
  });
  const canCreate = hasPermission(actor.role, PERMISSIONS.INFRACTIONS_CREATE);
  const isFiltered =
    Boolean(query.q) ||
    query.categorie !== "all" ||
    query.statut !== "all" ||
    query.agent !== "all" ||
    Boolean(query.du) ||
    Boolean(query.au);

  let result;
  let options;
  try {
    [result, options] = await Promise.all([
      listViolations(actor, query),
      getViolationListFilterOptions(actor),
    ]);
  } catch (error) {
    logServerError("Liste des infractions", error);
    return (
      <PageContainer className="gap-5 lg:gap-6">
        <PageHeader
          title="Infractions"
          description="Registre des procès-verbaux et suivi de leur statut."
        />
        <ErrorState
          title="Les infractions n'ont pas pu être chargées"
          description="La base de données a renvoyé une erreur ou les filtres sont incohérents. Aucune donnée n'est affichée par défaut."
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="gap-5 lg:gap-6">
      <SuccessBanner success={rawParams.succes} />

      <PageHeader
        className="items-center rounded-2xl border border-slate-800 bg-slate-950 px-4 py-5 text-white sm:px-5 sm:py-6 [&_h1]:text-3xl [&_h1]:text-white [&_p]:text-slate-200"
        eyebrow="REGISTRE ROUTIER"
        title="Infractions"
        description="Recherchez, filtrez et suivez les procès-verbaux routiers enregistrés."
        actions={
          canCreate ? (
            <Button
              asChild
              className="h-11 gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-slate-100"
            >
              <Link href="/infractions/nouvelle">
                <Plus className="size-4" aria-hidden="true" />
                Enregistrer une infraction
              </Link>
            </Button>
          ) : null
        }
      />

      <section className="rounded-2xl border border-blue-200 bg-white p-4 dark:border-blue-900 dark:bg-black sm:p-5">
        <form
          method="get"
          className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-9"
        >
          <div className="sm:col-span-2 xl:col-span-2">
            <label
              htmlFor="violation-search"
              className="mb-2 block text-sm font-medium text-muted-foreground"
            >
              Rechercher
            </label>
            <SearchField
              id="violation-search"
              name="q"
              defaultValue={query.q}
              placeholder="Référence, conducteur, plaque, permis…"
              label="Rechercher une infraction"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="categorie"
              className="text-sm font-medium text-muted-foreground"
            >
              Catégorie
            </label>
            <select
              id="categorie"
              name="categorie"
              defaultValue={query.categorie}
              className="h-11 w-full min-w-0 rounded-lg border-2 border-blue-300 bg-blue-50 px-3 text-sm text-slate-950 dark:border-blue-700 dark:bg-slate-950 dark:text-white focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              <option value="all">Toutes</option>
              {options.categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="statut"
              className="text-sm font-medium text-muted-foreground"
            >
              Statut
            </label>
            <select
              id="statut"
              name="statut"
              defaultValue={query.statut}
              className="h-11 w-full rounded-lg border-2 border-blue-300 bg-blue-50 px-3 text-sm text-slate-950 dark:border-blue-700 dark:bg-slate-950 dark:text-white focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              <option value="all">Tous</option>
              {VIOLATION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {VIOLATION_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="agent"
              className="text-sm font-medium text-muted-foreground"
            >
              Agent
            </label>
            <select
              id="agent"
              name="agent"
              defaultValue={query.agent}
              className="h-11 w-full min-w-0 rounded-lg border-2 border-blue-300 bg-blue-50 px-3 text-sm text-slate-950 dark:border-blue-700 dark:bg-slate-950 dark:text-white focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              <option value="all">Tous</option>
              {options.officers.map((officer) => (
                <option key={officer.id} value={officer.id}>
                  {officer.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="du"
              className="text-sm font-medium text-muted-foreground"
            >
              Du
            </label>
            <input
              id="du"
              name="du"
              type="date"
              defaultValue={query.du}
              className="h-11 rounded-lg border border-input bg-card px-3 text-sm text-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="au"
              className="text-sm font-medium text-muted-foreground"
            >
              Au
            </label>
            <input
              id="au"
              name="au"
              type="date"
              defaultValue={query.au}
              className="h-11 rounded-lg border border-input bg-card px-3 text-sm text-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            />
          </div>

          <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-1 xl:col-span-2 xl:justify-start">
            <Button type="submit" className="h-10 rounded-lg px-3.5 text-sm">
              Filtrer
            </Button>
            {isFiltered ? (
              <Button
                asChild
                variant="ghost"
                className="h-10 rounded-lg px-3 text-sm text-muted-foreground"
              >
                <Link href="/infractions">Réinitialiser</Link>
              </Button>
            ) : null}
          </div>
        </form>
      </section>

      {result.items.length === 0 ? (
        <EmptyState
          icon={isFiltered ? Search : ClipboardList}
          title={
            isFiltered
              ? "Aucune infraction ne correspond"
              : "Aucune infraction enregistrée"
          }
          description={
            isFiltered
              ? "Modifiez les filtres ou la recherche pour élargir les résultats."
              : "Enregistrez le premier procès-verbal pour alimenter le registre."
          }
          action={
            isFiltered ? (
              <Button asChild variant="outline" className="h-9 rounded-lg">
                <Link href="/infractions">Réinitialiser les filtres</Link>
              </Button>
            ) : canCreate ? (
              <Button asChild className="h-9 rounded-lg">
                <Link href="/infractions/nouvelle">
                  <Plus className="size-4" aria-hidden="true" />
                  Enregistrer une infraction
                </Link>
              </Button>
            ) : null
          }
        />
      ) : (
        <section className="overflow-hidden rounded-xl border border-border bg-white dark:bg-black">
          <div className="flex flex-col gap-1 border-b border-border px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-foreground">
              {formatNumber(result.total)} infraction
              {result.total > 1 ? "s" : ""}
            </p>
            <p className="text-sm text-foreground">
              Les montants affichés sont les tarifs figés lors de
              l&apos;enregistrement.
            </p>
          </div>

          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="h-11 bg-slate-900 px-5 text-xs font-semibold tracking-wide text-white uppercase">
                  Référence
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">
                  Conducteur
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">
                  Véhicule / catégorie
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">
                  Date / lieu
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">
                  Montant
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">
                  Statut
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">
                  Agent
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-5 text-right text-xs font-semibold tracking-wide text-white uppercase">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.items.map((violation) => (
                <TableRow key={violation.id} className="border-border/70 odd:bg-white even:bg-blue-50/80 hover:bg-blue-100 dark:odd:bg-black dark:even:bg-slate-950">
                  <TableCell className="px-5 py-2.5">
                    <Link
                      href={`/infractions/${violation.id}`}
                      className="font-mono text-sm font-medium hover:text-primary hover:underline"
                    >
                      {violation.referenceNumber}
                    </Link>
                  </TableCell>
                  <TableCell className="px-3 py-2.5">
                    <span className="block text-sm font-medium">
                      {violation.driverName}
                    </span>
                    <span className="block font-mono text-sm text-muted-foreground">
                      {violation.driverLicenseNumber ?? "Permis non renseigné"}
                    </span>
                  </TableCell>
                  <TableCell className="px-3 py-2.5">
                    <span className="block font-mono text-sm">
                      {violation.vehicleRegistration}
                    </span>
                    <span className="block text-sm text-muted-foreground">
                      {violation.categoryName}
                    </span>
                  </TableCell>
                  <TableCell className="px-3 py-2.5">
                    <span className="block text-sm text-foreground">
                      {formatDateTime(violation.violationDate)}
                    </span>
                    <span className="line-clamp-1 block max-w-48 text-sm text-muted-foreground">
                      {violation.location}
                    </span>
                  </TableCell>
                  <TableCell className="px-3 py-2.5 text-sm font-medium tabular-nums">
                    {formatCurrency(violation.fineAmount)}
                  </TableCell>
                  <TableCell className="px-3 py-2.5">
                    <StatusBadge kind="violation" status={violation.status} />
                    {violation.paymentStatus ? (
                      <span className="mt-1 block text-sm text-muted-foreground">
                        Paiement :{" "}
                        {PAYMENT_STATUS_LABELS[violation.paymentStatus]}
                      </span>
                    ) : null}
                  </TableCell>
                  <TableCell className="px-3 py-2.5 text-sm text-foreground">
                    {violation.officerName}
                  </TableCell>
                  <TableCell className="px-5 py-2.5">
                    <div className="flex justify-end">
                      <Button
                        asChild
                        variant="ghost"
                        className="h-10 rounded-lg px-3 text-sm"
                      >
                        <Link href={`/infractions/${violation.id}`}>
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
                  "/infractions",
                  {
                    q: query.q,
                    categorie: query.categorie,
                    statut: query.statut,
                    agent: query.agent,
                    du: query.du,
                    au: query.au,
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
