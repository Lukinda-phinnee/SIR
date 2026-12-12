import {
  PAYMENT_STATUS_LABELS,
  VIOLATION_STATUS_LABELS,
  type PaymentStatus,
  type ViolationStatus,
} from "@/types/domain";
import { cn } from "@/lib/utils";

type StatusKind = "violation" | "payment";

type StatusBadgeProps =
  | { kind: "violation"; status: ViolationStatus; className?: string }
  | { kind: "payment"; status: PaymentStatus; className?: string };

const violationStyles: Record<ViolationStatus, string> = {
  PENDING: "bg-warning-container text-on-warning-container",
  PAID: "bg-success-container text-on-success-container",
  CANCELLED: "bg-muted text-muted-foreground",
  DISPUTED: "bg-critical-container text-on-critical-container",
};

const paymentStyles: Record<PaymentStatus, string> = {
  PENDING: "bg-warning-container text-on-warning-container",
  COMPLETED: "bg-success-container text-on-success-container",
  FAILED: "bg-critical-container text-on-critical-container",
  REFUNDED: "bg-muted text-muted-foreground",
};

const dotStyles: Record<string, string> = {
  PENDING: "bg-warning",
  PAID: "bg-success",
  COMPLETED: "bg-success",
  CANCELLED: "bg-muted-foreground",
  DISPUTED: "bg-critical",
  FAILED: "bg-critical",
  REFUNDED: "bg-muted-foreground",
};

export function StatusBadge({ kind, status, className }: StatusBadgeProps) {
  const label =
    kind === "violation"
      ? VIOLATION_STATUS_LABELS[status as ViolationStatus]
      : PAYMENT_STATUS_LABELS[status as PaymentStatus];

  const styles =
    kind === "violation"
      ? violationStyles[status as ViolationStatus]
      : paymentStyles[status as PaymentStatus];

  return (
    <span
      className={cn(
        "inline-flex w-max items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
        styles,
        className,
      )}
    >
      <span
        className={cn("size-1.5 rounded-full", dotStyles[status])}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}

export function RoleBadge({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex w-max items-center rounded-full bg-primary-container px-2 py-0.5 text-[11px] font-medium text-on-primary-container",
        className,
      )}
    >
      {label}
    </span>
  );
}

export type { StatusKind };
