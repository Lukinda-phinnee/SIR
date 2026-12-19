import type { Metadata } from "next";
import Link from "next/link";
import {
  Banknote,
  ClipboardList,
  Download,
  ReceiptText,
  Wallet,
} from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { MetricCard } from "@/components/shared/metric-card";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { CategoryChart } from "@/features/reports/components/category-chart";
import { CategoryTable } from "@/features/reports/components/category-table";
import { PaymentsTrendChart } from "@/features/reports/components/payments-trend-chart";
import { RecentPaymentsTable } from "@/features/reports/components/recent-payments-table";
import { RecentViolationsTable } from "@/features/reports/components/recent-violations-table";
import { ReportFilters } from "@/features/reports/components/report-filters";
import {
  getReportFilterOptions,
  getReportOverview,
  type ReportOverview,
} from "@/features/reports/report.service";
import {
  buildReportSearchParams,
  parseReportFilters,
} from "@/features/reports/report.validation";
import { requirePagePermission } from "@/lib/auth/guard";
import { logServerError } from "@/lib/db/errors";
import { BusinessRuleError } from "@/lib/errors";
import { formatCurrency, formatNumber } from "@/lib/format";
import { PERMISSIONS } from "@/lib/permissions";

export const metadata: Metadata = { title: "Rapports et statistiques" };
export const dynamic = "force-dynamic";

const cardClass =
  "rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5";

type ReportsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function MetricsGrid({ overview }: { overview: ReportOverview }) {
  const { metrics } = overview;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <MetricCard
        label="Infractions enregistrées"
        value={formatNumber(metrics.totalViolations)}
        hint="Sur la période et la catégorie filtrées"
        icon={ClipboardList}
      />
      <MetricCard
        label="Amendes émises"
        value={formatCurrency(metrics.totalFines)}
        hint="Hors infractions annulées"
        icon={ReceiptText}
      />
      <MetricCard
        label="Montant simulé encaissé"
        value={formatCurrency(metrics.totalCollected)}
        hint={`${formatNumber(metrics.completedPayments)} paiement${metrics.completedPayments > 1 ? "s" : ""} effectué${metrics.completedPayments > 1 ? "s" : ""}, remboursements exclus`}
        icon={Banknote}
        tone="success"
      />
      <MetricCard
        label="Solde à recouvrer"
        value={formatCurrency(metrics.totalOutstanding)}
        hint="Amendes actives non encore réglées"
        icon={Wallet}
        tone="warning"
      />
    </div>
  );
}

function StatusBreakdown({ overview }: { overview: ReportOverview }) {
  const { metrics } = overview;

  const tiles = [
    { label: "Payées", value: metrics.paidCount },
    { label: "Partiellement payées", value: metrics.partiallyPaidCount },
    { label: "En attente", value: metrics.pendingCount },
    { label: "Contestées", value: metrics.disputedCount },
    { label: "Annulées", value: metrics.cancelledCount },
  ];

  return (
    <section aria-label="Répartition par statut" className={cardClass}>
      <div className="mb-4 flex flex-col gap-0.5">
        <h2 className="text-sm font-semibold text-foreground">
          Répartition par statut
        </h2>
        <p className="text-xs text-muted-foreground">
          Nombre d&apos;infractions pour chaque statut.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {tiles.map((tile) => (
          <div
            key={tile.label}
            className="rounded-lg border border-border bg-background px-3 py-2.5"
          >
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              {tile.label}
            </p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">
              {formatNumber(tile.value)}
            </p>
          </div>
        ))}
      </div>

      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        La répartition est calculée sur la période et la catégorie
        sélectionnées, indépendamment du filtre de statut. « Partiellement
        payées » regroupe les infractions en attente ayant reçu au moins un
        paiement ; les infractions annulées sont exclues des montants
        d&apos;amendes et d&apos;encaissements.
      </p>
    </section>
  );
}

