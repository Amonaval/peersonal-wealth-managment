# Calculation Catalogue

Rules for every calculation: pure function in `packages/engine`; documented formula, inputs, units, rounding, edge cases, limitations; deterministic tests with **independently derived** reference values; version recorded here. Missing data is reported (completeness), never silently substituted. Historical tax calculations use the rule in force on the transaction date (via `reference-data` `resolveRule`), not today's.

Version: catalogue v1 (M00). Money is integer paise; ratios are fractions (0.12 = 12%).

## Implemented (M00)
| ID | Function | Formula / method | Rounding | Edge cases | Tests |
|---|---|---|---|---|---|
| C-NW-1 | `netWorth` | Σ latest valuation(≤date) of counted assets − Σ liabilities(asOf ≤ date); ownership scaling by bps share | per-item share rounded half away from zero, then summed | unvalued assets excluded + listed; stale (>90d) flagged; insurance cover excluded; unowned items listed in profile view | latest-valuation selection, future valuations ignored, ownership split, unowned, stale |
| C-AL-1 | `allocation` | class value / Σ values; optional roll-up of `a.b` to `a` | shares are floats (display) | Σ≤0 → shares 0 | sums to 1, roll-up |
| C-XIRR-1 | `xirr` | Solve Σ CF_i/(1+r)^((d_i−d_0)/365)=0 by bisection on (−0.999999, 1e6] | float, tol ~1e-12 | needs both signs; empty; order independent; flags multiple sign changes | closed-form 1-period (366 d & 365 d), loss, random SIP NPV≈0 |
| C-CAGR-1 | `cagr` | (end/start)^(1/years)−1 | float | start≤0 or years≤0 → null; end=0 → −1 | 2^(1/5)−1, edge cases |
| C-LOAN-1 | `loanAmortisation` | EMI = P·r/(1−(1+r)^−n), r = rate/12 (nominal monthly) via expm1/log1p | EMI & monthly interest to whole paise, half away from zero; last instalment absorbs residue | r=0; tiny r; final balance exactly 0 | ₹10L@12%/12m → EMI ₹88,848.79; property: Σprincipal=P, totals consistent |
| C-SIP-1 | `sipProjection` | FV = Σ c_k(1+i)^(n−k) (i = rate/12 nominal); step-up yearly; "start" = annuity-due | rounded once at end | n=0; zero rate | ₹10k/m@12%/12m → ₹1,26,825.03; due = ordinary×1.01 |

Limitations stated in code docs: pre-tax, constant returns, no inflation, nominal-rate convention (an effective-annual convention gives different numbers — always show which one is used).

## Planned (each needs a spec row + golden tests before implementation)
Tax lots & capital gains (FIFO by default with recorded method; holding-period thresholds from reference data); realised/unrealised P&L; dividend-adjusted total return; TWRR (sub-period linking with cash-flow dates); benchmark comparison (methodology doc: price vs total-return index, currency, rebalancing, date alignment); contribution vs appreciation attribution; fee drag; rental yield (gross/net), property IRR, cash-on-cash, break-even, buy-vs-rent; gold net return per form (making/wastage/GST/spread/storage/expense ratio/tracking difference/SGB interest/tax by dates); prepayment vs invest; inflation-adjusted FV; retirement corpus; withdrawal sustainability; Monte Carlo (seeded PRNG, documented return model, success rate reported as an estimate not a guarantee); goal funding; rebalancing drift (absolute & relative bands); wealth attribution.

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
