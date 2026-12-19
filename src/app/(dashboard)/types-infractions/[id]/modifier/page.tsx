import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil, ShieldCheck } from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { requirePagePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";
import { getCategoryDetails } from "@/features/violation-categories/category.service";
import { CategoryForm } from "@/features/violation-categories/components/category-form";

export const metadata: Metadata = { title: "Modifier une catégorie" };
export const dynamic = "force-dynamic";

export default async function EditCategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requirePagePermission(PERMISSIONS.CATEGORIES_MANAGE);
  const { id } = await params;
  const category = await getCategoryDetails(actor, id);

  if (!category) notFound();

  return (
    <PageContainer className="gap-5 lg:gap-6">
      <Button
        asChild
        variant="ghost"
        className="h-8 w-max gap-1.5 rounded-md px-2 text-xs text-muted-foreground"
      >
        <Link href={`/types-infractions/${category.id}`}>
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Retour à la catégorie
        </Link>
      </Button>

      <PageHeader
        className="items-center rounded-2xl border border-slate-800 bg-slate-950 px-4 py-5 text-white shadow-[0_12px_32px_rgba(15,23,42,0.16)] sm:px-5 sm:py-6 [&_h1]:text-3xl [&_h1]:tracking-tight [&_h1]:text-white [&_p]:text-slate-200"
        title="Modifier la catégorie"
        description={`Mettez à jour « ${category.name} ». Les infractions existantes conservent leur montant historique.`}
      />

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <article className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] sm:p-6 lg:col-span-2">
          <div className="mb-5 flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-md bg-primary-container text-on-primary-container">
              <Pencil className="size-4" aria-hidden="true" />
            </span>
            <h2 className="text-sm font-semibold">Informations de la catégorie</h2>
          </div>
          <CategoryForm mode="edit" category={category} />
        </article>

        <aside className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Impact de la modification</h2>
          </div>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">
            {category.violationCount > 0
              ? `${category.violationCount} infraction${category.violationCount > 1 ? "s" : ""} utilise${category.violationCount > 1 ? "nt" : ""} déjà cette catégorie. Leur montant figé ne sera pas recalculé.`
              : "Aucune infraction n'utilise encore cette catégorie."}
          </p>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">
            La modification est auditée dans le journal d&apos;activités avec
            l&apos;identité de l&apos;administrateur.
          </p>
        </aside>
      </section>
    </PageContainer>
  );
}
