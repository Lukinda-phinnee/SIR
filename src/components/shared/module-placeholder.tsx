import type { LucideIcon } from "lucide-react";
import { Check, Construction } from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { cn } from "@/lib/utils";

type ModulePlaceholderProps = {
  title: string;
  description: string;
  icon: LucideIcon;
  features: string[];
  note?: string;
};

export function ModulePlaceholder({
  title,
  description,
  icon: Icon,
  features,
  note,
}: ModulePlaceholderProps) {
  return (
    <PageContainer>
      <PageHeader
        className="items-center rounded-2xl border border-slate-800 bg-slate-950 px-4 py-5 text-white shadow-[0_12px_32px_rgba(15,23,42,0.16)] sm:px-5 sm:py-6 [&_h1]:text-3xl [&_h1]:tracking-tight [&_h1]:text-white [&_p]:text-slate-200"
        title={title}
        description={description}
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-container px-2.5 py-1 text-xs font-medium text-on-warning-container">
            <Construction className="size-3.5" aria-hidden="true" />
            Phase 2
          </span>
        }
      />

      <section className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5">
        <div className="flex max-w-2xl flex-col gap-4">
          <div className="flex size-10 items-center justify-center rounded-lg bg-primary-container text-on-primary-container">
            <Icon className="size-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1.5">
            <h2 className="text-base font-semibold text-foreground">
              Fondations prêtes, module métier planifié
            </h2>
            <p className="text-sm leading-6 text-muted-foreground text-pretty">
              {note ??
                "La Phase 1 installe l'authentification, les rôles, le schéma Prisma, la navigation et le tableau de bord. Ce module sera implémenté dans une phase dédiée, avec ses validations Zod, ses contrôles d'accès serveur et ses opérations réelles en base."}
            </p>
          </div>

          <div className="rounded-lg border border-border bg-background p-4">
            <p className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Fonctionnalités prévues
            </p>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {features.map((feature) => (
                <li
                  key={feature}
                  className="flex items-start gap-2 text-sm leading-5 text-foreground"
                >
                  <Check
                    className="mt-0.5 size-3.5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  {feature}
                </li>
              ))}
            </ul>
          </div>

          <p className={cn("text-xs leading-5 text-muted-foreground")}>
            Aucun résultat fictif n&apos;est affiché ici. Les données réelles
            apparaîtront uniquement lorsque les services de ce module auront été
            implémentés et testés.
          </p>
        </div>
      </section>
    </PageContainer>
  );
}
