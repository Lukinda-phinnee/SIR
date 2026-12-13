import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { requirePagePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";
import {
  formatDateInput,
  formatTimeInput,
} from "@/lib/format";
import {
  canEditViolation,
  getViolationDetails,
} from "@/features/violations/violation.service";
import { ViolationEditForm } from "@/features/violations/components/violation-edit-form";

export const metadata: Metadata = { title: "Modifier une infraction" };
export const dynamic = "force-dynamic";

export default async function EditViolationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requirePagePermission(PERMISSIONS.INFRACTIONS_UPDATE);
  const { id } = await params;
  const violation = await getViolationDetails(actor, id);

  if (!violation) notFound();
  if (
    !canEditViolation(actor, {
      officerId: violation.officer.id,
      status: violation.status,
    })
  ) {
    redirect("/acces-refuse");
  }
  if (!["PENDING", "DISPUTED"].includes(violation.status)) {
    redirect(`/infractions/${violation.id}`);
  }

  return (
    <PageContainer>
      <Button
        asChild
        variant="ghost"
        className="h-8 w-max gap-1.5 rounded-md px-2 text-[11px] text-muted-foreground"
      >
        <Link href={`/infractions/${violation.id}`}>
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Retour à l&apos;infraction
        </Link>
      </Button>

      <PageHeader
        title={`Modifier ${violation.referenceNumber}`}
        description="Seuls la date/heure, le lieu et les observations sont modifiables. La référence, les relations, le tarif figé et le statut restent inchangés."
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-container px-2.5 py-1 text-[11px] font-medium text-on-warning-container">
            <Pencil className="size-3.5" aria-hidden="true" />
            Modification auditée
          </span>
        }
      />

      <ViolationEditForm
        violation={violation}
        initialDate={formatDateInput(violation.violationDate)}
        initialTime={formatTimeInput(violation.violationDate)}
      />
    </PageContainer>
  );
}
