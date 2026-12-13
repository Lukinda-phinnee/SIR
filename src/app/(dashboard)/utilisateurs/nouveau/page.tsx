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
    <PageContainer>
      <Link
        href="/utilisateurs"
        className="mb-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Retour aux utilisateurs
      </Link>

      <PageHeader
        eyebrow="Administration"
        title="Créer un utilisateur"
        description="Créez un compte nominatif et attribuez-lui le rôle correspondant à ses missions."
      />

      <UserCreateForm />
    </PageContainer>
  );
}
