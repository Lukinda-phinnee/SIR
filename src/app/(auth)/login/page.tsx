import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthPanel } from "@/features/auth/components/auth-panel";
import { LoginForm } from "@/features/auth/components/login-form";
import { getCurrentActor } from "@/lib/auth/guard";

export const metadata: Metadata = {
  title: "Connexion",
};

export default async function LoginPage() {
  const actor = await getCurrentActor();

  if (actor) {
    redirect(actor.role === "DRIVER" ? "/espace-conducteur" : "/dashboard");
  }

  return (
    <AuthPanel
      activeTab="login"
      title="Connexion à SIGSIR"
      description="Accédez à votre espace sécurisé de gestion des infractions routières."
    >
      <LoginForm />
    </AuthPanel>
  );
}
