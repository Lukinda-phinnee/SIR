import {
  formatCurrency,
  formatNumber,
} from "@/lib/format";

import type { ReportTrendPoint } from "../report.service";

const BAR_MAX_HEIGHT_PX = 148;

/**
 * Graphique en colonnes des encaissements mensuels.
 * Même approche que le graphique d'évolution du tableau de bord : HTML/CSS,
 * sans bibliothèque de charting supplémentaire.
 */
export function PaymentsTrendChart({
  points,
}: {
  points: ReportTrendPoint[];
}) {
  const maxAmount = Math.max(
    ...points.map((point) => Number(point.amount)),
    1,
  );

  return (
    <div>
      <div
        className="flex items-end gap-1.5 sm:gap-2"
        style={{ height: BAR_MAX_HEIGHT_PX }}
      >
        {points.map((point) => {
          const amount = Number(point.amount);
          const height =
            amount <= 0
              ? 2
              : Math.max(6, Math.round((amount / maxAmount) * BAR_MAX_HEIGHT_PX));

          return (
            <div
              key={point.key}
              className="group flex h-full min-w-0 flex-1 flex-col justify-end"
              title={`${point.label} : ${formatCurrency(point.amount)} — ${formatNumber(point.count)} paiement(s)`}
            >
              <div
                className="w-full rounded-t bg-primary/85 transition-colors group-hover:bg-primary"
                style={{ height }}
                role="img"
                aria-label={`${point.label} : ${formatCurrency(point.amount)}`}
              />
            </div>
          );
        })}
      </div>

      <div className="mt-2 flex gap-1.5 sm:gap-2">
        {points.map((point) => (
          <span
            key={point.key}
            className="min-w-0 flex-1 truncate text-center text-[9px] text-muted-foreground"
          >
            {point.label}
          </span>
        ))}
      </div>
    </div>
  );
}
