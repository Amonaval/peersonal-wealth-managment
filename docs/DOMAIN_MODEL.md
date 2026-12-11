# Domain Model

Source of truth for types: `packages/domain/src/entities.ts`. The table records current behavior.

## Common record metadata ✅
`id` (UUIDv7) · `version` (int, +1 per write) · `createdAt` · `updatedAt` · `deletedAt` (tombstone). Nothing is physically deleted by normal flows.

## Entities
| Entity | Purpose | Status |
|---|---|---|
| Profile | A person (self/spouse/child/parent/other) | Persisted and editable in Ownership |
| AssetClassDef | Extensible registry (key, parent, valuationMethod, countsTowardsNetWorth). Insurance cover is `countsTowardsNetWorth=false` | ✅ |
| Asset | Thing owned: class, liquidity, acquisition date/cost, tax class key, tags | ✅ |
| Valuation | Dated value of an asset with `kind` (market/estimated/manual/imported) and `source`. Current value = latest ≤ date | ✅ |
| Liability | Outstanding amount, kind, rate, as-of, source | ✅ |
| Ownership | Per (asset\|liability, profile): legal/economic/tax shares in bps; each role must total 10000 | Persisted and assignable in Ownership |
| Transaction | Append-only ledger entry: buy/sell/transfer/dividend/bonus/split/merger/rights/fee/contribution/withdrawal; signed amount; charges; `reversesId`; `importBatchId` | Legacy table retained in backups. Active ledger uses InvestmentEvent |
| ImportBatch | Provenance + idempotency (file hash, adapter+version, counts, log) | ✅ |
| Snapshot | Dated net worth, totals, per-class values, completeness | Persisted via one household capture per day |
| InvestmentAccount, Instrument, InvestmentEvent | Account, instrument and append-only activity | Persisted since v2 |
| InvestmentPrice, HoldingObservation, PortfolioLink | Manual marks, reconciliation and explicit valuation links | Persisted since v3 |
| CashFlowRecord, ProtectionPolicy | Actual/planned cash flow and policy register | Persisted since v4 |

## Proposed extensions (design intent)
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
- Household totals count each asset and liability once at its full recorded value. Individual views use each role’s basis-point allocation.
- Profile views exclude items with no ownership rows and list them as `unowned` (data-quality signal).
- Permissions (P3): per-profile visibility is a separate concept from ownership; a family dashboard shows only what each member has shared.

## Historical records
Valuations, snapshots, transactions and tombstones keep history. Selling an instrument closes its position but never deletes the instrument, its lots, or its performance history.

## Liquidity & valuation separation
Asset value (market/estimated/manual), investment cost, income generated, liability, and cash flow are distinct quantities and are stored/derived separately. Manual valuations always keep source + date.

## M02
InvestmentAccount references Profile; Instrument has a unique user key and optional ISIN; InvestmentEvent references both, uses account-scoped external ID and explicit sequence, and may reference destination account or voided event. FIFO lots and disposals are derived, not persisted. Legacy Transaction remains unchanged. Explicit M03 links replace the manual valuation while active.

## M03
InvestmentPrice references Instrument; HoldingObservation references account/instrument; PortfolioLink has unique assetId and unique account/instrument pair (including tombstones). Links retain manual asset identity and replace valuation at query time. Prices, observations and links are included in backup.

M07A contribution and link evidence are transient read models, not new persisted records. Source IDs refer to selected observations or synthetic ledger marks; snapshots retain their existing aggregate schema. Dexie and backup formats remain v4.

## D02A proposed (not persisted)
A bounded append-only movement explanation references two existing authoritative dated manual valuations; it is not a second balance ledger. Proposed v6 table, atomic transfer/reversal and migration gates are specified in [D02A](missions/D02A_MONEY_MOVEMENT_ARCHITECTURE.md). Current DB/backup schema remains v5.
