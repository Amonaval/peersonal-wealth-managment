# Calculation Catalogue

Rules for every calculation: pure function in `packages/engine`; documented formula, inputs, units, rounding, edge cases, limitations; deterministic tests with **independently derived** reference values; version recorded here. Missing data is reported (completeness), never silently substituted. A future dated statutory calculation must resolve its rule on the transaction date. Current tax calculations use explicit user assumptions.

Catalogue v2 incorporates QA02. Money is integer paise; ratios are fractions (0.12 = 12%).

## Implemented (M00)
| ID | Function | Formula / method | Rounding | Edge cases | Tests |
|---|---|---|---|---|---|
| C-NW-1 | `netWorth` | Σ latest valuation(≤date) of counted assets − Σ liabilities(asOf ≤ date); ownership scaling by bps share | per-item share rounded half away from zero, then summed | unvalued assets excluded + listed; stale assets and liabilities (>90d) flagged; insurance cover excluded; unowned items listed in profile view | latest-valuation selection, future valuations ignored, ownership split, unowned, stale |
| C-AL-1 | `allocation` | class value / Σ values; roll-up follows active parentKey ancestry | shares are floats (display) | Σ≤0 → shares 0 | sums to 1, roll-up |
| C-XIRR-1 | `xirr` | Solve Σ CF_i/(1+r)^((d_i−d_0)/365)=0 by log-gross bisection on [−0.999999, 1e6] after same-day netting | float, tol ~1e-12 | needs both signs; empty; order independent; withholds the rate when cash flows change sign more than once | closed-form 1-period (366 d & 365 d), loss, random SIP NPV≈0 |
| C-CAGR-1 | `cagr` | (end/start)^(1/years)−1 | float | start≤0 or years≤0 → null; end=0 → −1 | 2^(1/5)−1, edge cases |
| C-LOAN-1 | `loanAmortisation` | EMI = P·r/(1−(1+r)^−n), r = rate/12 (nominal monthly) via expm1/log1p | EMI & monthly interest to whole paise, half away from zero; last instalment absorbs residue | r=0; tiny r; final balance exactly 0 and safe-range guard for totals | ₹10L@12%/12m → EMI ₹88,848.79; property: Σprincipal=P, totals consistent |
| C-SIP-1 | `sipProjection` | FV = Σ c_k(1+i)^(n−k) (i = rate/12 nominal); step-up yearly; "start" = annuity-due | rounded once at end | n=0; zero rate | ₹10k/m@12%/12m → ₹1,26,825.03; due = ordinary×1.01 |

Limitations stated in code docs: pre-tax, constant returns, no inflation, nominal-rate convention (an effective-annual convention gives different numbers — always show which one is used).

## Future calculation scope
Verified statutory gains and product rules, TWRR, benchmarks, attribution, flexible retirement withdrawals, goal allocations and target-based rebalancing remain planned.

## Test strategy
1. Golden tests: values derived independently (closed-form formula in the test, published reference, or spreadsheet) — not from the implementation under test.
2. Property tests (fast-check): invariants (loan principal sums to P; XIRR root has NPV≈0; money parse/format round-trip).
3. Edge-case tables per function.
4. Historical-rule tests: same transaction evaluated under different effective dates.
5. Any formula change bumps the catalogue version and keeps old golden cases.

## M01 snapshot and liquidity
Snapshot uses netWorth on the local calendar day at capture time in a database transaction, once per day. Allocation uses the same lines. Liquidity buckets sum valued lines using user-assigned liquidity. The difference between captures is balance change, not investment return; no causal attribution until ledger exists. Ownership view uses economic basis points; same-day valuation uses updatedAt, then version, then ID to break ties.

## M02 ledger
Acquisition cost = gross + charges. Sale proceeds = gross − charges. FIFO consumes oldest acquisition date first; proportional cost and net proceeds allocated in integer paise using BigInt half-up rounding, residual stays with remaining lot. Realised book gain = net proceeds − consumed cost. Transfer moves lots without realised gain. Split changes units, preserves basis. Bonus creates zero book cost lot at event date (not statutory tax advice). Quantity uses integer millionths. Reject insufficient holdings or nonrepresentable split fractions. Dividends and standalone fees reported separately. Opening date is original acquisition date. No market pricing or statutory gains calculation.

## M03 portfolio valuation
Market value = integer quantity millionths × unit price paise / 1,000,000, half-up via BigInt. Unrealised gain = value − remaining FIFO cost. Total book gain = realised + unrealised + dividends − standalone fees. XIRR uses dated net external purchases/sales/income/fees and terminal value; groups same-day flows, ignores internal transfers, suppresses opening lots, missing/stale prices (>30 days), insufficient distinct dates and ambiguous roots in UI. No taxes. Statement discrepancy = calculated closing units − reported closing units at statement date. Concentration denominator is priced subtotal, not full assets when prices missing.

