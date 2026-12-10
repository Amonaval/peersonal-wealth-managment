import { paise, roundPaise, type Paise } from "@wealth/domain";

/**
 * Loan amortisation (reducing balance, monthly).
 *
 * EMI = P·r·(1+r)^n / ((1+r)^n − 1) = P·r / (1 − (1+r)^−n), r = annualRatePct / 100 / 12; r = 0 → P / n.
 * Inputs : principal (paise), annual rate (%), tenure in months (integer ≥ 1).
 * Rounding: EMI and each month's interest rounded to whole paise, half away from zero.
 *           The FINAL instalment absorbs the rounding residue so the balance ends exactly 0.
 * Outputs: schedule rows + totals; invariant: Σ principal = P; Σ payment = Σ principal + Σ interest.
 * Limitation: no prepayments, floating-rate resets or day-count/moratorium variants (modelled later).
 */
export interface LoanRow {
  month: number;
  payment: Paise;
  interest: Paise;
  principal: Paise;
  balance: Paise;
}
export interface LoanSchedule {
  emi: Paise;
  rows: LoanRow[];
  totalInterest: Paise;
  totalPaid: Paise;
}

export function loanAmortisation(principal: Paise, annualRatePct: number, months: number): LoanSchedule {
  if (!Number.isInteger(months) || months < 1) throw new RangeError("months must be an integer ≥ 1");
  if (!Number.isSafeInteger(principal) || principal <= 0) throw new RangeError("principal must be > 0");
  if (!Number.isFinite(annualRatePct) || annualRatePct < 0) throw new RangeError("rate must be ≥ 0");
  const r = annualRatePct / 100 / 12;
  // Algebraically P·r / (1 − (1+r)^−n); expm1/log1p keep it accurate and finite for tiny r.
  const emi = roundPaise(r === 0 ? principal / months : (principal * r) / -Math.expm1(-months * Math.log1p(r)));
  const rows: LoanRow[] = [];
  let bal: number = principal;
  let totalInterest = 0;
  let totalPaid = 0;
  for (let m = 1; m <= months; m++) {
    const interest = roundPaise(bal * r);
    let princ: number = emi - interest;
    let payment: number = emi;
    if (m === months || princ > bal) {
      princ = bal;
      payment = bal + interest;
    }
    bal -= princ;
    totalInterest = paise(totalInterest + interest);
    totalPaid = paise(totalPaid + payment);
    rows.push({ month: m, payment: paise(payment), interest, principal: paise(princ), balance: paise(bal) });
    if (bal === 0) break;
  }
  return { emi, rows, totalInterest: paise(totalInterest), totalPaid: paise(totalPaid) };
}
