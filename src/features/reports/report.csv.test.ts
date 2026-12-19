import { describe, expect, it } from "vitest";

import {
  buildReportCsv,
  computeReportTotals,
  escapeCsvField,
  formatCsvAmount,
  REPORT_CSV_BOM,
  REPORT_CSV_DELIMITER,
  REPORT_CSV_HEADERS,
  type ReportCsvRow,
} from "./report.csv";

const COLUMN_COUNT = REPORT_CSV_HEADERS.length;

function makeRow(overrides: Partial<ReportCsvRow> = {}): ReportCsvRow {
  return {
    referenceNumber: "SIG-2024-000001",
    violationDate: "2024-01-10",
    categoryName: "Excès de vitesse",
    statusLabel: "En attente",
    driverName: "Mukendi Kalala",
    driverLicenseNumber: "DRC-0001",
    vehicleRegistration: "KN 1234 AB",
    location: "Avenue Lumumba",
    fineAmount: "100.00",
    collectedAmount: "40.00",
    outstandingAmount: "60.00",
    ...overrides,
  };
}

function lines(csv: string): string[] {
  const withoutBom = csv.startsWith(REPORT_CSV_BOM)
    ? csv.slice(REPORT_CSV_BOM.length)
    : csv;

  return withoutBom.split("\r\n").filter((line) => line.length > 0);
}

describe("escapeCsvField", () => {
  it("laisse intact un champ simple", () => {
    expect(escapeCsvField("Avenue Lumumba")).toBe("Avenue Lumumba");
  });

  it("entoure de guillemets un champ contenant le séparateur", () => {
    expect(escapeCsvField("Excès; vitesse")).toBe('"Excès; vitesse"');
  });

  it("double les guillemets internes", () => {
    expect(escapeCsvField('Lieu "centre"')).toBe('"Lieu ""centre"""');
  });

  it("entoure de guillemets un champ multiligne", () => {
    expect(escapeCsvField("ligne 1\nligne 2")).toBe('"ligne 1\nligne 2"');
  });
});

describe("formatCsvAmount", () => {
  it("utilise la virgule décimale et deux décimales", () => {
    expect(formatCsvAmount("1250.5")).toBe("1250,50");
    expect(formatCsvAmount("0.00")).toBe("0,00");
    expect(formatCsvAmount("99.99")).toBe("99,99");
  });
});

describe("computeReportTotals", () => {
  it("additionne les montants ligne par ligne", () => {
    const rows = [
      makeRow({ fineAmount: "100.00", collectedAmount: "40.00", outstandingAmount: "60.00" }),
      makeRow({ fineAmount: "100.00", collectedAmount: "100.00", outstandingAmount: "0.00" }),
    ];

    expect(computeReportTotals(rows)).toEqual({
      count: 2,
      fineAmount: "200.00",
      collectedAmount: "140.00",
      outstandingAmount: "60.00",
    });
  });

  it("ignore les montants nuls des infractions annulées", () => {
    const rows = [
      makeRow({ fineAmount: "100.00", collectedAmount: "40.00", outstandingAmount: "60.00" }),
      makeRow({
        fineAmount: "0.00",
        collectedAmount: "0.00",
        outstandingAmount: "0.00",
      }),
    ];

    expect(computeReportTotals(rows)).toEqual({
      count: 2,
      fineAmount: "100.00",
      collectedAmount: "40.00",
      outstandingAmount: "60.00",
    });
  });

  it("retourne des totaux nuls sans ligne", () => {
    expect(computeReportTotals([])).toEqual({
      count: 0,
      fineAmount: "0.00",
      collectedAmount: "0.00",
      outstandingAmount: "0.00",
    });
  });
});

describe("buildReportCsv", () => {
  it("produit un en-tête complet avec BOM et fins de ligne CRLF", () => {
    const csv = buildReportCsv([]);
    const [header, total] = lines(csv);
    const totalCells = total.split(REPORT_CSV_DELIMITER);

    expect(csv.startsWith(REPORT_CSV_BOM)).toBe(true);
    expect(csv.endsWith("\r\n")).toBe(true);
    expect(header.split(REPORT_CSV_DELIMITER)).toEqual([
      ...REPORT_CSV_HEADERS,
    ]);
    expect(header.split(REPORT_CSV_DELIMITER)).toHaveLength(COLUMN_COUNT);
    expect(REPORT_CSV_HEADERS).toContain("Encaissé simulé (EUR)");
    expect(totalCells).toHaveLength(COLUMN_COUNT);
    expect(totalCells[0]).toBe("TOTAL — 0 infraction");
    expect(totalCells.slice(-3)).toEqual(["0,00", "0,00", "0,00"]);
  });

  it("écrit une ligne par infraction puis une ligne de total", () => {
    const rows = [
      makeRow(),
      makeRow({
        referenceNumber: "SIG-2024-000002",
        statusLabel: "Payée",
        fineAmount: "50.00",
        collectedAmount: "50.00",
        outstandingAmount: "0.00",
      }),
    ];

    const all = lines(buildReportCsv(rows));

    expect(all).toHaveLength(rows.length + 2);

    const totalCells = all[all.length - 1].split(REPORT_CSV_DELIMITER);
    const expected = computeReportTotals(rows);

    expect(totalCells).toHaveLength(COLUMN_COUNT);
    expect(totalCells[0]).toBe("TOTAL — 2 infractions");
    expect(totalCells[COLUMN_COUNT - 3]).toBe(
      formatCsvAmount(expected.fineAmount),
    );
    expect(totalCells[COLUMN_COUNT - 2]).toBe(
      formatCsvAmount(expected.collectedAmount),
    );
    expect(totalCells[COLUMN_COUNT - 1]).toBe(
      formatCsvAmount(expected.outstandingAmount),
    );
  });

  it("n'ajoute le pluriel qu'à partir de deux infractions", () => {
    expect(lines(buildReportCsv([makeRow()]))[2]).toMatch(
      /^TOTAL — 1 infraction;/,
    );
  });

  it("échappe les valeurs contenant le séparateur", () => {
    const csv = buildReportCsv([
      makeRow({ categoryName: "Excès; vitesse", location: 'Lieu "X"' }),
    ]);
    const dataLine = lines(csv)[1];

    expect(dataLine).toContain('"Excès; vitesse"');
    expect(dataLine).toContain('"Lieu ""X"""');
  });
});