## M04 — Scenario calculation catalogue
All money is paise; scenario intermediate money is rounded half away from zero. Annual effective growth g converts to monthly (1+g)^(1/12)-1; loan interest uses nominal APR/12. Horizon 1–600 months. All returns and effective tax assumptions are user inputs, not sourced statutory rules.

Property: purchase equity = price + all upfront costs - principal. Current keep opportunity cost = immediate net sale proceeds. Net sale = value - exit costs - positive gain × assumed effective tax - residual debt. For purchases, simplified gain basis is price + upfront costs; actual allowable costs may differ. Keep uses entered historic basis. Cash cost = EMI + upkeep + assumed net rental tax - occupancy-adjusted rent (own use: no rental income; alternative pays comparable rent). Each option receives the same available starting resources and monthly budget max(0, property cash cost, alternative cash cost). Unspent budget compounds at explicit alternative net rate. For keep/sell, sale proceeds are initial investable assets; negative proceeds require an equal external initial budget. Terminal wealth = net liquidation proceeds + side account for property; alternative side account otherwise. Property equity XIRR excludes personal housing benefit and is withheld on ambiguous sign patterns. Gross and net rental yield are initial annualised run-rates; net excludes financing/tax, not realised first-year return. Sensitivity varies appreciation ±2 percentage points. Lifestyle preference is qualitative only.

Prepayment: equal lump sum, same monthly payment budget, original EMI retained. Compute monthly interest on outstanding principal; early payoff invests released EMI. Net position = invested cash minus remaining debt. Interest saving through horizon is not the same as incremental wealth if investments compound.

Metals: initial exposure = all-in budget/(1+entry markup). Marked value = exposure × spot-growth factor × (1-annual drag)^(months/12). Exit cost and assumed tax on positive net sale gain over initial budget reduce proceeds. Coupon on initial exposure for complete years held as cash, after assumed tax. Break-even growth solves terminal proceeds equal budget before positive gain tax (tax zero at break-even with nonnegative coupons). No issuer redemption or actual statutory treatment.

Fixed income: per interval interest = balance × nominal annual rate × interval months/12; assumed tax deducted from interest, net reinvested or retained as cash. Stub interval prorated. Terminal purchasing power = total terminal nominal value/(1+inflation)^(months/12). Annualised terminal-value growth is not XIRR for distributed cash.

## M05 — Cash flow and protection calculation catalogue
Cash flow: amounts stored in nonnegative integer paise with explicit direction/kind. For a selected month, actual dated rows or monthly plan rows (inclusive start/end months) are summed separately. Operating surplus = income - expenses - tax - debt payments; cash surplus = operating surplus - investment contributions + investment withdrawals. Internal transfers excluded. Operating surplus rate = surplus/income if income > 0; not a wealth return or conventional savings rate including principal repayment. Essential outgo = marked essential expenses + debt payments. Missing months in the historical chart are null, not zero. Gross salary and tax or net salary must be entered consistently; no bank or investment-ledger auto-link. SJ04: confirmed starting plan takes net income and total living spending including EMI, excluding tax/investing; expense = spending − explicitly entered EMI (0 allowed), debt payment = entered EMI. Blank is not a stored zero; no inferred tax entry. Starting recurring totals permit explicit zero and may not overlap another active plan entry of the same kind in an inclusive month. Edit/end/archive the total before recording overlapping detail. No actual transaction created.

Tax: taxable ordinary income = max(0, gross income - entered deductions). For each increasing band, taxable slice = max(0, min(taxable, upper bound) - lower bound). Final band unlimited. Base tax = sum rounded band taxes. Assumed surcharge = base × entered rate; cess = (base + surcharge) × entered rate; balance = total - prepaid. No statutory validation, rebates, marginal relief, special rates or deduction eligibility. Default bands fictional, year/source user label only.

Reserve scenario (FIN03): monthly draw = max(0, confirmed essential outgo − assumed remaining income); available after extra expense = max(0, confirmed usable reserve − one-off expense); immediate gap = max(0, extra expense − usable reserve). Coverage = available after expense / monthly draw when draw > 0, otherwise unavailable (no ongoing draw). User-chosen whole 0–60 month horizon: target = extra expense + monthly draw × months; gap = max(0, target − usable reserve). No future gains, borrowing or inflation. Recorded liquidity is not access confirmation; blanks are unknown. Existing protectionNeeds reserve uses the same math with zero remaining income and expense.

Protection: undiscounted life support target = max(0, annual family support × years + debt + one-off obligations - earmarked assets). Gap = max(0, target - applicable existing cover). Health gap = max(0, entered target - applicable cover). Reserve target = essential monthly outgo × months; gap = max(0, target - earmarked liquid reserve); coverage = reserve / monthly outgo when positive. Do not count same assets for multiple needs; no inflation, mortality or benefit eligibility assumptions.

