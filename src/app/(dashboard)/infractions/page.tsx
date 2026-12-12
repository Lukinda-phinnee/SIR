import type { Metadata } from "next";
import { Search } from "lucide-react";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";
import { requirePagePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";

export const metadata: Metadata = { title: "Infractions" };

export default async function InfractionsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  await requirePagePermission(PERMISSIONS.INFRACTIONS_READ);
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim() : "";

  return (
    <div className="flex flex-col gap-4">
      {query ? (
        <div className="flex items-start gap-2 rounded-lg border border-primary-container bg-primary-container/50 px-3 py-2.5 text-xs text-on-primary-container">
          <Search className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            Recherche « {query} » : la recherche globale est préparée dans
            l&apos;interface, mais son exécution sera activée avec le module
            Infractions en Phase 2.
          </p>
        </div>
      ) : null}
      <ModulePlaceholder
        title="Infractions"
        description="Enregistrement, consultation et suivi des procès-verbaux routiers."
        icon={Search}
        features={[
          "Registre filtrable et paginé",
          "Enregistrement d'un PV avec tarif figé",
          "Statuts : en attente, payée, annulée, contestée",
          "Recherche par référence, plaque ou conducteur",
        ]}
      />
    </div>
  );
}
