# M06 — Retirement and phased financial independence
Status: two source batches; isolated calculation validation passed, full workspace/browser verification pending.

## Delivered
- M06A: pure annual paise model, stage transitions, separate accessible and locked corpus, explicit release, yearly income/spending/debt, contribution constraints, goals, reserve, funding shortfalls, minimum capital, sequence stress, seeded simulations, generic instrument accumulation.
- M06B: Mantine workspace with shared input preference, desktop sticky live metrics, editable stages/buckets/goals, explicit read-only recorded balance and current monthly budget prefill, detailed year table, ECharts cash needs and corpus, comparison pin, earliest funded final-stage age, selected shock, run-on-demand reproducible risk results and percentiles, scenario JSON export/import, instrument tab. Stale simulation hidden when assumptions change. Privacy masking disables navigation.
- No additional dependencies, database changes, portfolio writes or new statutory assumptions.

## Executed evidence
Exact staged retirement.ts blob 07f6e3368a272395711825126181c07ffb5e3f83 and money.ts blob 149e7ee8d81318fcc4373cc22189010a9d90b334 transferred to isolated local TS harness and verified using git blob hashes. Strict TypeScript compilation with noUncheckedIndexedAccess succeeded. Node assertion harness passed 14 test groups: exact depletion, persistent shortfalls, locked bridge, contributions, inflation, reserve, sequence, zero/nonzero-volatility reproducibility, validation, instrument basis, earliest transition and 1,030 backward/forward minimum-capital boundary combinations (30 fixed + 1,000 seeded), each checking target and one paise below where positive. An incorrect earliest-transition expectation was caught by harness and corrected: reserve can already be breached before any retirement transition. Repository Vitest regression cases mirror these checks; not executed via pnpm. Full repo lint/build/E2E, browser and actual charts not verified. M05 CI failed and previous lockfile remains outstanding. Runtime npm and Git DNS unavailable; no lockfile fabrication.

## Acceptance examples
- Start age 40, end age 43, ₹300 accessible, ₹100 annual expense, no returns/income/inflation: year-end corpus ₹200/₹100/₹0, funded, minimum starting ₹300. Reserve ₹20 -> minimum ₹320; original plan funds needs but breaches reserve at 42.
- ₹0 accessible, ₹300 locked until age 41, same needs: first shortfall age 40 even though later funded; minimum accessible ₹100.
- Start age 40, end age 45, zero starting assets, working income ₹200/year, expenses ₹100/year, final retired income zero, no growth: earliest funded final stage age 43. Reserve ₹200 makes none feasible because reserve fails at first working year.
- Instrument ₹100 existing, ₹100 annual contribution, 10% annual return, two years: ₹331 terminal, ₹200 contribution, ₹31 growth.
- Zero volatility simulation must match deterministic funding; same seed/inputs same outputs. Selected shock and late shock use same multiset of returns.
- Open planner with example, toggle input modes, copy selected recorded balances, verify no duplicate selection, change stage age and check live outputs, pin and compare, run simulation, change input and check stale result hidden, export/import scenario, check actual net worth unchanged and privacy navigation disabled.

## Limitations
Annual timing, deterministic inflation, one accessible return process, no multi-asset correlation, realistic tail calibration, mortality, tax rules, exact EPF/PPF/NPS/SSY limits or benefits, annuity conversion, multiple simultaneous locked contribution allocations, flexible spending guardrails, cash bucket withdrawal priority, or account-level withdrawal sequencing. Reserve assessed at checkpoints, not intra-year. Manual earmarking and release assumptions must be reviewed. Minimum target is exact modeled path, not a safe withdrawal recommendation. Scenario state not persisted in database; exported files unencrypted. Independent QA02 should validate entire M00–M06 including earlier import/lockfile/build and accessibility.


## QA02 follow-up

QA02 reran the 1,030 corpus boundaries and added a separate integer oracle over 512 phased cases. Corpus outputs now require a representable forward projection. [Evidence](../audits/QA02_ENGINEERING_AUDIT.md).
