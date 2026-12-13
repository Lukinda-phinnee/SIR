import { z } from "zod";
import { isValidIsoDate } from "@/lib/date-time";
import { VIOLATION_STATUSES } from "@/types/domain";

/**
 * Filtres du module de rapports.
 * Toute valeur invalide retombe silencieusement sur « pas de filtre » :
 * un rapport ne doit jamais échouer à cause d'un paramètre d'URL.
 */
const optionalFilterDate = z
  .string()
  .trim()
  .refine(
    (value) => !value || isValidIsoDate(value),
    "Date de filtre invalide.",
  )
  .catch("");

export const reportFilterSchema = z.object({
  du: optionalFilterDate,
  au: optionalFilterDate,
  categorie: z.string().trim().max(100).catch("all"),
  statut: z.enum(["all", ...VIOLATION_STATUSES]).catch("all"),
});

export type ReportFilters = z.infer<typeof reportFilterSchema>;

export const EMPTY_REPORT_FILTERS: ReportFilters = {
  du: "",
  au: "",
  categorie: "all",
  statut: "all",
};

export function parseReportFilters(
  raw: Record<string, string | undefined>,
): ReportFilters {
  return reportFilterSchema.parse({
    du: raw.du,
    au: raw.au,
    categorie: raw.categorie,
    statut: raw.statut,
  });
}

/**
 * Paramètres d'URL correspondant aux filtres.
 * Utilisé par le formulaire, le lien d'export CSV et la réinitialisation.
 */
export function buildReportSearchParams(
  filters: ReportFilters,
): Record<string, string> {
  const params: Record<string, string> = {};

  if (filters.du) params.du = filters.du;
  if (filters.au) params.au = filters.au;
  if (filters.categorie !== "all") params.categorie = filters.categorie;
  if (filters.statut !== "all") params.statut = filters.statut;

  return params;
}

export function hasActiveReportFilters(filters: ReportFilters): boolean {
  return (
    Boolean(filters.du) ||
    Boolean(filters.au) ||
    filters.categorie !== "all" ||
    filters.statut !== "all"
  );
}
