import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { Button } from "@/components/ui/button";
import { requirePagePermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { getViolationDetails } from "@/features/violations/violation.service";
import { PrintNoticeButton } from "./print-notice-button";
import styles from "./notice.module.css";

export const metadata: Metadata = { title: "Avis de constat prototype" };
export const dynamic = "force-dynamic";

export default async function ViolationNoticePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requirePagePermission(PERMISSIONS.INFRACTIONS_READ);
  const { id } = await params;
  const violation = await getViolationDetails(actor, id);
  if (!violation) notFound();

  return (
    <PageContainer>
      <div className="noPrint flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" className="h-8 gap-1.5 px-2 text-xs">
          <Link href={`/infractions/${violation.id}`}>
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Retour au dossier
          </Link>
        </Button>
        <PrintNoticeButton />
      </div>

      <article
        className={`mx-auto w-full max-w-3xl rounded-xl border border-border bg-white p-7 text-slate-900 shadow-sm sm:p-10 ${styles.notice}`}
      >
        <header className="border-b-2 border-slate-800 pb-5 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em]">
            VIAROUTE
          </p>
          <h1 className="mt-2 text-xl font-bold">
            Système de gestion des infractions routières
          </h1>
          <p className="mt-5 text-lg font-bold uppercase">
            Fiche de constatation routière
          </p>
          <p className="mt-2 font-mono text-sm font-semibold">
            Référence : {violation.referenceNumber}
          </p>
        </header>

        <div className="my-5 border border-amber-700 bg-amber-50 p-4 text-center text-xs font-semibold leading-5 text-amber-950">
          DOCUMENT PROTOTYPE — NON OFFICIEL
          <p className="mt-1 font-normal">
            Document produit par le prototype VIAROUTE pour le suivi interne. Il
            ne constitue pas un procès-verbal officiellement autorisé, une Note
            de Perception ni un document du Trésor Public.
          </p>
        </div>

        <section className="grid gap-5 sm:grid-cols-2">
          <div>
            <h2 className="border-b border-slate-300 pb-1 text-xs font-bold uppercase">
              Conducteur
            </h2>
            <dl className="mt-2 space-y-1.5 text-sm">
              <div><dt className="inline font-medium">Nom : </dt><dd className="inline">{violation.driver.name}</dd></div>
              <div><dt className="inline font-medium">Permis : </dt><dd className="inline font-mono">{violation.driver.driverLicenseNumber}</dd></div>
              <div><dt className="inline font-medium">Téléphone : </dt><dd className="inline">{violation.driver.phone}</dd></div>
            </dl>
          </div>
          <div>
            <h2 className="border-b border-slate-300 pb-1 text-xs font-bold uppercase">
              Véhicule
            </h2>
            <dl className="mt-2 space-y-1.5 text-sm">
              <div><dt className="inline font-medium">Immatriculation : </dt><dd className="inline font-mono">{violation.vehicle.registrationNumber}</dd></div>
              <div><dt className="inline font-medium">Véhicule : </dt><dd className="inline">{violation.vehicle.make} {violation.vehicle.model}, {violation.vehicle.color}</dd></div>
            </dl>
          </div>
        </section>

        <section className="mt-6">
          <h2 className="border-b border-slate-300 pb-1 text-xs font-bold uppercase">
            Infraction constatée
          </h2>
          <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
            <div><dt className="font-medium">Catégorie</dt><dd>{violation.category.name}</dd></div>
            <div><dt className="font-medium">Date et heure</dt><dd>{formatDateTime(violation.violationDate)}</dd></div>
            <div><dt className="font-medium">Lieu</dt><dd>{violation.location}</dd></div>
            <div><dt className="font-medium">Montant configuré</dt><dd className="font-semibold">{formatCurrency(violation.fineAmountSnapshot)}</dd></div>
          </dl>
          {violation.category.description ? (
            <p className="mt-3 text-sm"><span className="font-medium">Description de la catégorie : </span>{violation.category.description}</p>
          ) : null}
          <div className="mt-3 min-h-20 border border-slate-300 p-3 text-sm">
            <p className="font-medium">Observations</p>
            <p className="mt-1 whitespace-pre-wrap">{violation.description || "Aucune observation enregistrée."}</p>
          </div>
        </section>

        <section className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <h2 className="border-b border-slate-300 pb-1 text-xs font-bold uppercase">
              Agent responsable
            </h2>
            <p className="mt-2 text-sm">{violation.officer.name}</p>
          </div>
          <div>
            <h2 className="border-b border-slate-300 pb-1 text-xs font-bold uppercase">
              Émission dans le système
            </h2>
            <p className="mt-2 text-sm">{formatDateTime(violation.createdAt)}</p>
          </div>
        </section>

        <footer className="mt-7 border-t border-slate-300 pt-4 text-xs leading-5">
          <p className="font-semibold">Information importante</p>
          <p>
            La devise actuelle du système est EUR et le barème configuré est
            destiné à la démonstration. Ces informations doivent être confirmées
            par les responsables compétents avant tout usage administratif.
          </p>
          {violation.status === "CANCELLED" ? (
            <p className="mt-2 font-semibold">
              Dossier annulé — {violation.cancellationReason}
            </p>
          ) : null}
          <p className="mt-3 text-center font-semibold">
            Fiche prototype de suivi — aucune approbation institutionnelle n&apos;est revendiquée.
          </p>
        </footer>
      </article>
    </PageContainer>
  );
}
