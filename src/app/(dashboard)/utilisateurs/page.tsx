import type { Metadata } from "next";
import { UserCog } from "lucide-react";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";
import { requirePagePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";

export const metadata: Metadata = { title: "Utilisateurs" };

export default async function UsersPage() {
  await requirePagePermission(PERMISSIONS.USERS_MANAGE);

  return (
    <ModulePlaceholder
      title="Utilisateurs et rôles"
      description="Administration des comptes internes, activation et attribution des rôles."
      icon={UserCog}
      note="Aucune route publique de création d'administrateur n'existe. Les comptes internes se créent exclusivement depuis l'administration. Le rôle n'est jamais accepté depuis une requête cliente."
      features={[
        "Création de comptes agents et administrateurs",
        "Activation et désactivation",
        "Attribution contrôlée des rôles",
        "Révocation des sessions",
      ]}
    />
  );
}
