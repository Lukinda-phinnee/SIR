import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Search, ShieldCheck, UserCog } from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { SuccessBanner } from "@/components/shared/success-banner";
import { ErrorState } from "@/components/shared/error-state";
import { EmptyState } from "@/components/shared/empty-state";
import { SearchField } from "@/components/shared/search-field";
import { Pagination } from "@/components/shared/pagination";
import { RoleBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requirePagePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";
import { logServerError } from "@/lib/db/errors";
import { formatDate, formatNumber } from "@/lib/format";
import { buildListHref } from "@/lib/pagination";
import { cn } from "@/lib/utils";
import { STORED_USER_ROLE_LABELS } from "@/types/domain";
import { userListQuerySchema } from "@/features/users/user.validation";
import { listUsers } from "@/features/users/user.service";

export const metadata: Metadata = { title: "Utilisateurs" };
export const dynamic = "force-dynamic";

function AccountStatus({ isActive }: { isActive: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex w-max items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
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
      {isActive ? "Actif" : "Inactif"}
    </span>
  );
}

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; succes?: string }>;
}) {
  const actor = await requirePagePermission(PERMISSIONS.USERS_MANAGE);
  const rawParams = await searchParams;
  const query = userListQuerySchema.parse({
    q: rawParams.q,
    page: rawParams.page,
  });

  let result;
  try {
    result = await listUsers(actor, query);
  } catch (error) {
    logServerError("Liste des utilisateurs", error);
    return (
      <PageContainer>
        <PageHeader
          title="Utilisateurs"
          description="Administration des comptes, des rôles et de l'accès à VIAROUTE."
        />
        <ErrorState
          title="Les utilisateurs n'ont pas pu être chargés"
          description="La base de données a renvoyé une erreur. Aucune donnée n'est affichée par défaut."
        />
      </PageContainer>
    );
  }

  const isFiltered = Boolean(query.q);

  return (
    <PageContainer className="gap-5 lg:gap-6">
      <SuccessBanner success={rawParams.succes} />

      <PageHeader
        className="items-center rounded-2xl border border-slate-800 bg-slate-950 px-4 py-5 text-white shadow-[0_12px_32px_rgba(15,23,42,0.16)] sm:px-5 sm:py-6 [&_h1]:text-3xl [&_h1]:tracking-tight [&_h1]:text-white [&_p]:text-slate-200"
        eyebrow="Administration"
        title="Utilisateurs"
        description="Créez et gérez les comptes internes. Les mots de passe sont hachés par Better Auth et ne sont jamais affichés."
        actions={
          <Button
            asChild
            className="h-11 gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-slate-100"
          >
            <Link href="/utilisateurs/nouveau">
              <Plus className="size-4" aria-hidden="true" />
              Créer un utilisateur
            </Link>
          </Button>
        }
      />

      <section className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <form
          method="get"
          className="flex flex-col gap-2 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label
              htmlFor="user-search"
              className="mb-1 block text-xs font-medium text-muted-foreground"
            >
              Rechercher
            </label>
            <SearchField
              id="user-search"
              name="q"
              defaultValue={query.q}
              placeholder="Nom, prénom ou adresse e-mail…"
              label="Rechercher un utilisateur"
            />
          </div>
          <div className="flex items-center gap-2">
            <Button type="submit" className="h-10 rounded-lg px-4 text-sm">
              Rechercher
            </Button>
            {isFiltered ? (
              <Button
                asChild
                variant="ghost"
                className="h-10 rounded-lg px-3 text-sm text-muted-foreground"
              >
                <Link href="/utilisateurs">Réinitialiser</Link>
              </Button>
            ) : null}
          </div>
        </form>
      </section>

      {result.items.length === 0 ? (
        <EmptyState
          icon={isFiltered ? Search : UserCog}
          title={
            isFiltered
              ? "Aucun utilisateur ne correspond"
              : "Aucun utilisateur enregistré"
          }
          description={
            isFiltered
              ? "Modifiez la recherche pour élargir les résultats."
              : "Créez le premier compte pour donner accès à VIAROUTE."
          }
          action={
            isFiltered ? (
              <Button asChild variant="outline" className="h-9 rounded-lg">
                <Link href="/utilisateurs">Réinitialiser la recherche</Link>
              </Button>
            ) : (
              <Button asChild className="h-9 gap-2 rounded-lg">
                <Link href="/utilisateurs/nouveau">
                  <Plus className="size-4" aria-hidden="true" />
                  Créer un utilisateur
                </Link>
              </Button>
            )
          }
        />
      ) : (
        <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <div className="flex flex-col gap-1 border-b border-border px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              {formatNumber(result.total)} compte
              {result.total > 1 ? "s" : ""}
            </p>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              Accès réservé aux administrateurs
            </p>
          </div>

          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="h-11 bg-slate-900 px-5 text-xs font-semibold tracking-wide text-white uppercase">
                  Nom
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">
                  E-mail
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">
                  Rôle
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">
                  Statut
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">
                  Inscription
                </TableHead>
                <TableHead className="h-11 bg-slate-900 px-5 text-right text-xs font-semibold tracking-wide text-white uppercase">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.items.map((user) => (
                <TableRow key={user.id} className="border-border/70 odd:bg-white even:bg-blue-50/80 hover:bg-blue-100 dark:odd:bg-black dark:even:bg-slate-950">
                  <TableCell className="px-5 py-2.5">
                    <Link
                      href={`/utilisateurs/${user.id}`}
                      className="text-sm font-medium hover:text-primary hover:underline"
                    >
                      {user.name}
                    </Link>
                  </TableCell>
                  <TableCell className="px-3 py-2.5 text-sm text-muted-foreground">
                    {user.email}
                  </TableCell>
                  <TableCell className="px-3 py-2.5">
                    <RoleBadge label={STORED_USER_ROLE_LABELS[user.role]} />
                  </TableCell>
                  <TableCell className="px-3 py-2.5">
                    <AccountStatus isActive={user.isActive} />
                  </TableCell>
                  <TableCell className="px-3 py-2.5 text-sm text-muted-foreground">
                    {formatDate(user.createdAt)}
                  </TableCell>
                  <TableCell className="px-5 py-2.5">
                    <div className="flex justify-end">
                      <Button
                        asChild
                        variant="ghost"
                        className="h-8 rounded-md px-2 text-sm"
                      >
                        <Link href={`/utilisateurs/${user.id}`}>Modifier</Link>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            </Table>

          <div className="border-t border-border px-5 py-3">
            <Pagination
              currentPage={result.page}
              totalPages={result.totalPages}
              createHref={(page) =>
                buildListHref("/utilisateurs", { q: query.q }, page)
              }
            />
          </div>
        </section>
      )}
    </PageContainer>
  );
}
