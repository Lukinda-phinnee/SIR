import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthPanel } from "@/features/auth/components/auth-panel";
import { RegisterForm } from "@/features/auth/components/register-form";
import { getCurrentActor } from "@/lib/auth/guard";

export const metadata: Metadata = {
  title: "Inscription conducteur",
};

export default async function RegisterPage() {
  const actor = await getCurrentActor();

  if (actor) {
    redirect(actor.role === "DRIVER" ? "/espace-conducteur" : "/dashboard");
  }

  return (
    <AuthPanel
      activeTab="register"
      title="Créer un compte conducteur"
      description="Renseignez votre profil et votre permis. Votre espace ne donnera accès qu'à vos propres données."
      className="max-w-2xl"
    >
      <RegisterForm />
    </AuthPanel>
  );
}
