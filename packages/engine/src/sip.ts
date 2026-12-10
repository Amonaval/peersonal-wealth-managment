import { roundPaise, type Paise } from "@wealth/domain";

/**
 * SIP / recurring-contribution projection.
 *
 * Monthly rate i = annualRatePct / 100 / 12 (NOMINAL, compounded monthly — stated explicitly because an
 * effective-annual convention gives different numbers). Contribution c_k in month k; stepUpPct raises the
 * contribution once every 12 months.
 * Ordinary (timing "end"): FV = Σ c_k (1+i)^(n−k).  Annuity-due ("start"): each term × (1+i).
 * Constant contribution closed form:  FV = c · ((1+i)^n − 1)/i  (× (1+i) for "start"), i = 0 → c·n.
 * Output: future value and total invested (paise); rounded once at the end (half away from zero).
 * Limitation: pre-tax, pre-inflation, returns assumed constant. Use as an illustration, not a forecast.
 */
export interface SipInput {
  monthly: Paise;
  annualRatePct: number;
  months: number;
  timing?: "end" | "start";
  stepUpPctAnnual?: number;
}
export interface SipResult {
  futureValue: Paise;
  totalInvested: Paise;
  gain: Paise;
}

export function sipProjection(input: SipInput): SipResult {
  const { monthly, annualRatePct, months } = input;
  if (!Number.isInteger(months) || months < 0) throw new RangeError("months must be an integer ≥ 0");
  const i = annualRatePct / 100 / 12;
  const step = (input.stepUpPctAnnual ?? 0) / 100;
  const due = input.timing === "start";
  let fv = 0;
  let invested = 0;
  let c: number = monthly;
  for (let k = 1; k <= months; k++) {
    if (k > 1 && (k - 1) % 12 === 0) c *= 1 + step;
    const contribution = roundPaise(c);
    invested += contribution;
    fv += contribution * Math.pow(1 + i, months - k + (due ? 1 : 0));
  }
  const futureValue = roundPaise(fv);
  return { futureValue, totalInvested: invested as Paise, gain: (futureValue - invested) as Paise };
}
