import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { requirePagePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";
import { PaymentRegistrationForm } from "./payment-registration-form";

export const metadata: Metadata = { title: "Nouveau paiement" };
export const dynamic = "force-dynamic";

export default async function NewPaymentPage({
  searchParams,
}: {
  searchParams: Promise<{ infraction?: string }>;
}) {
  await requirePagePermission(PERMISSIONS.PAYMENTS_CREATE);
  const params = await searchParams;
  const idempotencyKey = crypto.randomUUID();

  return (
    <PageContainer>
      <div className="flex flex-col gap-3">
        <Button
          asChild
          variant="ghost"
          className="-ml-2 h-7 w-fit gap-1.5 px-2 text-[11px] text-muted-foreground"
        >
          <Link href="/paiements">
            <ChevronLeft className="size-3.5" aria-hidden="true" />
            Retour aux paiements
          </Link>
        </Button>
        <PageHeader
          eyebrow="Encaissement"
          title="Enregistrer un paiement"
          description="Associez un paiement simulé à un procès-verbal existant. Le solde, le statut et l'identité de l'agent sont vérifiés côté serveur."
        />
      </div>

      <PaymentRegistrationForm
        defaultViolationReference={params.infraction ?? ""}
        idempotencyKey={idempotencyKey}
      />
    </PageContainer>
  );
}
