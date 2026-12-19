import { getDriverOptions } from "@/features/drivers/driver.service";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CarFront, ShieldCheck } from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { requirePagePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";
import { getVehicleDetails } from "@/features/vehicles/vehicle.service";
import { VehicleForm } from "@/features/vehicles/components/vehicle-form";

export const metadata: Metadata = { title: "Modifier un véhicule" };
export const dynamic = "force-dynamic";

export default async function EditVehiclePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requirePagePermission(PERMISSIONS.VEHICLES_UPDATE);
  const { id } = await params;
  const vehicle = await getVehicleDetails(actor, id);

  if (!vehicle) notFound();

  return (
    <PageContainer>
      <Button
        asChild
        variant="ghost"
        className="h-8 w-max gap-1.5 rounded-md px-2 text-[11px] text-muted-foreground"
      >
        <Link href={`/vehicules/${vehicle.id}`}>
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Retour au véhicule
        </Link>
      </Button>

      <PageHeader
        title={`Modifier ${vehicle.registrationNumber}`}
        description="Mettez à jour les caractéristiques et les coordonnées du propriétaire."
      />

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <article className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] sm:p-6 lg:col-span-2">
          <div className="mb-5 flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-md bg-primary-container text-on-primary-container">
              <CarFront className="size-4" aria-hidden="true" />
            </span>
            <h2 className="text-sm font-semibold">Informations du véhicule</h2>
          </div>
          <VehicleForm
            drivers={await getDriverOptions(actor)}
            mode="edit"
            vehicle={vehicle}
          />
        </article>

        <aside className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Historique préservé</h2>
          </div>
          <p className="mt-3 text-[11px] leading-5 text-muted-foreground">
            {vehicle.violationCount > 0
              ? `${vehicle.violationCount} infraction${vehicle.violationCount > 1 ? "s" : ""} reste${vehicle.violationCount > 1 ? "nt" : ""} rattachée${vehicle.violationCount > 1 ? "s" : ""} à ce véhicule. Les conducteurs restent enregistrés sur chaque constat.`
              : "Aucune infraction n'est rattachée à ce véhicule."}
          </p>
        </aside>
      </section>
    </PageContainer>
  );
}
