import type { Metadata } from "next";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listActivities } from "@/features/activity/activity.service";
import { requirePagePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Journal d'activités" };
export const dynamic = "force-dynamic";

export default async function ActivityLogPage() {
  const actor = await requirePagePermission(PERMISSIONS.ACTIVITIES_READ);
  const activities = await listActivities(actor);

  return (
    <PageContainer className="gap-5 lg:gap-6">
      <PageHeader
        className="items-center rounded-2xl border border-slate-800 bg-slate-950 px-4 py-5 text-white shadow-[0_12px_32px_rgba(15,23,42,0.16)] sm:px-5 sm:py-6 [&_h1]:text-3xl [&_h1]:tracking-tight [&_h1]:text-white [&_p]:text-slate-200"
        title="Journal d'activités"
        description={
          actor.role === "ADMIN"
            ? "Historique des actions administratives et opérationnelles."
            : "Historique de vos propres actions opérationnelles."
        }
      />
      <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="h-11 bg-slate-900 px-5 text-xs font-semibold tracking-wide text-white uppercase">Date</TableHead>
              {actor.role === "ADMIN" ? <TableHead className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">Utilisateur</TableHead> : null}
              <TableHead className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">Action</TableHead>
              <TableHead className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">Élément</TableHead>
              <TableHead className="h-11 bg-slate-900 px-5 text-xs font-semibold tracking-wide text-white uppercase">Détail</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {activities.length ? (
              activities.map((entry) => (
                <TableRow key={entry.id} className="border-border/70 odd:bg-white even:bg-blue-50/80 hover:bg-blue-100 dark:odd:bg-black dark:even:bg-slate-950">
                  <TableCell className="whitespace-nowrap px-5 py-2.5 text-sm">
                    {formatDateTime(entry.createdAt)}
                  </TableCell>
                  {actor.role === "ADMIN" ? (
                    <TableCell className="px-3 py-2.5 text-sm">{entry.actorName}</TableCell>
                  ) : null}
                  <TableCell className="px-3 py-2.5 font-mono text-sm">{entry.action}</TableCell>
                  <TableCell className="px-3 py-2.5 text-sm">
                    {entry.entityType}
                    {entry.entityId ? ` · ${entry.entityId}` : ""}
                  </TableCell>
                  <TableCell className="max-w-xl px-5 py-2.5 text-sm whitespace-normal">
                    {entry.description}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={actor.role === "ADMIN" ? 5 : 4}
                  className="py-10 text-center text-sm text-muted-foreground"
                >
                  Aucune activité enregistrée.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </section>
    </PageContainer>
  );
}
