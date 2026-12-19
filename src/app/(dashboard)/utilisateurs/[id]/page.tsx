import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Car,
  FileText,
  History,
  Mail,
  ShieldCheck,
  Undo2,
  UserRound,
  Wallet,
} from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { SuccessBanner } from "@/components/shared/success-banner";
import { ErrorState } from "@/components/shared/error-state";
import { RoleBadge } from "@/components/shared/status-badge";
import { requirePagePermission } from "@/lib/auth/guard";
import { logServerError } from "@/lib/db/errors";
import { formatDate, formatNumber } from "@/lib/format";
import { PERMISSIONS } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { STORED_USER_ROLE_LABELS } from "@/types/domain";
import {
  type UserDetails,
  getUserDetails,
} from "@/features/users/user.service";
import { UserEditForm } from "./user-edit-form";
import { UserStatusControl } from "./user-status-control";

export const metadata: Metadata = { title: "Détail utilisateur" };
export const dynamic = "force-dynamic";

const AUDIT_LABELS: Record<string, string> = {
  USER_CREATED: "Compte créé",
  USER_UPDATED: "Identité mise à jour",
  USER_ACTIVATED: "Compte réactivé",
  USER_DEACTIVATED: "Compte désactivé",
  USER_ROLE_CHANGED: "Rôle modifié",
};

function AccountStatus({ isActive }: { isActive: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex w-max items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium",
        isActive
          ? "bg-success-container text-on-success-container"
          : "bg-muted text-muted-foreground",
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          isActive ? "bg-success" : "bg-muted-foreground",
        )}
        aria-hidden="true"
      />
      {isActive ? "Compte actif" : "Compte inactif"}
    </span>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  tone = "primary",
}: {
  label: string;
  value: string;
  icon: typeof Wallet;
  tone?: "primary" | "neutral" | "warning";
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs text-muted-foreground">{label}</p>
        <span
          className={cn(
            "grid size-7 place-items-center rounded-lg",
            tone === "primary" && "bg-primary/10 text-primary",
            tone === "neutral" && "bg-muted text-muted-foreground",
            tone === "warning" && "bg-warning-container text-warning",
          )}
        >
          <Icon className="size-3.5" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-1.5 text-lg font-semibold tracking-tight tabular-nums">
        {value}
      </p>
    </div>
  );
}

