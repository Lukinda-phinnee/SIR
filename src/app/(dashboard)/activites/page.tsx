import type { Metadata } from "next";
import { History } from "lucide-react";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";
import { requirePagePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";

export const metadata: Metadata = { title: "Journal d'activités" };

export default async function ActivityLogPage() {
  await requirePagePermission(PERMISSIONS.ACTIVITIES_READ);

  return (
    <ModulePlaceholder
      title="Journal d'activités"
      description="Traçabilité des actions administratives et opérationnelles."
      icon={History}
      note="Le modèle ActivityLog, les index et l'écriture d'audit de l'authentification sont déjà en place. La page de consultation complète arrive en Phase 2."
      features={[
        "Historique chronologique",
        "Filtres par utilisateur et entité",
        "Recherche d'actions sensibles",
        "Consultation réservée aux administrateurs",
      ]}
    />
  );
}
