import type { Metadata } from "next";
import { BarChart3 } from "lucide-react";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";
import { requirePagePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";

export const metadata: Metadata = { title: "Rapports et statistiques" };

export default async function ReportsPage() {
  await requirePagePermission(PERMISSIONS.REPORTS_READ);

  return (
    <ModulePlaceholder
      title="Rapports et statistiques"
      description="Analyses agrégées des infractions, du recouvrement et de l'activité."
      icon={BarChart3}
      features={[
        "Rapports par période",
        "Répartition par catégorie et statut",
        "Export des synthèses",
        "Indicateurs de recouvrement",
      ]}
    />
  );
}