export default async function UserDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ succes?: string }>;
}) {
  const actor = await requirePagePermission(PERMISSIONS.USERS_MANAGE);
  const { id } = await params;
  const { succes } = await searchParams;

  let user: UserDetails | null;
  try {
    user = await getUserDetails(actor, id);
  } catch (error) {
    logServerError("Détail de l'utilisateur", error);
    return (
      <PageContainer>
        <PageHeader title="Fiche utilisateur" />
        <ErrorState
          title="L'utilisateur n'a pas pu être chargé"
          description="La base de données a renvoyé une erreur. Aucune donnée n'est affichée par défaut."
        />
      </PageContainer>
    );
  }

  if (!user) notFound();

  const isSelf = actor.id === user.id;
  const businessRecords =
    user.counts.violationsRegistered +
    user.counts.paymentsRecorded +
    user.counts.refundsAuthorized;

  return (
    <PageContainer className="gap-5 lg:gap-6">
      <SuccessBanner success={succes} />

      <Link
        href="/utilisateurs"
        className="mb-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Retour aux utilisateurs
      </Link>

      <PageHeader
        className="items-center rounded-2xl border border-slate-800 bg-slate-950 px-4 py-5 text-white shadow-[0_12px_32px_rgba(15,23,42,0.16)] sm:px-5 sm:py-6 [&_h1]:text-3xl [&_h1]:tracking-tight [&_h1]:text-white [&_p]:text-slate-200"
        eyebrow="Administration"
        title={user.name}
        description={user.email}
        actions={
          isSelf ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              Votre propre compte est protégé
            </span>
          ) : (
            <UserStatusControl
              userId={user.id}
              userName={user.name}
              isActive={user.isActive}
            />
          )
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <RoleBadge label={STORED_USER_ROLE_LABELS[user.role]} />
        <AccountStatus isActive={user.isActive} />
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <CalendarDays className="size-3.5" aria-hidden="true" />
          Inscrit le {formatDate(user.createdAt)}
        </span>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Procès-verbaux enregistrés"
          value={formatNumber(user.counts.violationsRegistered)}
          icon={FileText}
        />
        <StatCard
          label="Paiements enregistrés"
          value={formatNumber(user.counts.paymentsRecorded)}
          icon={Wallet}
          tone="neutral"
        />
        <StatCard
          label="Remboursements autorisés"
          value={formatNumber(user.counts.refundsAuthorized)}
          icon={Undo2}
          tone="warning"
        />
        <StatCard
          label="Enregistrements métier liés"
          value={formatNumber(businessRecords)}
          icon={History}
          tone={businessRecords > 0 ? "warning" : "neutral"}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {user.role === "DRIVER" ? (
            <section className="rounded-xl border border-warning/30 bg-warning-container p-5 text-sm text-on-warning-container">
              <h2 className="font-semibold">Compte conducteur historique</h2>
              <p className="mt-2 text-xs leading-5">
                Le compte et ses sessions sont conservés, mais la connexion
                applicative est désactivée. Il n&apos;est pas possible de le
                convertir en compte interne depuis cet écran.
              </p>
            </section>
          ) : (
          <UserEditForm
            userId={user.id}
            firstName={user.firstName}
            lastName={user.lastName}
            email={user.email}
            role={user.role}
            isSelf={isSelf}
          />
          )}
        </div>

        <aside className="flex flex-col gap-4">
          <section className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <div className="flex items-center gap-2">
              <UserRound className="size-4 text-primary" aria-hidden="true" />
              <h2 className="text-sm font-semibold">Compte</h2>
            </div>
            <dl className="mt-3 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-xs text-muted-foreground">
                  Identifiant de connexion
                </dt>
                <dd className="flex items-center gap-1.5 text-xs font-medium">
                  <Mail className="size-3.5" aria-hidden="true" />
                  {user.email}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-xs text-muted-foreground">
                  E-mail vérifié
                </dt>
                <dd className="text-xs font-medium">
                  {user.emailVerified ? "Oui" : "Non"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-xs text-muted-foreground">
                  Dernière mise à jour
                </dt>
                <dd className="text-xs font-medium">
                  {formatDate(user.updatedAt)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-xs text-muted-foreground">Rôle</dt>
                <dd className="text-xs font-medium">
                  {STORED_USER_ROLE_LABELS[user.role]}
                </dd>
              </div>
            </dl>

            {user.driver ? (
              <div className="mt-4 rounded-lg border border-border bg-muted/20 p-3">
                <div className="flex items-center gap-2">
                  <Car className="size-4 text-primary" aria-hidden="true" />
                  <p className="text-xs font-medium">Profil conducteur</p>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Permis {user.driver.driverLicenseNumber}
                </p>
                <Link
                  href={`/conducteurs/${user.driver.id}`}
                  className="mt-2 inline-block text-xs font-medium text-primary hover:underline"
                >
                  Consulter le dossier conducteur
                </Link>
              </div>
            ) : null}
          </section>

          <section className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="size-4 text-primary" aria-hidden="true" />
                <h2 className="text-sm font-semibold">Historique du compte</h2>
              </div>
              <span className="text-xs text-muted-foreground">
                {user.history.length} événement
                {user.history.length > 1 ? "s" : ""}
              </span>
            </div>

            {user.history.length === 0 ? (
              <p className="mt-3 text-xs text-muted-foreground">
                Aucun événement enregistré pour ce compte.
              </p>
            ) : (
              <ol className="mt-3 flex max-h-80 flex-col gap-3 overflow-y-auto pr-1">
                {user.history.map((entry) => (
                  <li key={entry.id} className="border-l-2 border-border pl-3">
                    <p className="text-xs font-medium">
                      {AUDIT_LABELS[entry.action] ?? entry.action}
                    </p>
                    <p className="mt-0.5 text-xs leading-4 text-muted-foreground">
                      {entry.description}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatDate(entry.createdAt)}
                      {entry.actorName ? ` · ${entry.actorName}` : ""}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </aside>
      </div>
    </PageContainer>
  );
}
