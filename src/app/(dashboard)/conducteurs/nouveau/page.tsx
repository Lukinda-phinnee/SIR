import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, UserRound, IdCard, Camera, ContactRound } from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { requirePagePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";
import { DriverForm } from "@/features/drivers/components/driver-form";

export const metadata: Metadata = { title: "Nouveau conducteur" };
export const dynamic = "force-dynamic";

export default async function NewDriverPage({
  searchParams,
}: {
  searchParams: Promise<{ continueViolation?: string }>;
}) {
  await requirePagePermission(PERMISSIONS.DRIVERS_CREATE);
  const query = await searchParams;

  return (
    <PageContainer>
      <Button
        asChild
        variant="ghost"
        className="h-8 w-max gap-1.5 rounded-md px-2 text-[11px] text-muted-foreground"
      >
        <Link href="/conducteurs">
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Retour aux conducteurs
        </Link>
      </Button>

      <PageHeader
        title="Nouveau conducteur"
        description="Enregistrez un dossier conducteur opérationnel. Les conducteurs n'utilisent pas de compte applicatif."
      />

      <section className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
        <article className="rounded-xl border border-border bg-card p-4 sm:p-5 lg:col-span-2">
          <div className="mb-5 flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-md bg-primary-container text-on-primary-container">
              <UserRound className="size-4" aria-hidden="true" />
            </span>
            <h2 className="text-sm font-semibold">Informations du conducteur</h2>
          </div>
          <DriverForm
            mode="create"
            continueViolation={query.continueViolation === "true"}
          />
        </article>

        <aside className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <IdCard className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Pièce d’identité</h2>
          </div>
          <input form="driver-form" id="nationalIdNumber" name="nationalIdNumber" placeholder="Numéro de la carte d’identité" maxLength={80} className="h-11 w-full rounded-lg border-2 border-blue-300 bg-blue-50 px-3 text-sm text-slate-950 placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/30 dark:border-blue-700 dark:bg-slate-950 dark:text-white" />
          <label htmlFor="id-card-photo" className="flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-blue-300 bg-blue-50 p-4 text-center text-sm font-medium text-blue-900 hover:bg-blue-100 dark:border-blue-800 dark:bg-slate-950 dark:text-blue-100">
            <IdCard className="size-6" aria-hidden="true" />
            Photo de la carte d’identité
            <span className="text-xs font-normal">Recto ou document · JPG, PNG ou WebP · 2 Mo max.</span>
            <input form="driver-form" id="id-card-photo" name="idCardPhoto" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" />
          </label>
          <label htmlFor="driver-photo" className="flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-amber-300 bg-amber-50 p-4 text-center text-sm font-medium text-amber-950 hover:bg-amber-100 dark:border-amber-800 dark:bg-slate-950 dark:text-amber-100">
            <ContactRound className="size-6" aria-hidden="true" />
            <Camera className="size-6" aria-hidden="true" />
            Photo portrait du conducteur
            <span className="text-xs font-normal">JPG, PNG ou WebP · 2 Mo maximum</span>
            <input form="driver-form" id="driver-photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" />
          </label>
        </aside>
      </section>
    </PageContainer>
  );
}
