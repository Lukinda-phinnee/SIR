import type { Metadata } from "next";
import { ReceiptText } from "lucide-react";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";
import { requirePagePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";

export const metadata: Metadata = { title: "Amendes et paiements" };

export default async function FinesPage() {
  await requirePagePermission(PERMISSIONS.FINES_READ);

  return (
    <ModulePlaceholder
      title="Amendes et paiements"
      description="Suivi du recouvrement et enregistrement de paiements simulés."
      icon={ReceiptText}
      note="La Phase 1 fournit le modèle de données des paiements et le tableau de bord de recouvrement. Le module complet de gestion des amendes et des paiements simulés sera développé en Phase 2. Aucun paiement réel n'est traité."
      features={[
        "Liste des amendes et échéances",
        "Enregistrement de paiements simulés",
        "Références de paiement uniques",
        "Historique et statuts de paiement",
      ]}
    />
  );
}
