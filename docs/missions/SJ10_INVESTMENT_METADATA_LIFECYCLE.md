# SJ10 — Safely maintain investment accounts and instruments

Status: **G0–G4 completed with recorded verification limitations; G5 owner review pending** (2026-12-21). [Roadmap](../ROADMAP.md) · [delivery gates](../harness/DELIVERY_HARNESS.md).

- User job and evidence: founder requested edit/remove for all records and selected investment metadata as the second mission after SJ09. At 5d6b9a1, Investments shows add-only Investment accounts and Instruments lists; ledger event correction exists separately. Portfolio links replace manual valuations and are explicitly reversible. No direct participant timing or independent usability evidence (n=0).
- A record ID anchors all trades, FIFO lots, void corrections, transfers, statement observations and wealth links. Account owner controls same-owner transfers; instrument type controls exposure and link class. Instrument key is unique, including archived records; changing a used key/ISIN risks relabeling an unrelated position. A zero balance or void event is still history. The existing backup validates all references, not just current positions.
- Recommended minimal G1: in existing Investments lists, show Edit / Archive and optional Show archived / Restore, like Ownership. Always allow corrected account name/provider and instrument display name (stable ID); allow owner/account type and key/ISIN/instrument type edits only if the record has **no references**. Explicitly explain locked fields. Confirm archive; archive only never-referenced records and restore original ID. Keep all linked records, historical references, actual values, attribution and replay unchanged. Do not hide closed positions or permit cascade deletion. User can correct erroneous ledger events through existing void/correction flow.
- Alternatives: retain add-only (known friction); minimal identity-aware lifecycle (recommended); generic deletion or changing a used security/owner in place (reject: risks replay and tax attribution). Do not implement owner transfers or instrument remapping through metadata edits.
- Dependency contract: check all investment events, including voids, tombstones and transfer targets; account holding observations and portfolio links, instrument holding observations, price rows and portfolio links (all including tombstones). No schema/index migration; use existing indexes and scan non-indexed transfer target. Existing append/price/observation/link writes already validate active IDs atomically. Use reviewed full record / transaction over metadata and reference tables; check owner active on account edit/restore and rely on unique key index including tombstones. Account reference continues blocking profile archive per SJ09. Do not alter backup format or legacy restore. No financial formula, dependencies or architecture changes.
- Acceptance: add synthetic unused account/instrument, edit identity and display fields, reject blanks/duplicate key/invalid ISIN, cancel archive, archive/reload/restore same IDs. Rename referenced account/instrument, verify ledger and portfolio labels change but quantities, cost, P&L, net worth, source dates and linked history unchanged. Block archive and identity changes when referenced (including transfer target, voided or archived history, price-only instrument and archived links); verify stale review/concurrent writes rejected. Check active selectors across both existing screens and offline; complete JSON and Excel round-trip incl tombstones; mobile/desktop, masking, unit/type/lint/docs/full production browser checks.
- Stop: no account/instrument merging, security conversion, tax determination, broker connectivity, new data or migration, portfolio link redesign, main merge or deployment. Owner approved this named G1–G2 scope on December 21. Medium bounded implementation once approved; separate commit after SJ09. Next candidates SJ08 and RE02 remain conditional.


## Implementation checkpoint
Existing Investments cards now expose edit and confirmed archive, with optional
archived lists and restore. Locks use one transactionally reviewed reference
projection including every history row and transfer destination. For simplicity
the projection scans the existing four reference tables once (rather than
separate indexed checks plus a transfer-target scan); no schema/index change.
Instrument key remains the ISIN when supplied; legacy name-only corrections
retain stored identifiers. Archived legacy records with references cannot be
restored through unused-record maintenance. Reviewed metadata is also verified
at event/CSV, manual price and statement writes; existing link review remains.
No automatic reassignment, backend, engine, dependency or backup-format change.
See [guide](../USER_GUIDE.md#sj10--correct-or-safely-archive-investments) and
[status](../PROJECT_STATUS.md) for actual checks. User review of RE01/SJ09/SJ10
remains open; SJ08 and RE02 are future discovery candidates only.
