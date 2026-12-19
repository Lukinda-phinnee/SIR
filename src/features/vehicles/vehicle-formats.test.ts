import { describe, expect, it } from "vitest";
import { normalizePlate, plateFormatMatches } from "./vehicle-utils";

describe("DRC plates", () => {
  it.each([
    [" 4821ab01 ", "4821 AB 01", "DRC_AUTO"],
    ["ab482", "AB 482", "DRC_MOTO"],
    ["cd-123", "CD-123", "DIPLOMATIC"],
    ["xy 123", "XY 123", "FOREIGN"],
  ] as const)("normalizes %s", (input, expected, type) => {
    expect(normalizePlate(input)).toBe(expected);
    expect(plateFormatMatches(input, type)).toBe(true);
  });
  it("distinguishes standard formats", () => {
    expect(plateFormatMatches("AB 482", "DRC_AUTO")).toBe(false);
    expect(plateFormatMatches("4821 AB 01", "DRC_MOTO")).toBe(false);
  });
});
