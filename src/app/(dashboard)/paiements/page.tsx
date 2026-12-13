import type { Metadata } from "next";
import Link from "next/link";
import { CreditCard, Plus, Search } from "lucide-react";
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
import { formatCurrency, formatDateTime, formatNumber } from "@/lib/format";
import { buildListHref } from "@/lib/pagination";
import {
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUSES,
  PAYMENT_STATUS_LABELS,
} from "@/types/domain";
import { paymentListQuerySchema } from "@/features/payments/payment.validation";
import { listPayments } from "@/features/payments/payment.service";

export const metadata: Metadata = { title: "Paiements" };
export const dynamic = "force-dynamic";

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    methode?: string;
    statut?: string;
    du?: string;
    au?: string;
    page?: string;
    succes?: string;
  }>;
}) {
  const actor = await requirePagePermission(PERMISSIONS.PAYMENTS_READ);
  const rawParams = await searchParams;
  const query = paymentListQuerySchema.parse({
    q: rawParams.q,
    methode: rawParams.methode,
    statut: rawParams.statut,
    du: rawParams.du,
    au: rawParams.au,
    page: rawParams.page,
  });
  const canCreate = hasPermission(actor.role, PERMISSIONS.PAYMENTS_CREATE);
  const isFiltered =
    Boolean(query.q) ||
    query.methode !== "all" ||
    query.statut !== "all" ||
    Boolean(query.du) ||
    Boolean(query.au);

  let result;
  try {
    result = await listPayments(actor, query);
  } catch (error) {
    logServerError("Liste des paiements", error);
    return (
      <PageContainer>
        <PageHeader
          title="Paiements"
          description="Registre des paiements simulés associés aux procès-verbaux."
        />
        <ErrorState
          title="Les paiements n'ont pas pu être chargés"
          description="La base de données a renvoyé une erreur ou les filtres sont incohérents. Aucune donnée n'est affichée par défaut."
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <SuccessBanner success={rawParams.succes} />

      <PageHeader
        title="Paiements"
        description="Recherchez et suivez les paiements simulés. Aucun transfert d'argent réel n'est effectué."
        actions={
          canCreate ? (
            <Button
              asChild
              className="h-9 gap-2 rounded-lg bg-primary px-3.5 text-[13px] hover:bg-primary-hover"
            >
              <Link href="/paiements/nouveau">
                <Plus className="size-4" aria-hidden="true" />
                Enregistrer un paiement
              </Link>
            </Button>
          ) : null
        }
      />

      <section className="rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        <form
          method="get"
          className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7"
        >
          <div className="sm:col-span-2">
            <label
              htmlFor="payment-search"
              className="mb-1 block text-[11px] font-medium text-muted-foreground"
            >
              Rechercher
            </label>
            <SearchField
              id="payment-search"
              name="q"
              defaultValue={query.q}
              placeholder="Paiement, infraction, conducteur, permis…"
              label="Rechercher un paiement"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="methode"
              className="text-[11px] font-medium text-muted-foreground"
            >
              Méthode
            </label>
            <select
              id="methode"
              name="methode"
              defaultValue={query.methode}
              className="h-9 w-full rounded-lg border border-input bg-card px-2 text-[12px] text-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              <option value="all">Toutes</option>
              {PAYMENT_METHODS.map((method) => (
                <option key={method} value={method}>
                  {PAYMENT_METHOD_LABELS[method]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="statut"
              className="text-[11px] font-medium text-muted-foreground"
            >
              Statut
            </label>
            <select
              id="statut"
              name="statut"
              defaultValue={query.statut}
              className="h-9 w-full rounded-lg border border-input bg-card px-2 text-[12px] text-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              <option value="all">Tous</option>
              {PAYMENT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {PAYMENT_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="du"
              className="text-[11px] font-medium text-muted-foreground"
            >
              Du
            </label>
            <input
              id="du"
              name="du"
              type="date"
              defaultValue={query.du}
              className="h-9 rounded-lg border border-input bg-card px-2 text-[12px] text-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="au"
              className="text-[11px] font-medium text-muted-foreground"
            >
              Au
            </label>
            <input
              id="au"
              name="au"
              type="date"
              defaultValue={query.au}
              className="h-9 rounded-lg border border-input bg-card px-2 text-[12px] text-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            />
          </div>

          <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-4 xl:col-span-1 xl:justify-end">
            <Button type="submit" className="h-9 rounded-lg px-3.5 text-[13px]">
              Filtrer
            </Button>
            {isFiltered ? (
              <Button
                asChild
                variant="ghost"
                className="h-9 rounded-lg px-3 text-[13px] text-muted-foreground"
              >
                <Link href="/paiements">Réinitialiser</Link>
              </Button>
            ) : null}
          </div>
        </form>
      </section>

      {result.items.length === 0 ? (
        <EmptyState
          icon={isFiltered ? Search : CreditCard}
          title={
            isFiltered
              ? "Aucun paiement ne correspond"
              : "Aucun paiement enregistré"
          }
          description={
            isFiltered
              ? "Modifiez les filtres ou la recherche pour élargir les résultats."
              : "Enregistrez le premier paiement simulé pour alimenter le registre."
          }
          action={
            isFiltered ? (
              <Button asChild variant="outline" className="h-9 rounded-lg">
                <Link href="/paiements">Réinitialiser les filtres</Link>
              </Button>
            ) : canCreate ? (
              <Button asChild className="h-9 rounded-lg">
                <Link href="/paiements/nouveau">
                  <Plus className="size-4" aria-hidden="true" />
                  Enregistrer un paiement
                </Link>
              </Button>
            ) : null
          }
        />
      ) : (
        <section className="rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex flex-col gap-1 border-b border-border px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] text-muted-foreground">
              {formatNumber(result.total)} paiement
              {result.total > 1 ? "s" : ""}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Les remboursements ne sont pas comptés dans les montants encaissés.
            </p>
          </div>

          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="h-9 px-5 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Référence
                </TableHead>
                <TableHead className="h-9 px-3 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Infraction
                </TableHead>
                <TableHead className="h-9 px-3 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Conducteur
                </TableHead>
                <TableHead className="h-9 px-3 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Montant
                </TableHead>
                <TableHead className="h-9 px-3 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Méthode
                </TableHead>
                <TableHead className="h-9 px-3 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Date
                </TableHead>
                <TableHead className="h-9 px-3 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Statut
                </TableHead>
                <TableHead className="h-9 px-5 text-right text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.items.map((payment) => (
                <TableRow key={payment.id} className="border-border">
                  <TableCell className="px-5 py-3">
                    <Link
                      href={`/paiements/${payment.id}`}
                      className="font-mono text-[11px] font-medium hover:text-primary hover:underline"
                    >
                      {payment.reference}
                    </Link>
                  </TableCell>
                  <TableCell className="px-3 py-3">
                    <span className="block font-mono text-[11px]">
                      {payment.violationReference}
                    </span>
                    <span className="block font-mono text-[10px] text-muted-foreground">
                      {payment.vehicleRegistration}
                    </span>
                  </TableCell>
                  <TableCell className="px-3 py-3">
                    <span className="block text-xs font-medium">
                      {payment.driverName}
                    </span>
                    <span className="block font-mono text-[10px] text-muted-foreground">
                      {payment.driverLicenseNumber}
                    </span>
                  </TableCell>
                  <TableCell className="px-3 py-3 text-xs font-medium tabular-nums">
                    {formatCurrency(payment.amount)}
                  </TableCell>
                  <TableCell className="px-3 py-3 text-[11px]">
                    {PAYMENT_METHOD_LABELS[payment.method]}
                  </TableCell>
                  <TableCell className="px-3 py-3 text-[11px] text-muted-foreground">
                    {formatDateTime(payment.paymentDate)}
                  </TableCell>
                  <TableCell className="px-3 py-3">
                    <StatusBadge kind="payment" status={payment.status} />
                  </TableCell>
                  <TableCell className="px-5 py-3">
                    <div className="flex justify-end">
                      <Button
                        asChild
                        variant="ghost"
                        className="h-8 rounded-md px-2 text-xs"
                      >
                        <Link href={`/paiements/${payment.id}`}>Détails</Link>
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
                  "/paiements",
                  {
                    q: query.q,
                    methode: query.methode,
                    statut: query.statut,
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
