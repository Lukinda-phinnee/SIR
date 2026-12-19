import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  CarFront,
  ClipboardList,
  Clock3,
  ReceiptText,
  Tags,
  TrendingUp,
  UsersRound,
  Wallet,
} from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { MetricCard } from "@/components/shared/metric-card";
import { ErrorState } from "@/components/shared/error-state";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { requirePagePermission } from "@/lib/auth/guard";
import { logServerError } from "@/lib/db/errors";
import { PERMISSIONS } from "@/lib/permissions";
import {
  formatCurrency,
  formatDateLong,
  formatDateTime,
  formatNumber,
} from "@/lib/format";
import { getDashboardOverview } from "@/features/dashboard/dashboard.service";
import { EvolutionChart } from "@/features/dashboard/components/evolution-chart";
import { CategoryDonut } from "@/features/dashboard/components/category-donut";
import { FineStatusCard } from "@/features/dashboard/components/fine-status-card";
import { RecentViolations } from "@/features/dashboard/components/recent-violations";
import { RecentActivity } from "@/features/dashboard/components/recent-activity";
import {
  PAYMENT_METHOD_LABELS,
  type Actor,
} from "@/types/domain";

export const metadata: Metadata = {
  title: "Tableau de bord",
};

export const dynamic = "force-dynamic";

const cardClass =
  "rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]";

function getTitle(actor: Actor): string {
  return actor.role === "ADMIN"
    ? "Tableau de bord administratif"
    : "Tableau de bord opérationnel";
}

