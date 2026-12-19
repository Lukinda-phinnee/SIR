import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Layers3,
  Pencil,
  ReceiptText,
  Tags,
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
import { getCategoryDetails } from "@/features/violation-categories/category.service";
import {
  CategoryDeleteButton,
  CategoryStatusButton,
} from "@/features/violation-categories/components/category-actions";

export const metadata: Metadata = { title: "Détail de la catégorie" };
export const dynamic = "force-dynamic";

const cardClass =
  "rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5";

export default async function CategoryDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ succes?: string }>;
}) {
  const actor = await requirePagePermission(PERMISSIONS.CATEGORIES_READ);
  const { id } = await params;
  const { succes } = await searchParams;
  const category = await getCategoryDetails(actor, id);

  if (!category) notFound();

  const canManage = hasPermission(actor.role, PERMISSIONS.CATEGORIES_MANAGE);

  return (
    <PageContainer className="gap-5 lg:gap-6">
      <SuccessBanner success={succes} />

      <div>
        <Button
          asChild
          variant="ghost"
          className="h-8 gap-1.5 rounded-md px-2 text-xs text-muted-foreground"
        >
          <Link href="/types-infractions">
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Retour aux catégories
          </Link>
        </Button>
      </div>

      <PageHeader
        className="items-center rounded-2xl border border-slate-800 bg-slate-950 px-4 py-5 text-white shadow-[0_12px_32px_rgba(15,23,42,0.16)] sm:px-5 sm:py-6 [&_h1]:text-3xl [&_h1]:tracking-tight [&_h1]:text-white [&_p]:text-slate-200"
        title={category.name}
        description="Fiche de la catégorie d'infraction, tarif courant et historique d'utilisation."
        actions={
          canManage ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                asChild
                variant="outline"
                className="h-9 gap-2 rounded-lg bg-card"
              >
                <Link href={`/types-infractions/${category.id}/modifier`}>
                  <Pencil className="size-4" aria-hidden="true" />
                  Modifier
                </Link>
              </Button>
              <CategoryStatusButton
                categoryId={category.id}
                categoryName={category.name}
                isActive={category.isActive}
              />
              {category.violationCount === 0 ? (
                <CategoryDeleteButton
                  categoryId={category.id}
                  categoryName={category.name}
                />
              ) : null}
            </div>
          ) : null
        }
      />

      {!category.isActive ? (
        <div className="rounded-lg border border-warning/20 bg-warning-container/60 px-4 py-3 text-xs leading-5 text-on-warning-container">
          Cette catégorie est inactive. Elle ne peut plus être sélectionnée pour
          de nouvelles infractions, mais reste conservée pour l&apos;historique.
        </div>
      ) : null}

      <section className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <article className={`${cardClass} lg:col-span-2`}>
          <div className="mb-4 flex items-center gap-2">
            <Tags className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Informations</h2>
            <span
              className={
                category.isActive
                  ? "ml-auto inline-flex items-center gap-1.5 rounded-full bg-success-container px-2 py-0.5 text-xs font-medium text-on-success-container"
                  : "ml-auto inline-flex items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground"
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
          </div>

          <dl className="flex flex-col gap-4 text-sm">
            <div className="flex flex-col gap-1 border-b border-border pb-4">
              <dt className="text-muted-foreground">Description</dt>
              <dd className="leading-5 text-foreground">
                {category.description || "Aucune description renseignée."}
              </dd>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <CalendarDays className="size-3.5" aria-hidden="true" />
                  Créée le
                </dt>
                <dd className="font-medium text-foreground">
                  {formatDateTime(category.createdAt)}
                </dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <CalendarDays className="size-3.5" aria-hidden="true" />
                  Dernière modification
                </dt>
                <dd className="font-medium text-foreground">
                  {formatDateTime(category.updatedAt)}
                </dd>
              </div>
            </div>
          </dl>
        </article>

        <div className="flex flex-col gap-3">
          <article className={cardClass}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[12px] font-medium text-muted-foreground">
                Tarif courant
              </h2>
              <span className="flex size-8 items-center justify-center rounded-md bg-primary-container text-on-primary-container">
                <ReceiptText className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-[-0.5px] tabular-nums">
              {formatCurrency(category.fineAmount)}
            </p>
            <p className="mt-1 text-xs leading-4 text-muted-foreground">
              Appliqué aux nouvelles infractions uniquement.
            </p>
          </article>

          <article className={cardClass}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[12px] font-medium text-muted-foreground">
                Infractions associées
              </h2>
              <span className="flex size-8 items-center justify-center rounded-md bg-muted text-muted-foreground">
                <Layers3 className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-[-0.5px] tabular-nums">
              {formatNumber(category.violationCount)}
            </p>
            <p className="mt-1 text-xs leading-4 text-muted-foreground">
              Suppression impossible si l&apos;historique est non vide.
            </p>
          </article>
        </div>
      </section>

      <section className={cardClass}>
        <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-sm font-semibold">Dernières infractions</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Les montants affichés proviennent de l&apos;instantané historique,
              pas du tarif courant.
            </p>
          </div>
        </div>

        {category.recentViolations.length === 0 ? (
          <EmptyState
            icon={Tags}
            title="Aucune infraction associée"
            description="Cette catégorie n'a encore été utilisée sur aucun procès-verbal."
            className="border-0 bg-background"
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="h-11 bg-slate-900 px-2 text-xs font-semibold tracking-wide text-white uppercase">
                  Référence
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-2 text-xs font-semibold tracking-wide text-white uppercase">
                  Conducteur
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-2 text-xs font-semibold tracking-wide text-white uppercase">
                  Véhicule
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-2 text-xs font-semibold tracking-wide text-white uppercase">
                  Date
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-2 text-xs font-semibold tracking-wide text-white uppercase">
                  Montant figé
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-2 text-xs font-semibold tracking-wide text-white uppercase">
                  Statut
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {category.recentViolations.map((violation) => (
                <TableRow key={violation.id} className="border-border">
                  <TableCell className="px-2 py-2.5 font-mono text-xs font-medium">
                    {violation.referenceNumber}
                  </TableCell>
                  <TableCell className="px-2 py-2.5 text-xs">
                    {violation.driverName}
                  </TableCell>
                  <TableCell className="px-2 py-2.5 font-mono text-xs text-muted-foreground">
                    {violation.plate}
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
