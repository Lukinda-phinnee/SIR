import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

type MetricTone = "primary" | "warning" | "success" | "neutral";

const toneClasses: Record<
  MetricTone,
  { icon: string; hint: string }
> = {
  primary: {
    icon: "bg-primary-container text-on-primary-container",
    hint: "text-muted-foreground",
  },
  warning: {
    icon: "bg-warning-container text-on-warning-container",
    hint: "text-on-warning-container",
  },
  success: {
    icon: "bg-success-container text-on-success-container",
    hint: "text-on-success-container",
  },
  neutral: {
    icon: "bg-muted text-muted-foreground",
    hint: "text-muted-foreground",
  },
};

type MetricCardProps = {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  tone?: MetricTone;
  href?: string;
};

export function MetricCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "primary",
  href,
}: MetricCardProps) {
  const tones = toneClasses[tone];

  const content = (
    <>
      <header className="flex items-center justify-between gap-2">
        <h2 className="text-[12px] font-medium text-muted-foreground">
          {label}
        </h2>
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-md",
            tones.icon,
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </header>
      <div className="flex flex-col gap-1">
        <p className="font-display text-[32px] leading-9 font-semibold tracking-[-0.75px] text-foreground tabular-nums">
          {value}
        </p>
        <p className={cn("text-[11px] leading-4 tabular-nums", tones.hint)}>
          {hint}
        </p>
      </div>
      {href ? (
        <span className="sr-only">
          Consulter le détail
          <ArrowRight aria-hidden="true" />
        </span>
      ) : null}
    </>
  );

  const classes =
    "flex h-full flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] transition-colors";

  if (href) {
    return (
      <Link
        href={href}
        className={cn(classes, "hover:border-primary/40")}
      >
        {content}
      </Link>
    );
  }

  return <article className={classes}>{content}</article>;
}
