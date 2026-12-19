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
    <PageContainer>
      <PageHeader
        title="Journal d'activités"
        description={
          actor.role === "ADMIN"
            ? "Historique des actions administratives et opérationnelles."
            : "Historique de vos propres actions opérationnelles."
        }
      />
      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              {actor.role === "ADMIN" ? <TableHead>Utilisateur</TableHead> : null}
              <TableHead>Action</TableHead>
              <TableHead>Élément</TableHead>
              <TableHead>Détail</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {activities.length ? (
              activities.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="whitespace-nowrap text-xs">
                    {formatDateTime(entry.createdAt)}
                  </TableCell>
                  {actor.role === "ADMIN" ? (
                    <TableCell className="text-xs">{entry.actorName}</TableCell>
                  ) : null}
                  <TableCell className="font-mono text-xs">{entry.action}</TableCell>
                  <TableCell className="text-xs">
                    {entry.entityType}
                    {entry.entityId ? ` · ${entry.entityId}` : ""}
                  </TableCell>
                  <TableCell className="max-w-xl text-xs whitespace-normal">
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
