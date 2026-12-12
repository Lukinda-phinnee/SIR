import { apiError, apiSuccess } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";
import { logServerError } from "@/lib/db/errors";

export const dynamic = "force-dynamic";

/**
 * Sonde technique minimale. Aucun détail de connexion ni secret n'est exposé.
 */
export async function GET() {
  const timestamp = new Date().toISOString();

  try {
    await prisma.$queryRaw`SELECT 1`;
    return apiSuccess(
      { status: "ok", database: "up", timestamp },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    logServerError("Health check base de données", error);
    return apiError(
      "DATABASE_UNAVAILABLE",
      "La base de données est indisponible.",
      503,
    );
  }
}
