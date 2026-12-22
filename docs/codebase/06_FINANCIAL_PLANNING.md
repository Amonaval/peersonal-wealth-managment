# Financial planning

[Financial planning screen](../../apps/web/src/screens/FinancialPlanning.tsx)
routes actual, budget and policy records through
[v4 repositories](../../packages/data/src/repos.ts).
[Planning engine](../../packages/engine/src/planning.ts) keeps projections pure.

- cashFlowMonth/cashFlowHistory distinguish dated actuals from recurring plans
  with inclusive end month. Transfers have no net cash effect. Operating
  surplus precedes investments and withdrawals. Debt service enters essential outgo.
- estimateIncomeTax applies user-entered marginal bands, surcharge on base
  tax and cess on tax plus surcharge, then subtracts prepaid tax.
- validatePolicy/protectionNeeds support policy dates and independent life,
  health and reserve gaps. Premium and cover post no automatic financial records.
- SIM01 local Settings hierarchy controls optional tax, reserve and protection estimates; policy register and cash flow remain accessible with all flags off.
- FIN03 Resilience (Protection tab; Home direct intent) reads canonical valued lines and cashFlowMonth. Explicit copy or manual input feeds the pure reserveScenario; protectionNeeds shares its reserve math. No persisted scenario or data mutations.
- FIRE can copy explicit planned amounts. Budget completeness and gross/net
  assumptions still require user review.

JSON retains planning records and tombstones. Excel registry files omit them.
See [M05](../missions/M05_FINANCIAL_PLANNING.md),
[planning tests](../../packages/engine/src/planning.test.ts) and
[backup tests](../../packages/io/src/m05.test.ts). Preserve provenance and avoid
duplicating actuals as automation progresses. Statutory inputs need
[reference-data governance](../REFERENCE_DATA_GOVERNANCE.md).
