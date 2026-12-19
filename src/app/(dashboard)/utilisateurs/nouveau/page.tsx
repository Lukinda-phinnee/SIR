import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { requirePagePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";
import { UserCreateForm } from "./user-create-form";

export const metadata: Metadata = { title: "Créer un utilisateur" };
export const dynamic = "force-dynamic";

export default async function NewUserPage() {
  await requirePagePermission(PERMISSIONS.USERS_MANAGE);

  return (
    <PageContainer className="gap-5 lg:gap-6">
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
        title="Créer un utilisateur"
        description="Créez un compte nominatif et attribuez-lui le rôle correspondant à ses missions."
      />

      <UserCreateForm />
    </PageContainer>
  );
}
