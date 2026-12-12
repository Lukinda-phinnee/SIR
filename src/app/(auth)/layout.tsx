import Link from "next/link";
import { SigsirLogo } from "@/components/brand/sigsir-logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="h-1 w-full bg-primary" aria-hidden="true" />
      <main className="flex flex-1 flex-col items-center justify-center gap-8 px-4 py-10 sm:px-6">
        <header className="flex flex-col items-center gap-3 text-center">
          <Link
            href="/login"
            className="flex size-12 items-center justify-center rounded-xl border border-border bg-card shadow-sm focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="SIGSIR — Accueil de connexion"
          >
            <SigsirLogo size={32} />
          </Link>
          <div className="flex flex-col gap-1">
            <span className="text-lg font-semibold tracking-tight">SIGSIR</span>
            <p className="max-w-sm text-xs leading-5 text-muted-foreground text-pretty">
              Système Intelligent de Gestion et de Suivi des Infractions
              Routières
            </p>
          </div>
        </header>

        {children}

        <footer className="flex max-w-sm flex-col items-center gap-1 text-center">
          <p className="text-[11px] text-muted-foreground">
            Prototype éducatif — aucune donnée réelle, aucun paiement effectif.
          </p>
          <p className="text-[11px] text-muted-foreground">
            © {new Date().getFullYear()} SIGSIR
          </p>
        </footer>
      </main>
    </div>
  );
}
