import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { formatInr, formatInrCompact, formatRupeesDecimal, fromRupees, groupIndian, parseRupeesString, paise, roundPaise, uuidv7, validateOwnership } from "./index";
import type { Ownership } from "./index";

describe("money", () => {
  it("rounds half away from zero and normalises -0", () => {
    expect(roundPaise(0.5)).toBe(1);
    expect(roundPaise(-0.5)).toBe(-1);
    expect(Object.is(roundPaise(-0.2), 0)).toBe(true);
  });
  it("rejects non-integers in paise()", () => {
    expect(() => paise(1.5)).toThrow();
  });
  it("parses decimal strings exactly", () => {
    expect(parseRupeesString("₹1,23,456.78")).toBe(12345678);
    expect(parseRupeesString("0.5")).toBe(50);
    expect(parseRupeesString("-10")).toBe(-1000);
    expect(parseRupeesString("1.234")).toBeNull();
    expect(parseRupeesString("abc")).toBeNull();
  });
  it("fromRupees(parse) agrees for 2-dp values", () => {
    fc.assert(
      fc.property(fc.integer({ min: -10_000_000, max: 10_000_000 }), (p) => {
        const s = (Math.abs(p) / 100).toFixed(2);
        expect(parseRupeesString((p < 0 ? "-" : "") + s)).toBe(p === 0 ? 0 : p);
        expect(fromRupees(p / 100)).toBe(p);
      }),
    );
  });
  it("round-trips exact decimal input across the whole paise range", () => {
    expect(formatRupeesDecimal(paise(Number.MAX_SAFE_INTEGER))).toBe("90071992547409.91");
    expect(parseRupeesString("90071992547409.92")).toBeNull();
    fc.assert(fc.property(fc.maxSafeInteger(), value => {
      expect(parseRupeesString(formatRupeesDecimal(paise(value)))).toBe(value);
    }));
  });
});

describe("INR formatting", () => {
  it("groups lakh/crore", () => {
    expect(groupIndian("1234567")).toBe("12,34,567");
    expect(groupIndian("123456789")).toBe("12,34,56,789");
    expect(groupIndian("999")).toBe("999");
    expect(groupIndian("1000")).toBe("1,000");
  });
  it("formats", () => {
    expect(formatInr(paise(123456780))).toBe("₹12,34,567.80");
    expect(formatInr(paise(-500000))).toBe("-₹5,000");
    expect(formatInrCompact(paise(1_25_00_000_00))).toBe("₹1.25 Cr");
    expect(formatInrCompact(paise(4_50_000_00))).toBe("₹4.5 L");
  });
});

describe("uuidv7", () => {
  it("has version/variant bits, encodes time, is sortable", () => {
    const rnd = (n: number) => new Uint8Array(n).fill(0xab);
    const a = uuidv7(1_700_000_000_000, rnd);
    const b = uuidv7(1_700_000_000_001, rnd);
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(a < b).toBe(true);
    expect(a.startsWith("018bcfe5-6800")).toBe(true); // 1_700_000_000_000 ms = 0x018bcfe56800
  });
});

describe("ownership validation", () => {
  const base = { version: 1, createdAt: "", updatedAt: "", subjectType: "asset" } as const;
  const o = (id: string, profileId: string, bps: number): Ownership => ({ ...base, id, subjectId: "A1", profileId, legalBps: bps, economicBps: bps, taxBps: bps });
  it("accepts 100% total and flags others", () => {
    expect(validateOwnership([o("1", "p1", 6000), o("2", "p2", 4000)])).toEqual([]);
    expect(validateOwnership([o("1", "p1", 6000), o("2", "p2", 3000)])).toHaveLength(3);
  });
});
