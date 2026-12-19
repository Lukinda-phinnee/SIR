import type { Metadata } from "next";
import Link from "next/link";
import { randomUUID } from "node:crypto";
import { ArrowLeft, CarFront, ClipboardList } from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { requirePagePermission } from "@/lib/auth/guard";
import { getCurrentLocalDateTime } from "@/lib/date-time";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { getViolationFormOptions } from "@/features/violations/violation.service";
import { ViolationRegistrationForm } from "@/features/violations/components/violation-registration-form";

export const metadata: Metadata = { title: "Enregistrer une infraction" };
export const dynamic = "force-dynamic";

export default async function NewViolationPage({
  searchParams,
}: {
  searchParams: Promise<{ vehicleId?: string; driverId?: string }>;
}) {
  const query = await searchParams;
  const actor = await requirePagePermission(PERMISSIONS.INFRACTIONS_CREATE);
  const options = await getViolationFormOptions(actor, query.driverId, query.vehicleId);
  const now = getCurrentLocalDateTime();
  const idempotencyKey = randomUUID();
  const canManageVehicles = hasPermission(
    actor.role,
    PERMISSIONS.VEHICLES_CREATE,
  );

  return (
    <PageContainer className="gap-5 lg:gap-6">
      <Button
        asChild
        variant="ghost"
        className="h-8 w-max gap-1.5 rounded-md px-2 text-sm text-muted-foreground"
      >
        <Link href="/infractions">
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Retour aux infractions
        </Link>
      </Button>

      <PageHeader
        className="rounded-2xl border border-blue-700 bg-blue-700 px-4 py-5 text-white shadow-sm sm:px-5 sm:py-6 [&_h1]:text-white"
        eyebrow="NOUVEAU CONSTAT"
        title="Enregistrer une infraction"
      />

      {options.vehicleCount === 0 ? (
        <EmptyState
          icon={CarFront}
          title="Aucun véhicule enregistré"
          description="Un véhicule existant est nécessaire pour enregistrer un procès-verbal."
          action={
            canManageVehicles ? (
              <Button asChild className="h-9 rounded-lg">
                <Link href="/vehicules/nouveau">Enregistrer un véhicule</Link>
              </Button>
            ) : null
          }
        />
      ) : options.categories.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="Aucune catégorie active"
          description="Un administrateur doit activer au moins une catégorie d'infraction avant toute saisie."
        />
      ) : (
        <ViolationRegistrationForm
          idempotencyKey={idempotencyKey}
          initialDate={now.date}
          initialTime={now.time}
          options={options}
          initialDriverId={options.drivers[0]?.id}
          initialVehicleId={options.vehicles[0]?.id}
        />
      )}
    </PageContainer>
  );
}
