# Domain Model

Source of truth for types: `packages/domain/src/entities.ts`. ✅ = implemented in M00, ⏳ = modelled in the schema/types only or planned.

## Common record metadata ✅
`id` (UUIDv7) · `version` (int, +1 per write) · `createdAt` · `updatedAt` · `deletedAt` (tombstone). Nothing is physically deleted by normal flows.

## Entities
| Entity | Purpose | Status |
|---|---|---|
| Profile | A person (self/spouse/child/parent/other) | ✅ table, ⏳ UI |
| AssetClassDef | Extensible registry (key, parent, valuationMethod, countsTowardsNetWorth). Insurance cover is `countsTowardsNetWorth=false` | ✅ |
| Asset | Thing owned: class, liquidity, acquisition date/cost, tax class key, tags | ✅ |
| Valuation | Dated value of an asset with `kind` (market/estimated/manual/imported) and `source`. Current value = latest ≤ date | ✅ |
| Liability | Outstanding amount, kind, rate, as-of, source | ✅ |
| Ownership | Per (asset\|liability, profile): legal/economic/tax shares in bps; each role must total 10000 | ✅ table + validator, ⏳ UI |
| Transaction | Append-only ledger entry: buy/sell/transfer/dividend/bonus/split/merger/rights/fee/contribution/withdrawal; signed amount; charges; `reversesId`; `importBatchId` | table ✅, ⏳ logic |
| ImportBatch | Provenance + idempotency (file hash, adapter+version, counts, log) | ✅ |
| Snapshot | Dated net worth, totals, per-class values, completeness | table ✅, ⏳ generator |
| Account, Instrument, TaxLot, CorporateAction, Discrepancy, CashFlow, Goal, GoalAllocation, JournalEntry, Household | Planned for P1/P2 (see below) | ⏳ |

## Planned entities (design intent)
- **Account**: broker/demat/MF folio/bank; belongs to a legal owner profile; holds transactions.
- **Instrument**: ISIN, type, classification (cap class, category) with provenance; separate from Asset so one instrument can be held across accounts.
- **TaxLot**: created by buys/bonus/split/transfer-in; consumed by sells with a recorded method (FIFO default, as per applicable rule); keeps acquisition date for holding period, original cost, and adjustments from corporate actions. Transfers move lots between accounts **preserving acquisition date and cost** (not sell+buy).
- **CorporateAction**: split/bonus/merger/demerger/rights/dividend with ratio and effective date; applied to lots deterministically and idempotently.
- **Discrepancy**: type, account, instrument, source, confidence, suggested resolution, status (open/accepted/resolved/ignored), resolution note.
- **Goal / GoalAllocation**: goal (amount in today's money, target date, inflation, priority, funding source); allocations are *fractions* of holdings so an investment cannot be double-counted across goals (Σ fractions per holding ≤ 1).
- **JournalEntry**: thesis/decision, assumptions, horizon, risks/invalidation conditions, review dates, later outcome.
- **Household**: groups profiles. A household view aggregates by economic share; it never grants access to another profile's private data.

## Ownership semantics
- *Legal owner*: title holder. *Economic owner*: beneficiary of returns. *Tax owner*: who reports income/gains (can differ, e.g. clubbing). Each is a separate share vector per subject.
- Household totals sum **economic** shares of items once (no double counting of jointly held items).
- Profile views exclude items with no ownership rows and list them as `unowned` (data-quality signal).
- Permissions (P3): per-profile visibility is a separate concept from ownership; a family dashboard shows only what each member has shared.

## Historical records
Valuations, snapshots, transactions and tombstones keep history. Selling an instrument closes its position but never deletes the instrument, its lots, or its performance history.

## Liquidity & valuation separation
Asset value (market/estimated/manual), investment cost, income generated, liability, and cash flow are distinct quantities and are stored/derived separately. Manual valuations always keep source + date.

## M02
InvestmentAccount references Profile; Instrument has unique user key/ISIN; InvestmentEvent references both, uses account-scoped external ID and explicit sequence, and may reference destination account or voided event. FIFO lots and disposals are derived, not persisted. Legacy Transaction remains unchanged. Manual assets remain independent pending M03 reconciliation.

## M03
InvestmentPrice references Instrument; HoldingObservation references account/instrument; PortfolioLink has unique assetId and unique account/instrument pair (including tombstones). Links retain manual asset identity and replace valuation at query time. Prices, observations and links are included in backup.
