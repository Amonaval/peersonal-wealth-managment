import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { BUILT_IN_CLASSES, paise, type Asset, type AssetClassDef, type Liability, type Ownership, type Valuation } from "@wealth/domain";
import { allocation, cagr, loanAmortisation, netWorth, sipProjection, xirr, yearsBetween } from "./index";

describe("xirr (independent reference values)", () => {
  it("single period: 1000 -> 1100 over 366 days equals 1.1^(365/366)-1", () => {
    const r = xirr([{ date: "2020-01-01", amount: -1000 }, { date: "2021-01-01", amount: 1100 }]);
    expect(r.rate).toBeCloseTo(Math.pow(1.1, 365 / 366) - 1, 9);
  });
  it("exactly one year (365 d) at 10%", () => {
    const r = xirr([{ date: "2021-01-01", amount: -1000 }, { date: "2022-01-01", amount: 1100 }]);
    expect(r.rate).toBeCloseTo(0.1, 9);
  });
  it("is order independent", () => {
    const a = xirr([{ date: "2022-01-01", amount: 1100 }, { date: "2021-01-01", amount: -1000 }]);
    expect(a.rate).toBeCloseTo(0.1, 9);
  });
  it("returns null with a reason when not computable", () => {
    expect(xirr([{ date: "2021-01-01", amount: -1 }]).reason).toBe("need_both_signs");
    expect(xirr([]).reason).toBe("empty");
  });
  it("handles a loss", () => {
    expect(xirr([{ date: "2021-01-01", amount: -1000 }, { date: "2022-01-01", amount: 900 }]).rate).toBeCloseTo(-0.1, 9);
  });
  it("NPV at the returned rate is ~0 for random SIP-like flows", () => {
    fc.assert(
      fc.property(fc.integer({ min: 2, max: 24 }), fc.integer({ min: 1000, max: 50000 }), fc.double({ min: 1.01, max: 1.8, noNaN: true }), (n, c, mult) => {
        const flows = Array.from({ length: n }, (_, k) => ({ date: new Date(Date.UTC(2020, k, 1)).toISOString().slice(0, 10), amount: -c }));
        flows.push({ date: "2023-01-01", amount: c * n * mult });
        const { rate } = xirr(flows);
        expect(rate).not.toBeNull();
        const d0 = Date.UTC(2020, 0, 1);
        const npv = flows.reduce((s, f) => s + f.amount / Math.pow(1 + rate!, (Date.parse(f.date) - d0) / 86_400_000 / 365), 0);
        expect(Math.abs(npv)).toBeLessThan(1e-3);
      }),
    );
  });
});

describe("cagr", () => {
  it("doubling in 5y = 2^(1/5)-1", () => expect(cagr(100, 200, 5)).toBeCloseTo(0.148698355, 8));
  it("undefined inputs -> null; total loss -> -1", () => {
    expect(cagr(0, 10, 1)).toBeNull();
    expect(cagr(10, 10, 0)).toBeNull();
    expect(cagr(10, 0, 2)).toBe(-1);
  });
  it("yearsBetween", () => expect(yearsBetween("2021-01-01", "2022-01-01")).toBe(1));
});

describe("loanAmortisation", () => {
  it("₹10,00,000 @12% for 12 months has EMI ₹88,848.79 (standard published value)", () => {
    const s = loanAmortisation(paise(100_000_000), 12, 12);
    expect(s.emi).toBe(8_884_879);
    expect(s.rows).toHaveLength(12);
    expect(s.rows.at(-1)!.balance).toBe(0);
    expect(s.rows[0]!.interest).toBe(1_000_000); // 10,00,000 * 1%
  });
  it("zero rate splits evenly", () => {
    const s = loanAmortisation(paise(120_000), 0, 12);
    expect(s.emi).toBe(10_000);
    expect(s.totalInterest).toBe(0);
  });
  it("invariants hold for random loans", () => {
    fc.assert(
      fc.property(fc.integer({ min: 10_000, max: 5_000_000_000 }), fc.double({ min: 0, max: 30, noNaN: true }), fc.integer({ min: 1, max: 360 }), (p, rate, n) => {
        const s = loanAmortisation(paise(p), rate, n);
        const sumPrincipal = s.rows.reduce((a, r) => a + r.principal, 0);
        const sumInterest = s.rows.reduce((a, r) => a + r.interest, 0);
        expect(sumPrincipal).toBe(p);
        expect(s.totalInterest).toBe(sumInterest);
        expect(s.totalPaid).toBe(p + sumInterest);
        expect(s.rows.at(-1)!.balance).toBe(0);
        expect(s.rows.every((r) => r.balance >= 0)).toBe(true);
      }),
    );
  });
});

