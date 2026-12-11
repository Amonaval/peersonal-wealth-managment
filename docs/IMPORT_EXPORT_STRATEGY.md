# Import and export

| Format | Purpose and coverage | Integrity |
| --- | --- | --- |
| JSON backup | All 18 schema-v5 tables, tombstones, timestamps and versions | SHA-256 over canonical tables, schema migrations, field/replay/reference validation and atomic overwrite |
| Excel workbook | Template v2 contains the full workspace, editable registry tabs and visible reports | Complete restore uses the JSON backup checks. Registry edits use row diff, version checks and projected references |
| Registry CSV | Programmatic import of one sheet via mapping | Sheet validation and the same row pipeline |
| Investment CSV/XLSX | Separate investment mapping UI for the first worksheet or CSV | Stable external IDs, explicit account and instrument, replay before append |
| Scenario JSON | Read-only scenario interchange, where a planner offers it | Module-format validation. Does not restore financial records |

Amounts in registry spreadsheets use rupees and dates use YYYY-MM-DD or Excel date
cells. Formula-like exported text remains text. Import editable cells as plain
values. Registry edits are an explicit import mode and regenerate metadata when creating new rows. Template v1 remains available through registry import.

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
replacing rows. The UI caps JSON restore files at 50 MiB. Excel template v2 contains the same checksummed envelope, with a download limited to sizes its reader accepts. Both formats preserve legacy observations without a known month for review. Backups are plaintext and
checksums detect corruption. There is no encryption/authentication envelope.

Mapped investment imports cover buy, sell, opening, dividend and fee. Record
transfers and corporate actions manually. Broker/CAS adapters, natural-key
duplicate suggestions across changed files, categorized discrepancy workflows
and automated cost-basis comparison remain future work.

See [codebase IO](codebase/04_IMPORT_EXPORT.md) for source paths and
[the workbook regression](../packages/io/src/qa02-integrity.test.ts) for fixtures.
