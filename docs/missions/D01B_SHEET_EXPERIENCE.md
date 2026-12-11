# D01B — Effortless spreadsheet experience

Core delivered in source: inline edits with double-click/pencil/touch,
Enter/Tab/Escape, rectangular TSV paste (1,000 cells max), draft totals and
consolidated review/save, month/account orientations, selectable columns,
add missing past month, household historical correction. Current account
edits reuse balanceUpdates and cash flow uses monthlyBook. Past balances
are independent reported monthly observations (schema v5); append revisions,
never rewrite captured history or current ledger. Category/total loan overrides
replace component sums; account cells underneath are unavailable, not counted
again. Historical profile captures unchanged; no inferred family shares.
Current category aggregates and linked positions remain read-only. Existing
quick-update form and registry/detailed-expense navigation retained.

Pending: direct in-sheet account creation and expense category refinement;
user local review and consolidated verification, including migration/backup,
atomic rollback, exact amounts, keyboard/touch and paste interaction.
No runtime checks executed. D01C charts should use the same historical projection.
No new chart/grid dependency. Historical entries are month-level reported amounts,
not proven month-end marks or investment returns. No edit-history UI yet.

QA03 exercised mixed past/current saves, mouse, keyboard and touch, revision
chains, stale cross-tab edits, a real Chromium v4 upgrade and an all-table v5
restore. App navigation now warns before abandoning drafts. Historical account
corrections retain the capture’s class, and account-mode copying leaves loan
subtotals derived. Preference retention and per-balance copy selection remain
open. See the [QA03 review](../reviews/QA03_CONSOLIDATED_REVIEW.md).
