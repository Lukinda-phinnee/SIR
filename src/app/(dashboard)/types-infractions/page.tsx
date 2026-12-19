import type { Metadata } from "next";
import Link from "next/link";
import {
  Pencil,
  Plus,
  Tags,
} from "lucide-react";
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
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import { buildListHref } from "@/lib/pagination";
import {
  categoryListQuerySchema,
} from "@/features/violation-categories/category.validation";
import { listCategories } from "@/features/violation-categories/category.service";

export const metadata: Metadata = { title: "Types d'infractions" };
export const dynamic = "force-dynamic";

export default async function ViolationCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    statut?: string;
    page?: string;
    succes?: string;
  }>;
}) {
  const actor = await requirePagePermission(PERMISSIONS.CATEGORIES_READ);
  const rawParams = await searchParams;
  const query = categoryListQuerySchema.parse({
    q: rawParams.q,
    statut: rawParams.statut,
    page: rawParams.page,
  });
  const canManage = hasPermission(actor.role, PERMISSIONS.CATEGORIES_MANAGE);
  const isFiltered = Boolean(query.q) || query.statut !== "all";

  let result;
  try {
    result = await listCategories(actor, query);
  } catch (error) {
    logServerError("Liste des catégories d'infractions", error);
    return (
      <PageContainer>
        <PageHeader
          title="Types d'infractions"
          description="Référentiel des catégories et tarifs appliqués aux infractions."
        />
        <ErrorState
          title="Les catégories n'ont pas pu être chargées"
          description="La base de données a renvoyé une erreur. Aucune donnée n'est affichée par défaut."
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="gap-5 lg:gap-6">
      <SuccessBanner success={rawParams.succes} />

      <PageHeader
        className="items-center rounded-2xl border border-slate-800 bg-slate-950 px-4 py-5 text-white shadow-[0_12px_32px_rgba(15,23,42,0.16)] sm:px-5 sm:py-6 [&_h1]:text-3xl [&_h1]:tracking-tight [&_h1]:text-white [&_p]:text-slate-200"
        title="Types d'infractions"
        description="Gérez le catalogue des infractions et les tarifs appliqués lors de la saisie d'un procès-verbal."
        actions={
          canManage ? (
            <Button
              asChild
              className="h-11 gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-slate-100"
            >
              <Link href="/types-infractions/nouvelle">
                <Plus className="size-4" aria-hidden="true" />
                Nouvelle catégorie
              </Link>
            </Button>
          ) : null
        }
      />

      <section className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <form
          method="get"
          className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end"
        >
          <div className="w-full sm:max-w-xs">
            <label
              htmlFor="categorie-search"
              className="mb-1 block text-xs font-medium text-muted-foreground"
            >
              Rechercher
            </label>
            <SearchField
              id="categorie-search"
              name="q"
              defaultValue={query.q}
              placeholder="Rechercher une catégorie…"
              label="Rechercher une catégorie par nom"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="statut"
              className="text-xs font-medium text-muted-foreground"
            >
              Statut
            </label>
            <select
              id="statut"
              name="statut"
              defaultValue={query.statut}
              className="h-10 rounded-lg border border-input bg-card px-3 text-sm text-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              <option value="all">Tous les statuts</option>
              <option value="active">Actives</option>
              <option value="inactive">Inactives</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Button type="submit" className="h-10 rounded-lg px-4 text-sm">
              Filtrer
            </Button>
            {isFiltered ? (
              <Button
                asChild
                variant="ghost"
                className="h-10 rounded-lg px-3 text-sm text-muted-foreground"
              >
                <Link href="/types-infractions">Réinitialiser</Link>
              </Button>
            ) : null}
          </div>
        </form>
      </section>

      {result.items.length === 0 ? (
        <EmptyState
          icon={Tags}
          title={
            isFiltered
              ? "Aucune catégorie ne correspond"
              : "Aucune catégorie enregistrée"
          }
          description={
            isFiltered
              ? "Modifiez votre recherche ou réinitialisez les filtres."
              : "Créez la première catégorie d'infraction et son tarif."
          }
          action={
            isFiltered ? (
              <Button asChild variant="outline" className="h-9 rounded-lg">
                <Link href="/types-infractions">Réinitialiser les filtres</Link>
              </Button>
            ) : canManage ? (
              <Button asChild className="h-9 rounded-lg">
                <Link href="/types-infractions/nouvelle">
                  <Plus className="size-4" aria-hidden="true" />
                  Nouvelle catégorie
                </Link>
              </Button>
            ) : null
          }
        />
      ) : (
        <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
            <p className="text-xs text-muted-foreground">
              {formatNumber(result.total)} catégorie
              {result.total > 1 ? "s" : ""}
            </p>
            <p className="text-xs text-muted-foreground">
              Les tarifs historiques restent figés sur chaque infraction.
            </p>
          </div>

          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="h-11 bg-slate-900 px-5 text-xs font-semibold tracking-wide text-white uppercase">
                  Catégorie
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">
                  Description
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">
                  Tarif
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">
                  Infractions
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">
                  Statut
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">
                  Modifiée le
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-5 text-right text-xs font-semibold tracking-wide text-white uppercase">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.items.map((category) => (
                <TableRow key={category.id} className="border-border/70 odd:bg-white even:bg-blue-50/80 hover:bg-blue-100 dark:odd:bg-black dark:even:bg-slate-950">
                  <TableCell className="px-5 py-2.5">
                    <Link
                      href={`/types-infractions/${category.id}`}
                      className="text-sm font-medium text-foreground hover:text-primary hover:underline"
                    >
                      {category.name}
                    </Link>
                  </TableCell>
                  <TableCell className="max-w-64 px-3 py-2.5">
                    <span className="line-clamp-1 text-sm text-muted-foreground">
                      {category.description || "—"}
                    </span>
                  </TableCell>
                  <TableCell className="px-3 py-2.5 text-sm font-medium tabular-nums">
                    {formatCurrency(category.fineAmount)}
                  </TableCell>
                  <TableCell className="px-3 py-2.5 text-sm tabular-nums text-muted-foreground">
                    {formatNumber(category.violationCount)}
                  </TableCell>
                  <TableCell className="px-3 py-2.5">
                    <span
                      className={
                        category.isActive
                          ? "inline-flex items-center gap-1.5 rounded-full bg-success-container px-2 py-0.5 text-xs font-medium text-on-success-container"
                          : "inline-flex items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground"
                      }
                    >
                      <span
                        className={
                          category.isActive
                            ? "size-1.5 rounded-full bg-success"
                            : "size-1.5 rounded-full bg-muted-foreground"
                        }
                        aria-hidden="true"
                      />
                      {category.isActive ? "Active" : "Inactive"}
                    </span>
                  </TableCell>
                  <TableCell className="px-3 py-2.5 text-sm text-muted-foreground">
                    {formatDate(category.updatedAt)}
                  </TableCell>
                  <TableCell className="px-5 py-2.5">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        asChild
                        variant="ghost"
                        className="h-8 rounded-md px-2 text-xs"
                      >
                        <Link href={`/types-infractions/${category.id}`}>
                          Détails
                        </Link>
                      </Button>
                      {canManage ? (
                        <Button
                          asChild
                          variant="ghost"
                          size="icon-sm"
                          className="text-muted-foreground"
                        >
                          <Link
                            href={`/types-infractions/${category.id}/modifier`}
                            aria-label={`Modifier ${category.name}`}
                          >
                            <Pencil className="size-3.5" aria-hidden="true" />
                          </Link>
                        </Button>
                      ) : null}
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
                  "/types-infractions",
                  { q: query.q, statut: query.statut },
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
