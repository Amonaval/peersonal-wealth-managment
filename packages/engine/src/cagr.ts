/**
 * CAGR — compound annual growth rate between two values.
 * Formula: (end / start)^(1 / years) − 1
 * Inputs : start > 0, end ≥ 0, years > 0 (fractional allowed). Output: fraction (0.15 = 15%).
 * Edge cases: start ≤ 0 or years ≤ 0 → null (undefined); end = 0 → −1 (total loss).
 * NOTE: CAGR ignores interim cash flows. For SIPs / contributions use XIRR (or TWRR) instead.
 */
export function cagr(start: number, end: number, years: number): number | null {
  if (!(start > 0) || !(years > 0) || end < 0 || !Number.isFinite(end)) return null;
  return Math.pow(end / start, 1 / years) - 1;
}

/** Years between two ISO dates using actual/365. */
export function yearsBetween(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  return (b - a) / 86_400_000 / 365;
}
