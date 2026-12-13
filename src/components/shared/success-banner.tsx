import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

const SUCCESS_LABELS: Record<string, string> = {
  categorie_creee: "La catégorie a été créée.",
  categorie_modifiee: "La catégorie a été modifiée.",
  categorie_activee: "La catégorie a été activée.",
  categorie_desactivee: "La catégorie a été désactivée.",
  categorie_supprimee: "La catégorie a été supprimée.",
  conducteur_cree: "Le conducteur a été enregistré.",
  conducteur_modifie: "Le conducteur a été modifié.",
  compte_lie: "Le compte portail a été lié au conducteur.",
  vehicule_cree: "Le véhicule a été enregistré.",
  vehicule_modifie: "Le véhicule a été modifié.",
  infraction_creee: "L'infraction a été enregistrée.",
  infraction_deja_enregistree:
    "Cette infraction était déjà enregistrée ; aucun doublon n'a été créé.",
  infraction_modifiee: "L'infraction a été modifiée.",
  infraction_annulee: "L'infraction a été annulée.",
  infraction_contestee: "La contestation a été enregistrée.",
  contestation_cloturee: "La contestation a été clôturée.",
  paiement_enregistre:
    "Le paiement simulé a été enregistré et le solde du procès-verbal a été recalculé.",
  paiement_deja_enregistre:
    "Ce paiement avait déjà été enregistré ; aucun doublon n'a été créé.",
  paiement_rembourse:
    "Le remboursement a été enregistré et le solde du procès-verbal a été recalculé.",
  utilisateur_cree: "Le compte utilisateur a été créé.",
  utilisateur_modifie: "Le compte utilisateur a été modifié.",
  utilisateur_active: "Le compte utilisateur a été réactivé.",
  utilisateur_desactive:
    "Le compte utilisateur a été désactivé et ses sessions ont été révoquées.",
};

export function SuccessBanner({
  success,
  className,
}: {
  success?: string;
  className?: string;
}) {
  if (!success) return null;
  const message = SUCCESS_LABELS[success];
  if (!message) return null;

  return (
    <div
      role="status"
      className={cn(
        "flex items-start gap-2 rounded-lg border border-success/20 bg-success-container px-3 py-2.5 text-sm text-on-success-container",
        className,
      )}
    >
      <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <p className="text-pretty">{message}</p>
    </div>
  );
}