export default async function DashboardPage() {
  const actor = await requirePagePermission(PERMISSIONS.DASHBOARD_VIEW);

  let data;

  try {
    data = await getDashboardOverview(actor);
  } catch (error) {
    logServerError("Chargement du tableau de bord", error);
    return (
      <PageContainer>
        <PageHeader
          title={getTitle(actor)}
          description={actor.role === "ADMIN"
            ? "Suivi des infractions et des encaissements simulés."
            : "Suivi de vos opérations de constat."}
        />
        <ErrorState
          title="Le tableau de bord n'a pas pu être chargé"
          description="La connexion à la base de données a échoué ou les agrégations ont rencontré une erreur. Aucune statistique fictive n'est affichée."
          action={
            <Button asChild variant="outline" className="h-8 rounded-lg">
              <Link href="/dashboard">Réessayer</Link>
            </Button>
          }
        />
      </PageContainer>
    );
  }

  const { metrics } = data;
  const todayLabel = formatDateLong(new Date());
  const formattedToday = `${todayLabel.charAt(0).toUpperCase()}${todayLabel.slice(1)}`;
  const trendTotal = data.trend.reduce(
    (sum, point) => sum + point.recorded,
    0,
  );
  const categoryTotal = data.categories.reduce(
    (sum, category) => sum + category.count,
    0,
  );

  return (
    <PageContainer>
      <PageHeader
        title={getTitle(actor)}
        description={actor.role === "ADMIN"
          ? `Suivi des infractions et des encaissements simulés · ${formattedToday}`
          : `Suivi de vos opérations de constat · ${formattedToday}`}
        actions={
          <Button
            asChild
            className="h-9 gap-2 rounded-lg bg-primary px-3.5 text-[13px] font-medium hover:bg-primary-hover"
          >
            <Link href="/infractions">
              Consulter les infractions
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        }
      />

      <section aria-label="Indicateurs clés">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            label="Total des infractions"
            value={formatNumber(metrics.totalViolations)}
            hint={`${formatNumber(metrics.weeklyViolations)} enregistrée${metrics.weeklyViolations > 1 ? "s" : ""} cette semaine`}
            icon={ClipboardList}
            href="/infractions"
          />
          <MetricCard
            label="Conducteurs enregistrés"
            value={formatNumber(metrics.totalDrivers)}
            hint="Dossiers conducteurs au registre"
            icon={UsersRound}
            href="/conducteurs"
          />
          <MetricCard
            label="Véhicules enregistrés"
            value={formatNumber(metrics.totalVehicles)}
            hint="Immatriculations enregistrées"
            icon={CarFront}
            href="/vehicules"
          />
          {actor.role === "ADMIN" ? (
            <MetricCard
              label="Amendes en attente"
              value={formatNumber(metrics.pendingFinesCount)}
              hint={
                metrics.pendingFinesCount > 0
                  ? `${formatCurrency(metrics.pendingAmount)} à recouvrer`
                  : "Aucun montant en attente"
              }
              icon={Clock3}
              tone="warning"
              href="/amendes"
            />
          ) : (
            <MetricCard
              label="Constats enregistrés aujourd'hui"
              value={formatNumber(metrics.todayViolations)}
              hint="Dossiers saisis par votre compte aujourd'hui"
              icon={Clock3}
              tone="success"
              href="/infractions"
            />
          )}
        </div>
      </section>

      {actor.role === "ADMIN" ? (
      <>
      <section aria-label="Recouvrement simulé">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            label="Encaissements simulés"
            value={formatCurrency(metrics.totalCollected)}
            hint={`${formatNumber(metrics.successfulPayments)} paiement${metrics.successfulPayments > 1 ? "s" : ""} confirmé${metrics.successfulPayments > 1 ? "s" : ""}`}
            icon={Banknote}
            tone="success"
            href="/paiements"
          />
          <MetricCard
            label="Solde à recouvrer"
            value={formatCurrency(metrics.totalOutstanding)}
            hint={`${formatNumber(metrics.partiallyPaidViolations)} infraction${metrics.partiallyPaidViolations > 1 ? "s" : ""} partiellement réglée${metrics.partiallyPaidViolations > 1 ? "s" : ""}`}
            icon={Wallet}
            tone="warning"
            href="/paiements"
          />
          <MetricCard
            label="Taux de recouvrement"
            value={`${metrics.collectionRate.toFixed(1)} %`}
            hint="Part du montant actif déjà encaissé"
            icon={TrendingUp}
            href="/paiements"
          />
          <MetricCard
            label="Paiements réussis"
            value={formatNumber(metrics.successfulPayments)}
            hint="Transactions simulées confirmées"
            icon={ReceiptText}
            href="/paiements"
          />
        </div>
      </section>

      <section
        aria-label="Derniers paiements"
        className="grid grid-cols-1 gap-3"
      >
        <article className={cardClass}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <h2 className="text-sm font-semibold text-foreground">
                Derniers paiements
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Transactions simulées les plus récentes, tous statuts confondus
              </p>
            </div>
            <Button
              asChild
              variant="outline"
              className="h-8 rounded-lg text-[11px]"
            >
              <Link href="/paiements">
                Voir le registre
                <ArrowRight className="ml-1 size-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          {data.recentPayments.length === 0 ? (
            <EmptyState
              icon={ReceiptText}
              title="Aucun paiement enregistré"
              description="Les encaissements simulés apparaîtront ici dès qu'un paiement sera confirmé."
              className="border-0 bg-background"
            />
          ) : (
            <ul className="divide-y divide-border">
              {data.recentPayments.map((payment) => (
                <li
                  key={payment.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/paiements/${payment.id}`}
                      className="font-mono text-[11px] font-medium hover:text-primary hover:underline"
                    >
                      {payment.reference}
                    </Link>
                    <p className="text-[10px] text-muted-foreground">
                      {payment.driverName} · PV {payment.violationReference} ·{" "}
                      {PAYMENT_METHOD_LABELS[payment.method]} ·{" "}
                      {formatDateTime(payment.paymentDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold tabular-nums">
                      {formatCurrency(payment.amount)}
                    </span>
                    <StatusBadge kind="payment" status={payment.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>
      </>
      ) : null}

      <section
        aria-label="Analytique et infractions récentes"
        className="grid grid-cols-1 items-stretch gap-3 lg:grid-cols-12"
      >
        <article className={`${cardClass} lg:col-span-7`}>
          <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div className="flex flex-col gap-0.5">
              <h2 className="text-sm font-semibold text-foreground">
                Évolution des infractions
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Comparatif mensuel des procès-verbaux enregistrés et réglés
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3 text-[10px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="size-2 rounded-sm bg-primary"
                  aria-hidden="true"
                />
                Enregistrées
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="size-2 rounded-sm bg-success"
                  aria-hidden="true"
                />
                Réglées
              </span>
            </div>
          </div>

          {trendTotal > 0 ? (
            <EvolutionChart data={data.trend} />
          ) : (
            <EmptyState
              icon={ClipboardList}
              title="Aucune donnée sur les six derniers mois"
              description="Le graphique s'alimentera automatiquement dès que des infractions seront enregistrées."
              className="border-0 bg-background"
            />
          )}
        </article>

        <article className={`${cardClass} lg:col-span-5`}>
          <RecentViolations violations={data.recentViolations} />
        </article>
      </section>

      <section
        aria-label="Vue opérationnelle"
        className="grid grid-cols-1 items-stretch gap-3 lg:grid-cols-3"
      >
        <article className={cardClass}>
          <div className="mb-5 flex flex-col gap-0.5">
            <h2 className="text-sm font-semibold text-foreground">
              Répartition des infractions
            </h2>
            <p className="text-[11px] text-muted-foreground">
              Distribution par type d&apos;infraction
            </p>
          </div>

          {data.categories.length > 0 ? (
            <CategoryDonut
              categories={data.categories}
              total={categoryTotal}
            />
          ) : (
            <EmptyState
              icon={Tags}
              title="Aucune catégorie enregistrée"
              description="Les types d'infractions et leurs tarifs apparaîtront ici."
              className="border-0 bg-background"
            />
          )}
        </article>

        <article className={cardClass}>
          <div className="mb-5 flex flex-col gap-0.5">
            <h2 className="text-sm font-semibold text-foreground">
              État des amendes
            </h2>
            <p className="text-[11px] text-muted-foreground">
              Suivi du recouvrement sur{" "}
              {formatNumber(data.totalForStatuses)} dossier
              {data.totalForStatuses > 1 ? "s" : ""}
            </p>
          </div>

          {data.totalForStatuses > 0 ? (
            <FineStatusCard
              statuses={data.fineStatuses}
              total={data.totalForStatuses}
            />
          ) : (
            <EmptyState
              icon={Clock3}
              title="Aucune amende enregistrée"
              description="Les statuts de paiement apparaîtront ici dès la première infraction."
              className="border-0 bg-background"
            />
          )}
        </article>

        <article className={cardClass}>
          <RecentActivity activities={data.recentActivity} />
        </article>
      </section>
    </PageContainer>
  );
}
