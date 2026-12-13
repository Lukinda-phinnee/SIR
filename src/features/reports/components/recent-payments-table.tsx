import Link from "next/link";

import { StatusBadge } from "@/components/shared/status-badge";
import { formatCurrency, formatDateTime } from "@/lib/format";

import type { ReportPaymentRow } from "../report.service";

const headClass =
  "h-9 px-3 text-left text-[10px] font-medium tracking-wide text-muted-foreground uppercase";
const cellClass = "px-3 py-2.5";

export function RecentPaymentsTable({
  payments,
}: {
  payments: ReportPaymentRow[];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-[12px]">
        <thead>
          <tr className="border-b border-border">
            <th className={headClass}>Référence</th>
            <th className={headClass}>Date</th>
            <th className={headClass}>Conducteur</th>
            <th className={headClass}>Infraction</th>
            <th className={headClass}>Moyen</th>
            <th className={`${headClass} text-right`}>Montant</th>
            <th className={headClass}>Statut</th>
          </tr>
        </thead>
        <tbody>
          {payments.map((payment) => (
            <tr
              key={payment.id}
              className="border-b border-border last:border-0"
            >
              <td className={cellClass}>
                <Link
                  href={`/paiements/${payment.id}`}
                  className="font-mono text-[11px] font-medium hover:text-primary hover:underline"
                >
                  {payment.paymentReference}
                </Link>
              </td>
              <td className={`${cellClass} whitespace-nowrap text-muted-foreground`}>
                {formatDateTime(payment.paymentDate)}
              </td>
              <td className={`${cellClass} max-w-[160px] truncate`}>
                {payment.driverName}
              </td>
              <td className={`${cellClass} whitespace-nowrap`}>
                <Link
                  href={`/infractions/${payment.violationId}`}
                  className="font-mono text-[11px] hover:text-primary hover:underline"
                >
                  {payment.violationReferenceNumber}
                </Link>
              </td>
              <td className={`${cellClass} whitespace-nowrap text-muted-foreground`}>
                {payment.methodLabel}
              </td>
              <td className={`${cellClass} text-right tabular-nums`}>
                {formatCurrency(payment.amount)}
              </td>
              <td className={cellClass}>
                <StatusBadge kind="payment" status={payment.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
