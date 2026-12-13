import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Paiements" };

/**
 * Ancienne route de la Phase 1 : le module de paiement vit désormais
 * sous /paiements. On conserve la redirection pour les liens existants.
 */
export default function FinesPage() {
  redirect("/paiements");
}