export default async function ReportsPage({ searchParams }: ReportsPageProps) {
  const actor = await requirePagePermission(PERMISSIONS.REPORTS_READ);
  const rawParams = await searchParams;
  const filters = parseReportFilters({
    du: firstValue(rawParams.du),
    au: firstValue(rawParams.au),
    categorie: firstValue(rawParams.categorie),
    statut: firstValue(rawParams.statut),
  });

  const options = await getReportFilterOptions(actor);

  let overview: ReportOverview | null = null;
  let filterError: string | null = null;
  let loadFailed = false;

  try {
    overview = await getReportOverview(actor, filters);
  } catch (error) {
    if (error instanceof BusinessRuleError) {
      filterError = error.safeMessage;
    } else {
      logServerError("Chargement des rapports", error);
      loadFailed = true;
    }
  }

  const exportQuery = new URLSearchParams(
    buildReportSearchParams(filters),
  ).toString();
  const exportHref = exportQuery
    ? `/rapports/export?${exportQuery}`
    : "/rapports/export";

  return (
    <PageContainer className="gap-5 lg:gap-6">
      <PageHeader
        className="items-center rounded-2xl border border-slate-800 bg-slate-950 px-4 py-5 text-white shadow-[0_12px_32px_rgba(15,23,42,0.16)] sm:px-5 sm:py-6 [&_h1]:text-3xl [&_h1]:tracking-tight [&_h1]:text-white [&_p]:text-slate-200"
        title="Rapports et statistiques"
        description="Indicateurs consolidés des infractions et des encaissements simulés. Ces montants ne représentent pas des recettes publiques vérifiées."
        actions={
          overview ? (
            <Button
              asChild
              variant="outline"
              className="h-10 gap-2 rounded-lg px-4 text-sm"
            >
              <a href={exportHref} download>
                <Download className="size-4" aria-hidden="true" />
                Exporter en CSV
              </a>
            </Button>
          ) : undefined
        }
      />

      <ReportFilters filters={filters} options={options} />

      {filterError ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          {filterError}
        </div>
      ) : null}

      {loadFailed ? (
        <ErrorState
          title="Les rapports n'ont pas pu être chargés"
          description="La connexion à la base de données a échoué ou les agrégations ont rencontré une erreur. Aucune statistique fictive n'est affichée."
          action={
            <Button asChild variant="outline" className="h-8 rounded-lg">
              <Link href="/rapports">Réessayer</Link>
            </Button>
          }
        />
      ) : null}

      {overview ? (
        <>
          <section aria-label="Indicateurs financiers">
            <MetricsGrid overview={overview} />
          </section>

          <StatusBreakdown overview={overview} />

          <section
            aria-label="Graphiques du rapport"
            className="grid grid-cols-1 items-start gap-3 lg:grid-cols-12"
          >
            <article className={`${cardClass} lg:col-span-7`}>
              <div className="mb-4 flex flex-col gap-0.5">
                <h2 className="text-base font-semibold text-foreground">
                  Infractions par catégorie
                </h2>
                <p className="text-xs text-muted-foreground">
                  Nombre d&apos;infractions et part de la population filtrée.
                </p>
              </div>

              {overview.categories.length === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  title="Aucune infraction sur la période"
                  description="Le graphique s'alimentera dès qu'une infraction correspondra aux filtres."
                  className="border-0 bg-background"
                />
              ) : (
                <CategoryChart categories={overview.categories} />
              )}
            </article>

            <article className={`${cardClass} lg:col-span-5`}>
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-col gap-0.5">
                  <h2 className="text-base font-semibold text-foreground">
                    Encaissements par mois
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Paiements effectués, remboursements exclus.
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground uppercase">
                    Total période
                  </p>
                  <p className="text-sm font-semibold tabular-nums">
                    {formatCurrency(overview.trend.total)}
                  </p>
                </div>
              </div>

              {overview.trend.points.length === 0 ? (
                <EmptyState
                  icon={Banknote}
                  title="Aucun encaissement"
                  description="Le graphique s'alimentera dès qu'un paiement sera enregistré."
                  className="border-0 bg-background"
                />
              ) : (
                <PaymentsTrendChart points={overview.trend.points} />
              )}
            </article>
          </section>

          <section
            aria-label="Catégories et paiements récents"
            className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2"
          >
            <article className={cardClass}>
              <div className="mb-4 flex flex-col gap-0.5">
                <h2 className="text-base font-semibold text-foreground">
                  Catégories les plus fréquentes
                </h2>
                <p className="text-xs text-muted-foreground">
                  Classement décroissant des catégories sur la période.
                </p>
              </div>

              {overview.categories.length === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  title="Aucune catégorie utilisée"
                  description="Aucune infraction ne correspond aux filtres sélectionnés."
                  className="border-0 bg-background"
                />
              ) : (
                <CategoryTable categories={overview.categories} />
              )}
            </article>

            <article className={cardClass}>
              <div className="mb-4 flex flex-col gap-0.5">
                <h2 className="text-base font-semibold text-foreground">
                  Paiements récents
                </h2>
                <p className="text-xs text-muted-foreground">
                  Derniers encaissements liés aux infractions filtrées.
                </p>
              </div>

              {overview.recentPayments.length === 0 ? (
                <EmptyState
                  icon={ReceiptText}
                  title="Aucun paiement enregistré"
                  description="Les encaissements apparaîtront ici dès qu'un paiement sera effectué."
                  className="border-0 bg-background"
                />
              ) : (
                <RecentPaymentsTable payments={overview.recentPayments} />
              )}
            </article>
          </section>

          <section aria-label="Infractions récentes">
            <article className={cardClass}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-col gap-0.5">
                  <h2 className="text-base font-semibold text-foreground">
                    Infractions récentes
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Les {formatNumber(overview.recentViolations.length)}{" "}
                    infractions les plus récentes correspondant aux filtres.
                  </p>
                </div>
                <Button
                  asChild
                  variant="outline"
                  className="h-9 rounded-lg text-sm"
                >
                  <Link href="/infractions">Voir le registre complet</Link>
                </Button>
              </div>

              {overview.recentViolations.length === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  title="Aucune infraction enregistrée"
                  description="Les procès-verbaux apparaîtront ici dès qu'une infraction correspondra aux filtres."
                  className="border-0 bg-background"
                />
              ) : (
                <RecentViolationsTable
                  violations={overview.recentViolations}
                />
              )}
            </article>
          </section>
        </>
      ) : null}
    </PageContainer>
  );
}
