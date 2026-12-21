# Wealth and portfolio

[wealthData and overview](../../apps/web/src/wealth.ts) assemble a consistent
Dexie read and hand dated observations to
[netWorth and allocation](../../packages/engine/src/networth.ts). Class ancestry
controls allocation and exclusions. Household totals count each item once.
Economic-profile amounts round per item. Missing and stale data are distinct.

The [registry](../../apps/web/src/screens/Registry.tsx) appends observations
and archives/restores records. Snapshot capture is day-unique and records
household figures, allocation and coverage. Liabilities have one current
dated balance. See [wealth browser tests](../../apps/web/e2e/wealth.spec.ts).

[appendInvestmentEvents](../../packages/data/src/investment.ts) checks identity
and replay in the write transaction. [FIFO replay](../../packages/engine/src/investment.ts)
retains basis and acquisition dates on transfers. Split quantities must be exact
at stored precision. Bonuses add zero-cost lots. Historical reads apply voids
from their effective date.

[Portfolio and reconciliation](../../packages/engine/src/portfolio.ts) combine
ledger, dated prices and statement observations. [XIRR](../../packages/engine/src/xirr.ts)
nets dates and withholds ambiguous results. [Linked valuations](../../apps/web/src/portfolio.ts)
replace a manual value. Unlinked positions stay out of household calculations.

See [golden portfolio example](../examples/portfolio-validation.md),
[M02](../missions/M02_INVESTMENT_LEDGER.md) and [M03](../missions/M03_PORTFOLIO_INTELLIGENCE.md).
Pending work includes historical link versions, cash balances, broker adapters,
benchmarks, look-through and verified tax policy. Preserve valuation provenance.

M07A: [netWorth](../../packages/engine/src/networth.ts) emits contribution evidence from its existing inclusion branches; [resolveWealthLinks](../../packages/engine/src/wealth-links.ts) preserves manual replacement and fails closed on conflicting active mappings. [WealthProvenance](../../apps/web/src/components/WealthProvenance.tsx) renders that read model from Overview, with whole-position reconciliation and separate profile contributions. See [M07A](../missions/M07A_FINANCIAL_PROVENANCE.md).

M07A review hardening: the calculation drawer distinguishes pre-acquisition observations and ledger-derived closed-position zero, provides same-class household overlap hints without automatic deductions, and inspects unlinked positions on demand when no links are active. Runtime verification remains pending; see the M07A mission record.

D01E reuses balance update transactions with explicit older-known same-value confirmation, retaining valuation kind. Monthly editor supports reconciled expense parts in place of an aggregate and uses registry create-only drawers. See [D01E](../missions/D01E_UX05_MONTHLY_REVIEW.md).

WOW01: [Home insights](../../apps/web/src/homeInsights.ts) is a pure
presentation selector over canonical counted balances and existing
cashFlowMonth aggregates. [Overview](../../apps/web/src/screens/Overview.tsx)
selects counted cash/bank lines marked liquid for planned-outgo coverage;
no actual-to-budget substitution or household-to-profile mixing. Missing,
stale and incomplete inputs can withhold the ratio. Home masking unmounts
all insights; no data writes or new financial authority.


## Investment metadata lifecycle (SJ10)
[Investment metadata workflows](../../packages/data/src/investment-metadata.ts)
reuse stable IDs and reviewed Repo transactions. A shared reference projection
reads all event, price, statement and link rows (including archived records and
transfer destinations); the editor and transaction use the same rule. Used
account owner/type and instrument key/ISIN/type are locked; only display fields
may change. Unused records may be archived/restored; unique keys remain
reserved. Recheck selected records in event/import, price and statement write
transactions; link workflow already reviews the full projection. No change to
replay, wealth formulas, storage schema or backup envelope.
