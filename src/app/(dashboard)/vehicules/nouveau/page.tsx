import { getDriverOptions } from "@/features/drivers/driver.service";

import type { Metadata } from "next";

import Link from "next/link";

import { ArrowLeft, CarFront } from "lucide-react";

import { PageContainer } from "@/components/shared/page-container";

import { PageHeader } from "@/components/shared/page-header";

import { Button } from "@/components/ui/button";

import { requirePagePermission } from "@/lib/auth/guard";

import { PERMISSIONS } from "@/lib/permissions";

import { VehicleForm } from "@/features/vehicles/components/vehicle-form";



export const metadata: Metadata = { title: "Nouveau véhicule" };

export const dynamic = "force-dynamic";



export default async function NewVehiclePage({

  searchParams,

}: {

  searchParams: Promise<{

    continueViolation?: string;

    driverId?: string;

    plate?: string;

  }>;

}) {

  const actor = await requirePagePermission(PERMISSIONS.VEHICLES_CREATE);

  const query = await searchParams;

  const continueViolation = query.continueViolation === "true";

  const prefillPlate = query.plate?.trim().toUpperCase();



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

        description="Enregistrez le véhicule et les coordonnées de son propriétaire. Le conducteur est choisi séparément lors de la constatation d'une infraction."

      />



      <section className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.72fr)]">

          <article className="rounded-xl border border-border bg-card p-4 sm:p-5">

            <div className="mb-5 flex items-center gap-2">

              <span className="flex size-8 items-center justify-center rounded-md bg-primary-container text-on-primary-container">

                <CarFront className="size-4" aria-hidden="true" />

              </span>

                <h2 className="text-base font-semibold">

                Informations du véhicule

              </h2>

            </div>

          <VehicleForm

            drivers={await getDriverOptions(actor)}

            mode="create"

            continueViolation={continueViolation}

            continueDriverId={query.driverId}

            defaultRegistrationNumber={prefillPlate}

          />

          </article>
          <aside className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <h2 className="mb-1 text-base font-semibold">Photos du véhicule</h2>
            <p className="mb-4 text-sm text-muted-foreground">Ajoutez une photo du véhicule et un gros plan de sa plaque pour les retrouver dans son dossier.</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-blue-300 bg-blue-50 p-4 text-center text-sm font-medium text-blue-900 hover:bg-blue-100 dark:border-blue-800 dark:bg-slate-950 dark:text-blue-100">
                Photo du véhicule
                <span className="mt-1 text-xs font-normal">JPG, PNG ou WebP · max 2 Mo</span>
                <input form="vehicle-form" type="file" name="vehiclePhoto" accept="image/jpeg,image/png,image/webp" className="sr-only" />
              </label>
              <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-amber-300 bg-amber-50 p-4 text-center text-sm font-medium text-amber-950 hover:bg-amber-100 dark:border-amber-800 dark:bg-slate-950 dark:text-amber-100">
                Photo de la plaque
                <span className="mt-1 text-xs font-normal">Image nette et lisible · max 2 Mo</span>
                <input form="vehicle-form" type="file" name="platePhoto" accept="image/jpeg,image/png,image/webp" className="sr-only" />
              </label>
            </div>
          </aside>





        </section>

    </PageContainer>

  );

}

