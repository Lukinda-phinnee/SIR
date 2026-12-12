import type { Metadata } from "next";
import { Settings } from "lucide-react";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";
import { requirePagePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";

export const metadata: Metadata = { title: "Paramètres" };

export default async function SettingsPage() {
  await requirePagePermission(PERMISSIONS.SETTINGS_MANAGE);

  return (
    <ModulePlaceholder
      title="Paramètres"
      description="Configuration générale du prototype et informations de déploiement."
      icon={Settings}
      note="Cette phase ne permet pas encore de modifier la configuration depuis l'interface. Les paramètres sensibles restent gérés exclusivement par les variables d'environnement serveur."
      features={[
        "Informations de l'organisation",
        "Préférences d'affichage",
        "Contrôle des sessions",
        "Diagnostic de connexion (sans secrets)",
      ]}
    />
  );
}
