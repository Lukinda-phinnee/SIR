import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CarFront, ShieldCheck } from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { requirePagePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";
import { getDriverOptions } from "@/features/drivers/driver.service";
import { VehicleForm } from "@/features/vehicles/components/vehicle-form";

export const metadata: Metadata = { title: "Nouveau véhicule" };
export const dynamic = "force-dynamic";

export default async function NewVehiclePage() {
  const actor = await requirePagePermission(PERMISSIONS.VEHICLES_CREATE);
  const driverOptions = await getDriverOptions(actor);

  return (
    <PageContainer>
      <Button
        asChild
        variant="ghost"
        className="h-8 w-max gap-1.5 rounded-md px-2 text-[11px] text-muted-foreground"
      >
        <Link href="/vehicules">
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Retour aux véhicules
        </Link>
      </Button>

      <PageHeader
        title="Nouveau véhicule"
        description="Enregistrez un véhicule et rattachez-le à un conducteur existant."
      />

      {driverOptions.length === 0 ? (
        <EmptyState
          icon={CarFront}
          title="Aucun conducteur disponible"
          description="Un véhicule doit être rattaché à un conducteur. Créez d'abord un dossier conducteur."
          action={
            <Button asChild className="h-9 rounded-lg">
              <Link href="/conducteurs/nouveau">Créer un conducteur</Link>
            </Button>
          }
        />
      ) : (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <article className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] sm:p-6 lg:col-span-2">
            <div className="mb-5 flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-md bg-primary-container text-on-primary-container">
                <CarFront className="size-4" aria-hidden="true" />
              </span>
              <h2 className="text-sm font-semibold">
                Informations du véhicule
              </h2>
            </div>
            <VehicleForm mode="create" driverOptions={driverOptions} />
          </article>

          <aside className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
              <h2 className="text-sm font-semibold">Règles métier</h2>
            </div>
            <ul className="mt-3 flex flex-col gap-2 text-[11px] leading-5 text-muted-foreground">
              <li>L&apos;immatriculation doit être unique.</li>
              <li>Le conducteur doit exister et être sélectionné.</li>
              <li>Le véhicule ne peut pas être supprimé s&apos;il a un historique.</li>
              <li>Seul un administrateur peut créer ou modifier un véhicule.</li>
            </ul>
          </aside>
        </section>
      )}
    </PageContainer>
  );
}
