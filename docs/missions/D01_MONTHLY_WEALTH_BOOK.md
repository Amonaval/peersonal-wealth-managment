# D01 — Monthly Wealth Book

One sheet: current live row and latest saved capture per month; category or
account columns, individual loans in account view, totals and prior-month
difference, household cash flows, optional tax/loan-payment columns. Current
profile view uses current economic shares; new snapshots freeze account and
profile evidence. Old snapshots are not rewritten. Missing is not zero.
User can update current balances and quick household cash-flow totals in one
reviewed atomic write, or enter past month cash-flow totals separately. Actual
capture remains explicit and immutable, once per day. Unknown balances stay
unknown; current balances can be stale. No fictional history or returns.

Existing detailed income/expense screen remains the entry for categories.
Quick totals and detailed rows cannot coexist for the same month/kind;
archive the total before adding detail. Zero supported for quick summaries.
JSON backup validates optional captured evidence and rejects overlapping totals.
No schema-table change or new dependency. Older app versions may not accept
zero summary records. Profile historical views require new captures; historical
profile income/expenses not inferred. Raw change can reflect scope changes.
Linked balances remain read-only in quick edit. No new account entry inline,
historical balance backfill, true investment return attribution, or statements.

User local review and batched Codex verification pending. Targeted browser and
engine regressions authored, not run. Review snapshot backup roundtrip,
cross-tab conflicts, capture ownership, incomplete data, mobile sheet scroll,
exact paise and actual user effort before expanding.
