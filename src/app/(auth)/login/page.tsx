import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/features/auth/components/login-form";
import { LoginIllustration } from "@/features/auth/components/login-illustration";
import { ViarouteLogo } from "@/components/brand/viaroute-logo";
import { getCurrentActor } from "@/lib/auth/guard";

export const metadata: Metadata = {
  title: "Connexion",
};

export default async function LoginPage() {
  const actor = await getCurrentActor();

  if (actor) {
    redirect(actor.role === "FINANCE" ? "/paiements" : "/dashboard");
  }

  return (
    <div className="flex w-full min-h-screen bg-background">
      {/* Left side - Illustration */}
      <div className="hidden lg:flex lg:w-1/2">
        <LoginIllustration />
      </div>

      {/* Right side - Login Form */}
      <div className="flex w-full flex-1 flex-col items-center justify-center px-4 py-10 sm:px-6 lg:w-1/2 lg:py-16">
        <div className="w-full lg:max-w-md">
          {/* Logo at top */}
          <div className="flex justify-center mb-6">
            <ViarouteLogo size={48} />
          </div>

          {/* Header - centered */}
          <header className="mb-8 text-center">
            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Connexion à VIAROUTE
            </h1>
            <p className="mt-3 text-sm text-muted-foreground text-pretty">
              Accédez à votre espace sécurisé de gestion des infractions routières.
            </p>
          </header>

          {/* Login Form */}
          <LoginForm />
        </div>
      </div>
    </div>
  );
}