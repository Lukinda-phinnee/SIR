import type { Metadata } from "next";
import { Tags } from "lucide-react";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";
import { requirePagePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";

export const metadata: Metadata = { title: "Types d'infractions" };

export default async function ViolationCategoriesPage() {
  await requirePagePermission(PERMISSIONS.CATEGORIES_READ);

  return (
    <ModulePlaceholder
      title="Types d'infractions"
      description="Référentiel des catégories et tarifs appliqués aux infractions."
      icon={Tags}
      note="Les montants des infractions déjà enregistrées sont figés dans fineAmountSnapshot. Une modification tarifaire future ne pourra donc jamais altérer l'historique."
      features={[
        "Catalogue des catégories",
        "Tarifs en Decimal PostgreSQL",
        "Activation et désactivation",
        "Historique préservé par instantané de tarif",
      ]}
    />
  );
}
