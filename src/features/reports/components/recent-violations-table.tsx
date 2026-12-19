import Link from "next/link";

import { StatusBadge } from "@/components/shared/status-badge";
import { formatCurrency, formatDate } from "@/lib/format";

import type { ReportViolationRow } from "../report.service";

const headClass =
  "h-11 bg-slate-900 px-3 text-left text-xs font-semibold tracking-wide text-white uppercase";
const cellClass = "px-3 py-2.5 text-sm";

export function RecentViolationsTable({
  violations,
}: {
  violations: ReportViolationRow[];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[860px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className={headClass}>Référence</th>
            <th className={headClass}>Date</th>
            <th className={headClass}>Catégorie</th>
            <th className={headClass}>Conducteur</th>
            <th className={headClass}>Statut</th>
            <th className={`${headClass} text-right`}>Amende</th>
            <th className={`${headClass} text-right`}>Encaissé simulé</th>
            <th className={`${headClass} text-right`}>Solde</th>
          </tr>
        </thead>
        <tbody>
          {violations.map((violation) => (
            <tr
              key={violation.id}
              className="border-b border-border/70 odd:bg-white even:bg-blue-50/80 hover:bg-blue-100 dark:odd:bg-black dark:even:bg-slate-950"
            >
              <td className={cellClass}>
                <Link
                  href={`/infractions/${violation.id}`}
                  className="font-mono text-sm font-medium hover:text-primary hover:underline"
                >
                  {violation.referenceNumber}
                </Link>
              </td>
              <td className={`${cellClass} whitespace-nowrap text-muted-foreground`}>
                {formatDate(violation.violationDate)}
              </td>
              <td className={cellClass}>{violation.categoryName}</td>
              <td className={`${cellClass} max-w-[180px] truncate`}>
                {violation.driverName}
              </td>
              <td className={cellClass}>
                <StatusBadge kind="violation" status={violation.status} />
              </td>
              <td className={`${cellClass} text-right tabular-nums`}>
                {formatCurrency(violation.fineAmount)}
              </td>
              <td className={`${cellClass} text-right tabular-nums`}>
                {formatCurrency(violation.collectedAmount)}
              </td>
              <td className={`${cellClass} text-right tabular-nums`}>
                {formatCurrency(violation.outstandingAmount)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
