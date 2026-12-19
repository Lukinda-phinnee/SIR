export const PLATE_TYPES = ["DRC_AUTO", "DRC_MOTO", "LEGACY", "DIPLOMATIC", "SPECIAL", "FOREIGN"] as const;
export type PlateType = (typeof PLATE_TYPES)[number];
export const PLATE_LABELS: Record<PlateType, string> = {
  DRC_AUTO: "RDC automobile / remorque", DRC_MOTO: "RDC moto",
  LEGACY: "Ancienne plaque", DIPLOMATIC: "Diplomatique", SPECIAL: "Régime spécial", FOREIGN: "Étrangère",
};

// Only the commonly referenced Kinshasa code is recorded. See registration research.
export const PROVINCE_CODES: Record<string, string> = { "01": "Kinshasa" };

export function normalizePlate(plate: string): string {
  const upper = plate.replace(/\s+/g, " ").trim().toUpperCase();
  const compact = upper.replace(/ /g, "");
  if (/^\d{4}[A-Z]{2}\d{2}$/.test(compact))
    return `${compact.slice(0, 4)} ${compact.slice(4, 6)} ${compact.slice(6)}`;
  if (/^[A-Z]{2}\d{3}$/.test(compact))
    return `${compact.slice(0, 2)} ${compact.slice(2)}`;
  return upper;
}

export function plateFormatMatches(plate: string, type: PlateType): boolean {
  const normalized = normalizePlate(plate);
  if (type === "DRC_AUTO") return /^\d{4} [A-Z]{2} \d{2}$/.test(normalized);
  if (type === "DRC_MOTO") return /^[A-Z]{2} \d{3}$/.test(normalized);
  return normalized.length >= 2;
}
