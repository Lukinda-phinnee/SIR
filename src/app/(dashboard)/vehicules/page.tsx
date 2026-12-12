import type { Metadata } from "next";
import { CarFront } from "lucide-react";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";
import { requirePagePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";

export const metadata: Metadata = { title: "Véhicules" };

export default async function VehiclesPage() {
  await requirePagePermission(PERMISSIONS.VEHICLES_READ);

  return (
    <ModulePlaceholder
      title="Véhicules"
      description="Immatriculations, caractéristiques techniques et rattachement aux conducteurs."
      icon={CarFront}
      features={[
        "Registre des véhicules",
        "Recherche par immatriculation",
        "Rattachement au dossier conducteur",
        "Historique des infractions du véhicule",
      ]}
    />
  );
}
