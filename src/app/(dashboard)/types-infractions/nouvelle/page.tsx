import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, Tags } from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { requirePagePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";
import { CategoryForm } from "@/features/violation-categories/components/category-form";

export const metadata: Metadata = { title: "Nouvelle catégorie" };
export const dynamic = "force-dynamic";

export default async function NewCategoryPage() {
  await requirePagePermission(PERMISSIONS.CATEGORIES_MANAGE);

  return (
    <PageContainer className="gap-5 lg:gap-6">
      <Button
        asChild
        variant="ghost"
        className="h-8 w-max gap-1.5 rounded-md px-2 text-xs text-muted-foreground"
      >
        <Link href="/types-infractions">
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Retour aux catégories
        </Link>
      </Button>

      <PageHeader
        className="items-center rounded-2xl border border-slate-800 bg-slate-950 px-4 py-5 text-white shadow-[0_12px_32px_rgba(15,23,42,0.16)] sm:px-5 sm:py-6 [&_h1]:text-3xl [&_h1]:tracking-tight [&_h1]:text-white [&_p]:text-slate-200"
        title="Nouvelle catégorie d'infraction"
        description="Définissez un libellé, une description et le tarif qui sera appliqué aux nouvelles infractions."
      />

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <article className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] sm:p-6 lg:col-span-2">
          <div className="mb-5 flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-md bg-primary-container text-on-primary-container">
              <Tags className="size-4" aria-hidden="true" />
            </span>
            <h2 className="text-sm font-semibold">Informations de la catégorie</h2>
          </div>
          <CategoryForm mode="create" />
        </article>

        <aside className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Règles métier</h2>
          </div>
          <ul className="mt-3 flex flex-col gap-2 text-xs leading-5 text-muted-foreground">
            <li>Le nom doit être unique, sans tenir compte de la casse.</li>
            <li>Le tarif doit être strictement positif et limité à deux décimales.</li>
            <li>Le montant est figé dans chaque infraction lors de sa création.</li>
            <li>Une catégorie utilisée ne peut pas être supprimée.</li>
            <li>La désactivation conserve tout l&apos;historique.</li>
          </ul>
        </aside>
      </section>
    </PageContainer>
  );
}
