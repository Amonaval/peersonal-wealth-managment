# ADV01 — Effortless local maintenance and imports

Status: deferred opportunity; evidence and separate approval required. Read [roadmap](../ROADMAP.md) and
[delivery gates](../harness/DELIVERY_HARNESS.md) . No implementation authorization.

## Trigger
Observed manual update time or error materially prevents return; first optimize existing monthly sheet
and import tooling.
## Future options (separate decisions, not one build)
1. One redacted real CSV/XLSX/bank/broker/CAS sample adapter; local preview, field mapping, duplicate
   detection, balance reconciliation, review and atomic apply/undo. Never request credentials/OTPs or
   scrape accounts.
2. Statements PDF/OCR/UPI only upon format evidence, privacy and parser reliability; rough totals remain
   supported.
3. Actual transfers, investment cash movements and correction events: design
   [D02A](D02A_MONEY_MOVEMENT_ARCHITECTURE.md) remains frozen; read
   [depth backlog](../CONSUMER_DEPTH_ROADMAP.md) D02/D05 before proposing D02B/D02C/v6. One data
   authority, opening balances, idempotent legs, correction/reversal, ownership/dating, reconciliation
   and backup/migration proof. No synthetic trades or inferred investment returns.
4. Wealth attribution only with comparable flow/valuation evidence; own transfer not consumption,
   unresolved remainder labelled; no second register or silent carry-forward.
## Acceptance
Specific redacted/synthetic format roundtrip and duplicate retry; reject conflicts and malformed rows
atomically. Same asset not counted via aggregate and ledger. No external integration until proof/licence
and approval.
