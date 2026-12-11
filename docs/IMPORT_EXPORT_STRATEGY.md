# Import and export

| Format | Purpose and coverage | Integrity |
| --- | --- | --- |
| JSON backup | All 18 schema-v5 tables, tombstones, timestamps and versions | SHA-256 over canonical tables, schema migrations, field/replay/reference validation and atomic overwrite |
| Excel registry | Editable registry tabs plus reference tabs for saved monthly balances, original snapshots and actual cash flow | Template v1, required headers, row diff, version checks and projected references |
| Registry CSV | Programmatic import of one sheet via mapping | Sheet validation and the same row pipeline |
| Investment CSV/XLSX | Separate investment mapping UI for the first worksheet or CSV | Stable external IDs, explicit account and instrument, replay before append |
| Scenario JSON | Read-only scenario interchange, where a planner offers it | Module-format validation. Does not restore financial records |

Amounts in registry spreadsheets use rupees and dates use YYYY-MM-DD or Excel date
cells. Formula-like exported text remains text. Import editable cells as plain
values. Excel is an editable subset and regenerates metadata when importing new rows.

## Registry review and apply

1. Parse and classify each row as new, unchanged, changed, invalid or conflict.
2. Check file hash, record versions and live references inside the apply transaction.
3. Apply new and changed rows. The import batch records skipped rows. Future files
   with changed bytes and rows that have no IDs can still create duplicates.
4. Validate the projected registry, ownership totals and link class invariants
   before commit. Omitted optional columns preserve stored values.

## File format limits

The shared workbook loader caps compressed input at 20 MiB, archive entries at
1,000, each decompressed part at 24 MiB and total decompressed data at 64 MiB.
The compatibility retry handles selected root-prefixed SpreadsheetML parts and
preserves relationships. The original reported user workbooks are outside Git.
See [QA01](missions/QA01_FOUNDATION_HARDENING.md) and [QA02](audits/QA02_ENGINEERING_AUDIT.md).

## Recovery and adapter scope

JSON restore checks v1–v5 backups and compares the reviewed local state before
replacing rows. The UI caps restore files at 50 MiB. Backups are plaintext and
checksums detect corruption. There is no encryption/authentication envelope.

Mapped investment imports cover buy, sell, opening, dividend and fee. Record
transfers and corporate actions manually. Broker/CAS adapters, natural-key
duplicate suggestions across changed files, categorized discrepancy workflows
and automated cost-basis comparison remain future work.

See [codebase IO](codebase/04_IMPORT_EXPORT.md) for source paths and
[the workbook regression](../packages/io/src/qa02-integrity.test.ts) for fixtures.
