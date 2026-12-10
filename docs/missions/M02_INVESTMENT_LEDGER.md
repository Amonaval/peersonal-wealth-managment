# M02 — Investment ledger and import foundation

Status: implemented subset; runtime validation pending. Single mission commit.

## Delivered
- Dexie v2 adds investment accounts, instruments and append-only investment events. Original wealth registry and legacy transaction table untouched; v1 JSON backups migrate with empty new tables.
- Account ownership and instrument identity (user key or optional ISIN). Equity, ETF and MF supported.
- Fixed precision quantities (millionths), integer paise, FIFO open lots and disposal history; buy, sell, opening, dividend, fee, split, bonus, same-owner transfer and append-only void correction.
- Atomic append validates full replay, references and duplicate account-scoped external IDs. Same-day sequence is mandatory when events share a position/date. A correction is retroactive replay, not a cash reversal.
- Generic first-sheet CSV/XLSX mapping, preview and atomic apply for one selected account/instrument. Synthetic template, no broker branding or implied tested vendor format.
- UI account/instrument setup, event form, positions, disposal and event history; no automatic changes to manually recorded net worth.
- New tables included in JSON backup, structural and reference checks for investment records.

## Deferred
Actual broker-specific equity/MF adapters (need anonymised real sample formats), multi-instrument/account imports, automatic transfer matching, mergers/rights and cash-in-lieu, full tax rules (including grandfathering), market valuations, unrealised returns and wealth reconciliation M03. Excel wealth export does not include new ledger tables; JSON is lossless. No full event replay on backup restore yet; UI reports replay errors. No cross-owner transfer accounting. No automatic integration into net worth, preventing silent double counting.

## Validation
Regression cases written for FIFO, transfer, split, bonus, sold history, correction, duplicate event, backup migration and CSV parsing. Runtime gates not executed here; no passing build/test claim. M01 outstanding integrity/accessibility and runtime gates remain open.


## QA02 follow-up

QA02 exercised FIFO and append flows and validated ledger backups across versions. Stable IDs remain the duplicate boundary. Broker-specific and statutory features remain deferred. [Evidence](../audits/QA02_ENGINEERING_AUDIT.md).
