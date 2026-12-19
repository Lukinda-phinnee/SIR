import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  VIOLATION_STATUSES,
  VIOLATION_STATUS_LABELS,
} from "@/types/domain";

import type { ReportFilterOptions } from "../report.service";
import {
  hasActiveReportFilters,
  type ReportFilters,
} from "../report.validation";

const fieldClass =
  "h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30";
const labelClass = "text-xs font-medium text-muted-foreground";

export function ReportFilters({
  filters,
  options,
}: {
  filters: ReportFilters;
  options: ReportFilterOptions;
}) {
  return (
    <section
      aria-label="Filtres du rapport"
      className="rounded-xl border border-border bg-card p-4 shadow-sm"
    >
      <form method="get" action="/rapports" className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="rapport-du" className={labelClass}>
              Date de début
            </label>
            <input
              id="rapport-du"
              name="du"
              type="date"
              defaultValue={filters.du}
              className={fieldClass}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="rapport-au" className={labelClass}>
              Date de fin
            </label>
            <input
              id="rapport-au"
              name="au"
              type="date"
              defaultValue={filters.au}
              className={fieldClass}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="rapport-categorie" className={labelClass}>
              Catégorie
            </label>
            <select
              id="rapport-categorie"
              name="categorie"
              defaultValue={filters.categorie}
              className={fieldClass}
            >
              <option value="all">Toutes les catégories</option>
              {options.categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                  {category.isActive ? "" : " (inactive)"}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="rapport-statut" className={labelClass}>
              Statut
            </label>
            <select
              id="rapport-statut"
              name="statut"
              defaultValue={filters.statut}
              className={fieldClass}
            >
              <option value="all">Tous les statuts</option>
              {VIOLATION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {VIOLATION_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" className="h-10 rounded-lg px-4 text-sm">
            Filtrer
          </Button>
          {hasActiveReportFilters(filters) ? (
            <Button
              asChild
              variant="outline"
              className="h-10 rounded-lg px-3 text-sm"
            >
              <Link href="/rapports">Réinitialiser</Link>
            </Button>
          ) : null}
          <p className="text-xs text-muted-foreground">
            Les filtres s&apos;appliquent aux indicateurs, aux graphiques et aux
            exports CSV.
          </p>
        </div>
      </form>
    </section>
  );
}
