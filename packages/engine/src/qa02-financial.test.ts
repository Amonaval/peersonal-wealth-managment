import { expect, it } from "vitest";
import { fromRupees, paise } from "@wealth/domain";
import { analyseProperty, loanAmortisation, projectRetirement, requiredAccessible, xirr } from "./index";
import type { RetirementInput } from "./index";

it("rounds exact decimal ties away from zero, including numeric rupee inputs", () => {
  expect([1.005, -1.005, 10.075, -10.075, 0.0049].map(fromRupees)).toEqual([101, -101, 1008, -1008, 0]);
  expect(() => fromRupees(1e50)).toThrow(RangeError);
  expect(() => loanAmortisation(paise(Number.MAX_SAFE_INTEGER), 25, 12)).toThrow(RangeError);
});

it("nets same-day flows and suppresses dated flows with two independently known IRRs", () => {
  // -100 + 230/(1+r) -132/(1+r)^2 has roots 10% and 20%.
  expect(xirr([
    { date: "2021-01-01", amount: -100 }, { date: "2022-01-01", amount: 230 },
    { date: "2023-01-01", amount: -132 },
  ])).toMatchObject({ rate: null, reason: "ambiguous" });
  expect(xirr([
    { date: "2021-01-01", amount: -100 }, { date: "2021-01-01", amount: 20 },
    { date: "2022-01-01", amount: 88 },
  ]).rate).toBeCloseTo(0.1, 12);
  const annual = xirr([{ date: "1890-01-01", amount: -100 }, { date: "2026-01-01", amount: 200 }]);
  const elapsed = (Date.parse("2026-01-01") - Date.parse("1890-01-01")) / 86400000;
  expect(annual.rate).toBeCloseTo(2 ** (365 / elapsed) - 1, 12);
});

it("permits an underwater existing property and equalizes resources needed at sale", () => {
  const p = analyseProperty({
    mode: "keep_sell", startDate: "2026-01-31", months: 2, price: paise(100_00), loan: paise(120_00),
    loanRatePct: 0, loanMonths: 2, purchaseCosts: paise(0), taxBasis: paise(100_00),
    exitCostPct: 0, gainTaxPct: 0, appreciationPct: 0, monthlyRent: paise(0),
    rentGrowthPct: 0, vacancyPct: 0, monthlyUpkeep: paise(0), upkeepGrowthPct: 0,
    alternativeReturnPct: 0, rentalTaxPct: 0,
  });
  expect(p.immediateSale.net).toBe(-20_00);
  expect(p.rows.map(row => [row.propertyWealth, row.alternativeWealth])).toEqual([
    [0, 0], [60_00, 60_00], [120_00, 120_00],
  ]);
});

it("matches an independent exhaustive corpus search for 512 phased funding and reserve cases", () => {
  for (const rate of [50n, 100n, 125n, 150n]) {
    for (const income of [0, 2, 7, 10]) {
      for (const expense of [1, 4, 6, 9]) {
        for (const release of [40, 41, 42, 45]) {
          for (const reserve of [0, 3]) {
            const scenario: RetirementInput = {
              startAge: 40, endAge: 44, accessible: paise(0), reserveToday: paise(reserve), inflationPct: 0,
              accessibleReturnPct: Number(rate) - 100, contributionBucket: 0,
              stages: [
                { name: "Work", startAge: 40, annualNetIncome: paise(income), annualExpenses: paise(expense),
                  annualDebtService: paise(0), incomeGrowthPct: 0, annualLockedContribution: paise(2) },
                { name: "Retire", startAge: 42, annualNetIncome: paise(1), annualExpenses: paise(expense),
                  annualDebtService: paise(1), incomeGrowthPct: 0, annualLockedContribution: paise(0) },
              ],
              buckets: [{ name: "Deferred", balance: paise(11), releaseAge: release, annualReturnPct: 0 }],
              goals: [{ name: "Obligation", age: 41, todayCost: paise(3), inflationPct: 0 }],
            };
            function sufficient(initial: number) {
              let cash = BigInt(initial), locked = 11n;
              for (let age = 40; age < 44; age++) {
                if (age === release) { cash += locked; locked = 0n; }
                const surplus = BigInt(age < 42 ? income - expense - (age === 41 ? 3 : 0) : -expense);
                const contribution = age < 42 && age < release && surplus > 0n ? (surplus > 2n ? 2n : surplus) : 0n;
                locked += contribution;
                cash += surplus - contribution;
                if (cash < BigInt(reserve)) return false;
                cash = (cash * rate + 50n) / 100n;
                if (cash < BigInt(reserve)) return false;
              }
              return true;
            }
            const want = Array.from({ length: 512 }, (_, n) => n).find(sufficient);
            expect(want).toBeDefined();
            const target = requiredAccessible(scenario, reserve > 0);
            expect(target).toBe(want);
            const projection = projectRetirement({ ...scenario, accessible: paise(want!) });
            expect(projection.funded && projection.reserveMaintained).toBe(true);
          }
        }
      }
    }
  }
});

it("withholds a corpus target when assumptions overflow every funded projection", () => {
  const input: RetirementInput = {
    startAge: 40, endAge: 44, accessible: paise(0), reserveToday: paise(0), inflationPct: 0,
    accessibleReturnPct: 100, contributionBucket: null,
    stages: [{ name: "Work", startAge: 40, annualNetIncome: paise(Number.MAX_SAFE_INTEGER),
      annualExpenses: paise(0), annualDebtService: paise(0), annualLockedContribution: paise(0), incomeGrowthPct: 0 }],
    buckets: [], goals: [],
  };
  expect(requiredAccessible(input)).toBeNull();
  expect(() => projectRetirement(input)).toThrow(RangeError);
});
