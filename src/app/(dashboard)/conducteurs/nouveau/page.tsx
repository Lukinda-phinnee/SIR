import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, UserRound } from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { requirePagePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";
import { DriverForm } from "@/features/drivers/components/driver-form";

export const metadata: Metadata = { title: "Nouveau conducteur" };
export const dynamic = "force-dynamic";

export default async function NewDriverPage() {
  await requirePagePermission(PERMISSIONS.DRIVERS_CREATE);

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
        description="Enregistrez un dossier conducteur. Le compte portail pourra être lié ensuite depuis la fiche du conducteur."
      />

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <article className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] sm:p-6 lg:col-span-2">
          <div className="mb-5 flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-md bg-primary-container text-on-primary-container">
              <UserRound className="size-4" aria-hidden="true" />
            </span>
            <h2 className="text-sm font-semibold">Informations du conducteur</h2>
          </div>
          <DriverForm mode="create" />
        </article>

        <aside className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Règles métier</h2>
          </div>
          <ul className="mt-3 flex flex-col gap-2 text-[11px] leading-5 text-muted-foreground">
            <li>Le numéro de permis doit être unique.</li>
            <li>Le prénom et le nom sont obligatoires, même sans compte portail.</li>
            <li>
              La liaison à un compte se fait uniquement avec un compte
              Conducteur actif et non déjà lié.
            </li>
            <li>
              La création est auditée et reste inaccessible aux agents et aux
              conducteurs.
            </li>
          </ul>
        </aside>
      </section>
    </PageContainer>
  );
}