## M06 — Retirement calculation catalogue
Money in integer paise; scenario base age a0, end age exclusive. Stage start ages strictly increasing. Income = annual net income in today's rupees × (1+stage income growth)^(age−a0); expenses similarly with plan inflation. Debt service and locked contribution requests nominal, fixed within stage. Each one-off goal grows from base using its own inflation. At start of age release due locked balances, then net = income − expense − debt − obligations. Withdrawal=min(accessible, max(0,−net)); unmet need=max(0,−net)−withdrawal. Positive surplus added to accessible; requested locked contribution limited to current positive surplus and only if selected bucket not yet released. Remaining accessible balance multiplied by (1+annual assumed net return), locked balances by their deterministic rates. No negative balances or borrowing; past deficits remain recorded. Real total = nominal end-of-year total / inflation factor through year end. Reserve assessed after needs/before growth and at year-end with inflated floor; not ring-fenced. Required accessible starting capital: compute future release and contribution schedule independent of accessible balance, invert rounded growth backwards for required next-year balance and optional reserve, subtract release and net cash, add locked contributions, floor at zero. Forward projection validates the inverted minimum. Safe-range overflow returns an unavailable target. Minimum criterion is all needs funded (and optionally reserve), not a perpetual safe withdrawal rate. Earliest final-stage scan preserves other stages, obligations and bucket ages, tests each eligible age; null if none.

Sequence stress: replace the same single annual return at selected early age versus final year; other returns constant, same compounded product but cashflow timing differs. Monte Carlo: seeded LCG/Box-Muller independent normals, gross factor exp(log(1+mean net return)−sigma²/2+sigma*z); sigma = entered log-volatility, not arithmetic-return volatility. Fixed inflation/locked returns. Empirical order-statistic p10/p50/p90 for real total, including failed paths; funded and reserve-maintained counts tracked separately and jointly, first shortfalls histogram. No real-world forecast or guarantees; model frequency conditional on assumptions. Generic instrument balance: annual opening balance × (1+entered return) + year-end contribution; contribution grows from first year at entered rate. No official tax, caps, annuities, lock-in or benefit eligibility.

## M07A — C-NW-1 contribution evidence (additive read model)
The net-worth formula and integer-paise ownership rounding are unchanged. Included asset evidence sums to total assets; included positive debt evidence sums to total liabilities; excluded subjects contribute zero. Latest eligible manual marks are retained for link explanation, not added. Conflicting active links are excluded from effective marks; no arbitrary winner and no manual fallback. Unlinked open positions are disclosed separately. See [independent oracle](examples/m07a-validation.md) and [tests](../packages/engine/src/wealth-links.test.ts).

M07A review hardening: the calculation drawer distinguishes pre-acquisition observations and ledger-derived closed-position zero, provides same-class household overlap hints without automatic deductions, and inspects unlinked positions on demand when no links are active. Runtime verification remains pending; see the M07A mission record.

## D02A proposed calculation contracts (not implemented)
Internal transfer legs −amount and +amount in integer paise; counted household net worth unchanged. No income/expense classification for B. Explicit fees/interest reduce wealth once in C; debt principal paid from tracked cash has zero net-worth impact. See [independent example matrix](missions/D02A_MONEY_MOVEMENT_ARCHITECTURE.md#7-independently-calculated-examples). No existing formula or catalogue version changed.

## Integrity bounds

The counted household asset and debt totals must fit in safe integer paise
today and at recorded future change dates. Linked positions use the same FIFO
and market-value rounding as the portfolio view. Analytics that include
unlinked positions have a separate range. Monthly cash-flow outgo sums living
expenses, tax and debt payments before calculating operating surplus. Cash
surplus uses exact integer intermediates when combining operating surplus,
contributions and withdrawals. A Monthly Book write that puts validated
monthly totals out of range rolls back all changes.

## WOW01 — Home presentation ratios (no new accounting formula)
Recorded planned-outgo coverage = nonnegative counted cash/bank assets marked
liquid divided by existing cashFlowMonth(monthly_plan).outgo. Reuses the
cash-coverage ratio concept from protection and quick setup, with a narrower
numerator and explicit budget denominator; displayed to one decimal month.
Require a positive outgo and expense entry; if recorded debt is positive,
require a planned debt-payment entry. Suppress for stale recorded balances, incomplete
wealth, invalid/missing budget or profile scope. Never use month-to-date
actuals as monthly assumptions. This is a conditional illustrative ratio,
not verified accessible reserves. The operating difference is the existing
cashFlowMonth.operatingSurplus, shown only with all four operating inputs in
one view; actual is month-to-date. Unknown tax/debt/expense records are not
invented. See [WOW01](missions/WOW01_HOME_INSIGHTS.md).
