import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ShieldAlert } from "lucide-react";
import { SigsirLogo } from "@/components/brand/sigsir-logo";
import { Button } from "@/components/ui/button";
import { getCurrentActor } from "@/lib/auth/guard";
import { ROLE_LABELS } from "@/types/domain";

export const metadata: Metadata = {
  title: "Accès refusé",
};

export default async function AccessDeniedPage() {
  const actor = await getCurrentActor();
  const homeHref = actor?.role === "DRIVER" ? "/espace-conducteur" : "/dashboard";

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <section className="flex w-full max-w-md flex-col items-center gap-5 rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <SigsirLogo size={40} />
        <div className="flex size-11 items-center justify-center rounded-full bg-critical-container text-on-critical-container">
          <ShieldAlert className="size-5" aria-hidden="true" />
        </div>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-xl font-semibold tracking-tight">
            Accès non autorisé
          </h1>
          <p className="text-sm leading-6 text-muted-foreground text-pretty">
            Votre rôle{actor ? ` (${ROLE_LABELS[actor.role]})` : ""} ne permet
            pas d&apos;accéder à cette page. Les règles d&apos;accès sont
            vérifiées côté serveur.
          </p>
        </div>
        {actor ? (
          <Button asChild className="h-9 gap-2 rounded-lg">
            <Link href={homeHref}>
              Retour à mon espace
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        ) : (
          <Button asChild className="h-9 rounded-lg">
            <Link href="/login">Se connecter</Link>
          </Button>
        )}
      </section>
    </main>
  );
}
