import type { IsoDate } from "@wealth/domain";

/**
 * XIRR — annualised internal rate of return for dated, irregular cash flows.
 *
 * Formula: find r such that  Σ CF_i / (1 + r)^((d_i − d_0) / 365) = 0
 * Inputs : cash flows (amount in rupees as number, date ISO). Investor outflows NEGATIVE, inflows/terminal value POSITIVE.
 * Output : annual rate as a fraction (0.12 = 12%), or null with a reason when undefined.
 * Day count: actual days / 365 (same convention as Excel XIRR). d_0 = earliest date.
 * Solver : bisection on (-0.999999, 1e6]; deterministic and bracket-safe (no Newton divergence).
 * Edge cases: needs ≥1 negative and ≥1 positive flow; all-zero → null; multiple IRRs possible with
 *   sign changes >1 — we return the root found by bisection in the bracket and flag `multipleSignChanges`.
 * Limitation: precision ~1e-10 on the rate; values are floats (analysis only, not a ledger amount).
 */
export interface DatedFlow {
  date: IsoDate;
  amount: number;
}
export interface XirrResult {
  rate: number | null;
  reason?: "need_both_signs" | "no_root_in_range" | "empty";
  multipleSignChanges: boolean;
}

function dayNumber(d: IsoDate): number {
  const [y, m, dd] = d.split("-").map(Number) as [number, number, number];
  return Date.UTC(y, m - 1, dd) / 86_400_000;
}

export function xirr(flows: DatedFlow[]): XirrResult {
  const f = flows.filter((x) => x.amount !== 0);
  if (f.length === 0) return { rate: null, reason: "empty", multipleSignChanges: false };
  const hasNeg = f.some((x) => x.amount < 0);
  const hasPos = f.some((x) => x.amount > 0);
  if (!hasNeg || !hasPos) return { rate: null, reason: "need_both_signs", multipleSignChanges: false };

  const sorted = [...f].sort((a, b) => dayNumber(a.date) - dayNumber(b.date));
  const d0 = dayNumber(sorted[0]!.date);
  const t = sorted.map((x) => (dayNumber(x.date) - d0) / 365);
  let changes = 0;
  for (let i = 1; i < sorted.length; i++) if (Math.sign(sorted[i]!.amount) !== Math.sign(sorted[i - 1]!.amount)) changes++;

  const npv = (r: number) => {
    let s = 0;
    for (let i = 0; i < sorted.length; i++) s += sorted[i]!.amount / Math.pow(1 + r, t[i]!);
    return s;
  };

  let lo = -0.999999;
  let hi = 1e6;
  let flo = npv(lo);
  const fhi = npv(hi);
  if (!Number.isFinite(flo) || !Number.isFinite(fhi) || Math.sign(flo) === Math.sign(fhi)) {
    return { rate: null, reason: "no_root_in_range", multipleSignChanges: changes > 1 };
  }
  for (let i = 0; i < 400; i++) {
    const mid = (lo + hi) / 2;
    const fm = npv(mid);
    if (fm === 0 || (hi - lo) / 2 < 1e-12) {
      lo = hi = mid;
      break;
    }
    if (Math.sign(fm) === Math.sign(flo)) {
      lo = mid;
      flo = fm;
    } else {
      hi = mid;
    }
  }
  return { rate: (lo + hi) / 2, multipleSignChanges: changes > 1 };
}
