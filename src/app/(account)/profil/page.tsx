import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  LogOut,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { RoleBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/features/auth/actions/logout";
import { requireActor } from "@/lib/auth/guard";
import {
  getPermissionsForRole,
  PERMISSION_LABELS,
} from "@/lib/permissions";
import {
  getActorFullName,
  getActorInitials,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
} from "@/types/domain";

export const metadata: Metadata = {
  title: "Mon profil",
};

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const actor = await requireActor();
  const permissions = getPermissionsForRole(actor.role);
  const homeHref =
    actor.role === "DRIVER" ? "/espace-conducteur" : "/dashboard";

  return (
    <PageContainer>
      <PageHeader
        title="Mon profil"
        description="Informations de votre compte SIGSIR et autorisations effectives, vérifiées côté serveur."
        actions={
          <Button asChild variant="outline" className="h-9 gap-2 rounded-lg bg-card">
            <Link href={homeHref}>
              Retour à mon espace
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        }
      />

      <section className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <article className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-center gap-3">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-container text-sm font-semibold text-on-primary-container">
              {getActorInitials(actor)}
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <h2 className="truncate text-sm font-semibold">
                {getActorFullName(actor)}
              </h2>
              <RoleBadge label={ROLE_LABELS[actor.role]} />
            </div>
          </div>

          <dl className="mt-5 flex flex-col gap-3 border-t border-border pt-4 text-xs">
            <div className="flex items-start justify-between gap-3">
              <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                <Mail className="size-3.5" aria-hidden="true" />
                E-mail
              </dt>
              <dd className="max-w-[62%] truncate text-right text-foreground">
                {actor.email}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                Compte
              </dt>
              <dd className="inline-flex items-center gap-1 rounded-full bg-success-container px-2 py-0.5 text-[10px] font-medium text-on-success-container">
                <Check className="size-3" aria-hidden="true" />
                Actif
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                <UserRound className="size-3.5" aria-hidden="true" />
                Rôle
              </dt>
              <dd className="text-right text-foreground">
                {ROLE_LABELS[actor.role]}
              </dd>
            </div>
          </dl>

          <p className="mt-4 text-[11px] leading-5 text-muted-foreground text-pretty">
            {ROLE_DESCRIPTIONS[actor.role]}
          </p>
        </article>

        <article className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] lg:col-span-2">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-sm font-semibold">
              Autorisations de votre rôle
            </h2>
          </div>
          <p className="mb-4 text-[11px] leading-5 text-muted-foreground">
            Ces autorisations sont appliquées dans les services et les Server
            Actions. Masquer un lien ne suffit jamais à protéger une donnée.
          </p>

          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {permissions.map((permission) => (
              <li
                key={permission}
                className="flex items-start gap-2 rounded-md bg-background px-2.5 py-2 text-[11px] leading-4 text-foreground"
              >
                <Check
                  className="mt-0.5 size-3.5 shrink-0 text-success"
                  aria-hidden="true"
                />
                {PERMISSION_LABELS[permission]}
              </li>
            ))}
          </ul>

          <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
            <p className="text-[10px] text-muted-foreground">
              Session gérée côté serveur · expiration après 8 h d&apos;inactivité.
            </p>
            <form action={logoutAction}>
              <Button
                type="submit"
                variant="outline"
                className="h-8 gap-2 rounded-lg border-critical/20 bg-card text-[11px] text-critical hover:bg-critical-container"
              >
                <LogOut className="size-3.5" aria-hidden="true" />
                Se déconnecter
              </Button>
            </form>
          </div>
        </article>
      </section>
    </PageContainer>
  );
}
