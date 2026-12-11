# Import and export

[Backup screen](../../apps/web/src/screens/Backup.tsx) lazy-loads IO.
[Backup functions](../../packages/io/src/backup.ts) read and replace every
financial table. Restore verifies the checksum, migrates v1–v4 envelopes to
v5 and validates every table before writing. V5 includes historical revisions,
frozen profile snapshots and explicitly recorded zero summaries. Backup restore is atomic and the UI checks the local review baseline.
Backups contain plaintext personal data.

[Excel](../../packages/io/src/excel.ts) expects README template version 1
and recognized registry sheets. [Sheet schemas](../../packages/io/src/sheets.ts)
own required headers and conversions. [Workbook loader](../../packages/io/src/workbook.ts)
checks compressed and streamed expanded sizes before ExcelJS and QA01's prefix
retry. Registry export writes formula-like text as text.

[Registry pipeline](../../packages/io/src/pipeline.ts) distinguishes new, changed,
unchanged, conflict and invalid. Hash and version checks protect the write.
Omitted optional fields are retained. References and ownership are checked
against the transaction's projected state.

[Investment imports](../../packages/io/src/investment.ts) map CSV/first XLSX
sheet fields and hand them to event replay. Registry workbooks include reference
tabs for saved monthly balances, original wealth snapshots and actual cash flow.
Entries with missing or unusable dates go to the Rows to review tab with their
stored amounts. Some early Monthly Wealth Book builds saved observations without
a reporting month. Export keeps those amounts available and leaves the month unknown.
Excel import skips the reference tabs and reuses identical built-in categories
by key when IDs differ. JSON restores planning, snapshots, ledger and historical records.

See [strategy](../IMPORT_EXPORT_STRATEGY.md), [QA01](../missions/QA01_FOUNDATION_HARDENING.md)
and [QA02 integrity tests](../../packages/io/src/qa02-integrity.test.ts).
The [QA03 review](../reviews/QA03_CONSOLIDATED_REVIEW.md) records native v4
upgrade, all-table v5 round-trip and rollback evidence. Extend adapters with synthetic fixtures. Keep size limits and transaction
revalidation intact. Original user workbooks are outside the repository.
