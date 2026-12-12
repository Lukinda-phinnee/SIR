import Link from "next/link";
import { ReceiptText } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatCurrency, formatDate } from "@/lib/format";
import type { RecentViolationItem } from "@/features/dashboard/dashboard.service";

export function RecentViolations({
  violations,
}: {
  violations: RecentViolationItem[];
}) {
  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-sm font-semibold text-foreground">
            Infractions récentes
          </h2>
          <p className="text-[11px] text-muted-foreground">
            Derniers procès-verbaux saisis
          </p>
        </div>
        <Link
          href="/infractions"
          className="text-[11px] font-medium text-primary hover:underline"
        >
          Voir tout
        </Link>
      </div>

      {violations.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="Aucune infraction enregistrée"
          description="Les procès-verbaux saisis apparaîtront ici avec leur statut de paiement."
          className="flex-1"
        />
      ) : (
        <ul className="flex flex-1 flex-col divide-y divide-border">
          {violations.map((violation) => (
            <li
              key={violation.id}
              className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="font-mono text-[11px] font-medium text-foreground tabular-nums">
                    {violation.referenceNumber}
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {violation.plate}
                  </span>
                </div>
                <p className="truncate text-[11px] text-muted-foreground">
                  {violation.categoryName} · {formatDate(violation.violationDate)}
                </p>
                <p className="truncate text-[10px] text-muted-foreground">
                  {violation.driverName} ·{" "}
                  {formatCurrency(violation.fineAmount)}
                </p>
              </div>
              <StatusBadge
                kind="violation"
                status={violation.status}
                className="shrink-0"
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
