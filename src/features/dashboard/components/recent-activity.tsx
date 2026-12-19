import Link from "next/link";
import { History } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { formatRelativeTime } from "@/lib/format";
import type { RecentActivityItem } from "@/features/dashboard/dashboard.service";

function getDotClass(action: string): string {
  if (action.includes("LOGIN") || action.includes("LOGOUT")) {
    return "bg-primary";
  }
  if (action.includes("REGISTERED")) return "bg-success";
  if (action.includes("CANCEL")) return "bg-critical";
  if (action.includes("PAYMENT")) return "bg-warning";
  return "bg-primary";
}

export function RecentActivity({
  activities,
}: {
  activities: RecentActivityItem[];
}) {
  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-sm font-semibold text-foreground">
            Activité récente
          </h2>
          <p className="text-[11px] text-muted-foreground">
            Actions des administrateurs et agents
          </p>
        </div>
        <Link
          href="/activites"
          className="text-[11px] font-medium text-primary hover:underline"
        >
          Journal
        </Link>
      </div>

      {activities.length === 0 ? (
        <EmptyState
          icon={History}
          title="Aucune activité"
          description="Le journal d'audit affichera les actions effectuées dans VIAROUTE."
          className="flex-1"
        />
      ) : (
        <ul className="flex flex-1 flex-col divide-y divide-border">
          {activities.map((activity) => (
            <li
              key={activity.id}
              className="flex items-start gap-2.5 py-3 first:pt-0 last:pb-0"
            >
              <span
                className={`mt-1 size-1.5 shrink-0 rounded-full ${getDotClass(activity.action)}`}
                aria-hidden="true"
              />
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className="text-[11px] leading-4 text-foreground text-pretty">
                  {activity.description}
                </p>
                <span className="text-[10px] text-muted-foreground">
                  {activity.actorName ?? "Système"} ·{" "}
                  {formatRelativeTime(activity.createdAt)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
