import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil, ShieldCheck } from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { requirePagePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";
import { getDriverDetails } from "@/features/drivers/driver.service";
import { DriverForm } from "@/features/drivers/components/driver-form";

export const metadata: Metadata = { title: "Modifier un conducteur" };
export const dynamic = "force-dynamic";

export default async function EditDriverPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requirePagePermission(PERMISSIONS.DRIVERS_UPDATE);
  const { id } = await params;
  const driver = await getDriverDetails(actor, id);

  if (!driver) notFound();

  return (
    <PageContainer>
      <Button
        asChild
        variant="ghost"
        className="h-8 w-max gap-1.5 rounded-md px-2 text-[11px] text-muted-foreground"
      >
        <Link href={`/conducteurs/${driver.id}`}>
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Retour au conducteur
        </Link>
      </Button>

      <PageHeader
        title="Modifier le conducteur"
        description={`Mettez à jour le dossier de ${driver.firstName} ${driver.lastName}.`}
      />

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <article className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] sm:p-6 lg:col-span-2">
          <div className="mb-5 flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-md bg-primary-container text-on-primary-container">
              <Pencil className="size-4" aria-hidden="true" />
            </span>
            <h2 className="text-sm font-semibold">Informations du conducteur</h2>
          </div>
          <DriverForm mode="edit" driver={driver} />
        </article>

        <aside className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Historique préservé</h2>
          </div>
          <p className="mt-3 text-[11px] leading-5 text-muted-foreground">
            La modification du dossier ne supprime ni ne recalcule les
            infractions, véhicules ou paiements existants.
          </p>
          {driver.account ? (
            <p className="mt-3 text-[11px] leading-5 text-muted-foreground">
              Les nom et prénom seront également synchronisés sur le compte
              historique conservé (connexion désactivée) {driver.account.email}.
            </p>
          ) : null}
        </aside>
      </section>
    </PageContainer>
  );
}
