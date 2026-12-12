import { formatNumber } from "@/lib/format";
import {
  VIOLATION_STATUS_LABELS,
  type ViolationStatus,
} from "@/types/domain";
import type { FineStatusSummary } from "@/features/dashboard/dashboard.service";

const segmentClasses: Record<ViolationStatus, string> = {
  PAID: "bg-success",
  PENDING: "bg-warning",
  CANCELLED: "bg-slate-300",
  DISPUTED: "bg-critical",
};

const rowClasses: Record<ViolationStatus, string> = {
  PAID: "bg-success-container text-on-success-container",
  PENDING: "bg-warning-container text-on-warning-container",
  CANCELLED: "bg-muted text-muted-foreground",
  DISPUTED: "bg-critical-container text-on-critical-container",
};

const dotClasses: Record<ViolationStatus, string> = {
  PAID: "bg-success",
  PENDING: "bg-warning",
  CANCELLED: "bg-muted-foreground",
  DISPUTED: "bg-critical",
};

export function FineStatusCard({
  statuses,
  total,
}: {
  statuses: FineStatusSummary[];
  total: number;
}) {
  return (
    <div className="flex flex-col gap-5">
      <div
        className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted"
        role="img"
        aria-label={`État des amendes sur ${formatNumber(total)} dossiers`}
      >
        {statuses.map((summary) => (
          <div
            key={summary.status}
            className={segmentClasses[summary.status]}
            style={{ width: `${summary.percentage}%` }}
            title={`${VIOLATION_STATUS_LABELS[summary.status]} : ${summary.percentage} %`}
          />
        ))}
      </div>

      <ul className="flex flex-col gap-2">
        {statuses.map((summary) => (
          <li
            key={summary.status}
            className={`flex items-center justify-between gap-3 rounded-md px-3 py-2 ${rowClasses[summary.status]}`}
          >
            <span className="inline-flex items-center gap-2 text-[11px] font-medium">
              <span
                className={`size-1.5 rounded-full ${dotClasses[summary.status]}`}
                aria-hidden="true"
              />
              {VIOLATION_STATUS_LABELS[summary.status]}
            </span>
            <span className="text-[11px] font-medium tabular-nums">
              {formatNumber(summary.count)} ({summary.percentage.toLocaleString("fr-FR")} %)
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
