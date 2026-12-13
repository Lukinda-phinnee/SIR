import { formatNumber } from "@/lib/format";

import type { ReportCategoryStat } from "../report.service";

/**
 * Graphique en barres horizontales des infractions par catégorie.
 * Rendu HTML/CSS volontairement simple : aucune dépendance de charting.
 */
export function CategoryChart({
  categories,
}: {
  categories: ReportCategoryStat[];
}) {
  const maxCount = Math.max(...categories.map((item) => item.count), 1);

  return (
    <ul className="flex flex-col gap-3">
      {categories.map((category) => (
        <li key={category.id} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="truncate text-[12px] text-foreground">
              {category.name}
            </span>
            <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
              {formatNumber(category.count)} · {category.percentage} %
            </span>
          </div>
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-muted"
            role="img"
            aria-label={`${category.name} : ${formatNumber(category.count)} infraction(s), ${category.percentage} %`}
          >
            <div
              className="h-full rounded-full bg-primary"
              style={{
                width: `${Math.max((category.count / maxCount) * 100, 3)}%`,
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
