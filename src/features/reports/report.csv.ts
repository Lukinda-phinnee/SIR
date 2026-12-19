import { CURRENCY } from "@/lib/localization";
/**
 * Construction du CSV des rapports.
 * Module pur (aucune dépendance serveur) pour pouvoir être testé isolément.
 *
 * Format retenu : « ; » comme séparateur (Excel FR), CRLF, BOM UTF-8,
 * virgule décimale et une ligne de total dont les montants correspondent
 * exactement aux indicateurs affichés sur la page.
 */

export const REPORT_CSV_DELIMITER = ";";
export const REPORT_CSV_BOM = "\uFEFF";
export const REPORT_CSV_EOL = "\r\n";

export const REPORT_CSV_HEADERS = [
  "Référence",
  "Date de l'infraction",
  "Catégorie",
  "Statut",
  "Conducteur",
  "Permis",
  "Véhicule",
  "Lieu",
  `Amende (${CURRENCY})`,
  "Encaissé simulé (EUR)",
  `Solde (${CURRENCY})`,
] as const;

export type ReportCsvRow = {
  referenceNumber: string;
  /** Date ISO locale (AAAA-MM-JJ), directement triable dans un tableur. */
  violationDate: string;
  categoryName: string;
  statusLabel: string;
  driverName: string;
  driverLicenseNumber: string;
  vehicleRegistration: string;
  location: string;
  /** Montants au format décimal canonique « 100.00 ». */
  fineAmount: string;
  collectedAmount: string;
  outstandingAmount: string;
};

export type ReportCsvTotals = {
  count: number;
  fineAmount: string;
  collectedAmount: string;
  outstandingAmount: string;
};

function decimalToCents(value: string): number {
  const normalized = value.trim().replace(",", ".");
  if (!/^-?\d+(\.\d{1,2})?$/.test(normalized)) {
    return 0;
  }

  return Math.round(Number(normalized) * 100);
}

export function centsToDecimal(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const absolute = Math.abs(cents);
  const integer = Math.floor(absolute / 100);
  const decimals = String(absolute % 100).padStart(2, "0");

  return `${sign}${integer}.${decimals}`;
}

/** « 1250.50 » → « 1250,50 » (virgule décimale Excel FR). */
export function formatCsvAmount(value: string): string {
  return centsToDecimal(decimalToCents(value)).replace(".", ",");
}

export function escapeCsvField(value: string): string {
  if (!/[;"\r\n]/.test(value)) {
    return value;
  }

  return `"${value.replace(/"/g, '""')}"`;
}

export function computeReportTotals(
  rows: readonly ReportCsvRow[],
): ReportCsvTotals {
  let fineCents = 0;
  let collectedCents = 0;
  let outstandingCents = 0;

  for (const row of rows) {
    fineCents += decimalToCents(row.fineAmount);
    collectedCents += decimalToCents(row.collectedAmount);
    outstandingCents += decimalToCents(row.outstandingAmount);
  }

  return {
    count: rows.length,
    fineAmount: centsToDecimal(fineCents),
    collectedAmount: centsToDecimal(collectedCents),
    outstandingAmount: centsToDecimal(outstandingCents),
  };
}

function totalLine(totals: ReportCsvTotals): string {
  const cells = [
    `TOTAL — ${totals.count} infraction${totals.count > 1 ? "s" : ""}`,
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    formatCsvAmount(totals.fineAmount),
    formatCsvAmount(totals.collectedAmount),
    formatCsvAmount(totals.outstandingAmount),
  ];

  return cells.map(escapeCsvField).join(REPORT_CSV_DELIMITER);
}

export function buildReportCsv(rows: readonly ReportCsvRow[]): string {
  const lines = [
    [...REPORT_CSV_HEADERS].join(REPORT_CSV_DELIMITER),
    ...rows.map((row) =>
      [
        row.referenceNumber,
        row.violationDate,
        row.categoryName,
        row.statusLabel,
        row.driverName,
        row.driverLicenseNumber,
        row.vehicleRegistration,
        row.location,
        formatCsvAmount(row.fineAmount),
        formatCsvAmount(row.collectedAmount),
        formatCsvAmount(row.outstandingAmount),
      ]
        .map(escapeCsvField)
        .join(REPORT_CSV_DELIMITER),
    ),
    totalLine(computeReportTotals(rows)),
  ];

  return `${REPORT_CSV_BOM}${lines.join(REPORT_CSV_EOL)}${REPORT_CSV_EOL}`;
}