describe("sipProjection", () => {
  it("₹10,000/month, 12% nominal, 12 months, end-of-month = ₹1,26,825.03", () => {
    const r = sipProjection({ monthly: paise(1_000_000), annualRatePct: 12, months: 12 });
    expect(r.futureValue).toBe(12_682_503);
    expect(r.totalInvested).toBe(12_000_000);
  });
  it("annuity-due is ordinary × 1.01", () => {
    const o = sipProjection({ monthly: paise(1_000_000), annualRatePct: 12, months: 12 });
    const d = sipProjection({ monthly: paise(1_000_000), annualRatePct: 12, months: 12, timing: "start" });
    expect(Math.abs(d.futureValue - o.futureValue * 1.01)).toBeLessThanOrEqual(2);
  });
  it("zero rate = contributions; step-up raises the total", () => {
    expect(sipProjection({ monthly: paise(100_000), annualRatePct: 0, months: 24 }).futureValue).toBe(2_400_000);
    const s = sipProjection({ monthly: paise(100_000), annualRatePct: 0, months: 24, stepUpPctAnnual: 10 });
    expect(s.totalInvested).toBe(100_000 * 12 + 110_000 * 12);
  });
});

describe("netWorth + allocation", () => {
  const meta = { version: 1, createdAt: "", updatedAt: "" };
  const classes: AssetClassDef[] = BUILT_IN_CLASSES.map((c) => ({ ...meta, id: c.key, builtIn: true, ...c }));
  const asset = (id: string, classKey: string): Asset => ({ ...meta, id, name: id, classKey, currency: "INR", liquidity: "liquid", tags: [] });
  const val = (assetId: string, v: number, asOf: string, version = 1): Valuation => ({ ...meta, version, id: `${assetId}-${asOf}-${version}`, assetId, value: paise(v), asOf, kind: "manual", source: "user" });
  const loan: Liability = { ...meta, id: "L1", name: "Home loan", kind: "home_loan", outstanding: paise(30_000_00), asOf: "2026-01-01", source: "user" };

  it("uses the latest valuation <= date, flags unvalued/stale, excludes insurance cover", () => {
    const assets = [asset("A", "equity"), asset("B", "gold.jewellery"), asset("C", "cash"), asset("I", "insurance_cover")];
    const vals = [val("A", 10_000_00, "2025-01-01"), val("A", 12_000_00, "2026-03-01"), val("B", 5_000_00, "2026-02-01"), val("A", 99_999_99, "2027-01-01"), val("I", 1_00_00_000_00, "2026-03-01")];
    const r = netWorth({ asOf: "2026-04-01", assets, valuations: vals, liabilities: [loan], classes });
    expect(r.totalAssets).toBe(17_000_00);
    expect(r.totalLiabilities).toBe(30_000_00);
    expect(r.netWorth).toBe(-13_000_00);
    expect(r.completeness.unvalued).toEqual(["C"]);
    expect(r.completeness.stale).toEqual([]);
    expect(r.completeness.ratio).toBeCloseTo(2 / 3);
    const staleRun = netWorth({ asOf: "2026-12-01", assets, valuations: vals, liabilities: [], classes });
    expect(staleRun.completeness.stale.sort()).toEqual(["A", "B"]);
  });

  it("scales by ownership share and lists unowned items", () => {
    const own = (subjectId: string, profileId: string, bps: number): Ownership => ({ ...meta, id: `${subjectId}${profileId}`, subjectType: "asset", subjectId, profileId, legalBps: bps, economicBps: bps, taxBps: bps });
    const r = netWorth({
      asOf: "2026-04-01",
      assets: [asset("A", "equity"), asset("B", "cash")],
      valuations: [val("A", 10_000_00, "2026-03-01"), val("B", 1_000_00, "2026-03-01")],
      liabilities: [],
      classes,
      ownerships: [own("A", "p1", 6000), own("A", "p2", 4000)],
      profileId: "p1",
    });
    expect(r.totalAssets).toBe(6_000_00);
    expect(r.completeness.unowned).toEqual(["B"]);
  });

  it("allocation shares sum to 1 and roll up children", () => {
    const rows = allocation(
      [
        { assetId: "1", classKey: "gold.jewellery", value: paise(300), valuationAsOf: "", stale: false },
        { assetId: "2", classKey: "gold.sgb", value: paise(100), valuationAsOf: "", stale: false },
        { assetId: "3", classKey: "equity", value: paise(600), valuationAsOf: "", stale: false },
      ],
      { rollUp: true },
    );
    expect(rows.map((r) => r.classKey)).toEqual(["equity", "gold"]);
    expect(rows.reduce((s, r) => s + r.share, 0)).toBeCloseTo(1);
    expect(rows[1]!.share).toBeCloseTo(0.4);
  });
});
