import type { Metadata } from "next";
import { UsersRound } from "lucide-react";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";
import { requirePagePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";

export const metadata: Metadata = { title: "Conducteurs" };

export default async function DriversPage() {
  await requirePagePermission(PERMISSIONS.DRIVERS_READ);

  return (
    <ModulePlaceholder
      title="Conducteurs"
      description="Dossiers des conducteurs, permis, coordonnées et rattachement des comptes."
      icon={UsersRound}
      features={[
        "Registre des conducteurs",
        "Création et mise à jour des dossiers",
        "Rattachement d'un compte portail",
        "Consultation des véhicules et infractions liés",
      ]}
    />
  );
}
