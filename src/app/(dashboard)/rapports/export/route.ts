import { NextResponse } from "next/server";

import { buildReportCsv } from "@/features/reports/report.csv";
import { getReportExport } from "@/features/reports/report.service";
import { parseReportFilters } from "@/features/reports/report.validation";
import { getCurrentActor } from "@/lib/auth/guard";
import { logServerError } from "@/lib/db/errors";
import { BusinessRuleError } from "@/lib/errors";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function textResponse(message: string, status: number): NextResponse {
  return new NextResponse(message, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

/**
 * Export CSV des rapports.
 * Mêmes règles d'accès que la page : l'autorisation est vérifiée ici, et non
 * seulement par le masquage du lien dans la navigation.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const actor = await getCurrentActor();

  if (!actor) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (
    actor.role !== "ADMIN" ||
    !hasPermission(actor.role, PERMISSIONS.REPORTS_READ)
  ) {
    return textResponse(
      "Accès refusé : seuls les administrateurs peuvent exporter les rapports.",
      403,
    );
  }

  const { searchParams } = new URL(request.url);
  const filters = parseReportFilters({
    du: searchParams.get("du") ?? undefined,
    au: searchParams.get("au") ?? undefined,
    categorie: searchParams.get("categorie") ?? undefined,
    statut: searchParams.get("statut") ?? undefined,
  });

  try {
    const { rows, filename } = await getReportExport(actor, filters);
    const csv = buildReportCsv(rows);

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof BusinessRuleError) {
      return textResponse(error.safeMessage, 400);
    }

    logServerError("Export CSV des rapports", error);
    return textResponse(
      "L'export n'a pas pu être généré. Réessayez plus tard.",
      500,
    );
  }
}
