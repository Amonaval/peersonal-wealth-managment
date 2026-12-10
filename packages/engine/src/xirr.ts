import { isInvestmentDate, type IsoDate } from "@wealth/domain";

export interface DatedFlow {
  date: IsoDate;
  amount: number;
}
export interface XirrResult {
  rate: number | null;
  reason?: "need_both_signs" | "no_root_in_range" | "empty" | "ambiguous" | "invalid_flow";
  multipleSignChanges: boolean;
}

/** Annualized dated cash-flow return, ACT/365. Net flows on each date before
 * counting sign changes. Report no rate when uniqueness is uncertain. */
export function xirr(flows: DatedFlow[]): XirrResult {
  const byDay = new Map<number, number>();
  for (const { date, amount } of flows) {
    const day = Date.parse(date) / 86_400_000;
    const net = (byDay.get(day) ?? 0) + amount;
    if (!isInvestmentDate(date) || !Number.isFinite(net)) {
      return { rate: null, reason: "invalid_flow", multipleSignChanges: false };
    }
    byDay.set(day, net);
  }
  const dated = [...byDay].filter(([, amount]) => amount !== 0).sort(([a], [b]) => a - b);
  if (!dated.length) return { rate: null, reason: "empty", multipleSignChanges: false };
  const signs = dated.slice(1).filter(([, amount], i) => Math.sign(dated[i]![1]) !== Math.sign(amount)).length;
  if (!signs) return { rate: null, reason: "need_both_signs", multipleSignChanges: false };
  if (signs > 1) return { rate: null, reason: "ambiguous", multipleSignChanges: true };

  const firstDay = dated[0]![0];
  const lastDay = dated.at(-1)![0];
  const scale = dated.reduce((max, [, amount]) => Math.max(max, Math.abs(amount)), 0);
  // Solve in log gross return. Re-anchor the discount factors at an endpoint
  // to keep every exponent nonpositive even for long histories near -100%.
  const npv = (logGross: number) => {
    const anchor = logGross < 0 ? lastDay : firstDay;
    return dated.reduce((sum, [day, amount]) =>
      sum + (amount / scale) * Math.exp(-logGross * (day - anchor) / 365), 0);
  };
  let lo = Math.log1p(-0.999999);
  let hi = Math.log1p(1e6);
  const lowSign = Math.sign(npv(lo));
  const highSign = Math.sign(npv(hi));
  if (!lowSign || !highSign) return { rate: Math.expm1(lowSign ? hi : lo), multipleSignChanges: false };
  if (lowSign === highSign) return { rate: null, reason: "no_root_in_range", multipleSignChanges: false };
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    const sign = Math.sign(npv(mid));
    if (!sign || mid === lo || mid === hi) return { rate: Math.expm1(mid), multipleSignChanges: false };
    if (sign === lowSign) lo = mid;
    else hi = mid;
  }
  return { rate: Math.expm1((lo + hi) / 2), multipleSignChanges: false };
}
