# M03 — Portfolio intelligence and reconciliation

Status: implemented subset; runtime validation and first comprehensive quality gate pending. One integrated mission commit.

## Delivered
- Dated manual prices with provenance; fixed precision market valuation, realised and unrealised book gains, dividends, standalone fees, lifetime total gain, household XIRR and dated cash-flow inspection.
- Price coverage, stale prices, opening-lot limitations and ambiguous XIRR flagged. Missing prices suppress full unrealised/total gain; stale or missing prices suppress XIRR.
- Instrument and instrument-type concentration on priced positions; position-level cost and price details.
- Independent broker closing quantity observations; discrepancy report calculated at each statement date. No invented causal diagnosis or automatic correction.
- Explicit one-to-one links from existing manual assets to ledger positions. Linked valuation replaces manual valuation, never adds another asset. Unlink restores manual source. Existing ownership and liquidity remain authoritative; user must confirm there is no overlapping manual aggregate asset. Missing linked values excluded with warnings; capture blocked on link errors.
- Dexie v3, v1/v2 JSON migration and structural/reference validation for new records. No new dependencies.
- Corrected all five M02 CI lint findings; deterministic FIFO ordering for transferred lots; correction cannot predate original event.

## Verification
M02 CI run 48531171820: frozen install and workspace typecheck passed; lint failed with five errors (unused type imports and inline import type annotations); subsequent checks skipped. Those errors were addressed here. New regression tests authored; no M03 runtime success claimed until CI results are available.

## Deferred
TWRR, benchmark comparisons, defensible CAGR for nontrivial cash flows, account-level XIRR with transfer valuation, sector/market-cap/MF look-through, cost-basis statement comparison, automated root-cause reconciliation, broker adapters, full backup replay and legacy business validation, price import and live data, historical link-version reconstruction, cash balances from sales, statutory tax calculations. Dashboard linking is explicit, not automatic portfolio consolidation. Existing M01/M02 gaps remain tracked. First Codex quality gate should validate M00–M03 before further major feature development.


## QA02 follow-up

QA02 exercised observed holdings, linked replacement and snapshot capture. Same-date cash flow now nets in paise before XIRR and ambiguous results are withheld. [Evidence](../audits/QA02_ENGINEERING_AUDIT.md).
