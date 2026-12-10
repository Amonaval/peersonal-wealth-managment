# Import / Export Strategy

## Two formats, two purposes
| | JSON backup | Excel (xlsx) | CSV |
|---|---|---|---|
| Purpose | Complete lossless system backup/restore, device move | Human-readable, editable, structured export & bulk edit | Generic import of one sheet; interchange |
| Content | All 9 tables incl. tombstones, versions, timestamps | README + Profiles, AssetClasses, Assets, Liabilities, Valuations, Ownerships (money in ₹, dates ISO, % as numbers) | Same headers as an Excel sheet; user columns remapped |
| Integrity | `schemaVersion`, SHA-256 checksum over canonical JSON, atomic replace | `templateVersion` on README; row-level validation | Row-level validation |
| Tests | create→restore equality, tamper/format/newer-version rejection, determinism | export→import no-op (idempotent), empty-DB reproduction, edit/conflict/invalid/new detection, non-WealthOS rejection | parser (quotes/CRLF/BOM/newlines), serialise→parse identity, mapping |

Excel is **not** lossless (timestamps/versions regenerate, null≈empty). Transactions, snapshots and import batches are only in JSON for now.

## Pipeline (implemented): parse → validate → preview → apply
1. **Parse** to rows of string cells (Excel dates → ISO; rich text/formula results flattened).
2. **Validate** per row via sheet spec: required fields, enums, amounts (max 2 dp), dates, percentages 0–100, **references** (assets→class keys, valuations→assets, ownerships→profiles; checked against existing + same-file ids), duplicate ids in a sheet.
3. **Diff preview** (nothing written): each row is `new | unchanged | changed | conflict | invalid` with row number and message.
   - *unchanged*: visible cells equal stored → re-import is a **no-op (idempotent)**.
   - *changed*: cells differ and `version` matches the stored version.
   - *conflict*: cells differ but `version` is stale → **not applied**; user must re-export (no silent last-write-wins).
   - blank `id` = new record.
4. **Apply** (single transaction): `new`/`changed` only; version+1; `deleted=Y` → tombstone. An `ImportBatch` stores adapter+version, file hash, counts and a log of rejected rows. `wasFileImported(hash)` warns on repeat files.

## Adapters (planned, P1/P2)
Adapter contract: `detect(file) → confidence`, `parse(file) → canonical rows (+ provenance)`, `version`, fixtures. Canonical output is **Transactions** for accounts/instruments, then the ledger engine builds lots. Plan:
1. Generic CSV/XLSX with a **mapping UI** (saved mappings per user).
2. One equity tradebook format and one MF statement format — **selected only after inspecting real sample files from the user** (formats change; we won't guess columns).
3. Later: more broker formats, CAS PDF (complex; deferred).
Each adapter ships with a versioned template, a sample file, and fixtures including malformed ones.

## Duplicate detection (investments, planned)
Natural key = (account, instrument, date, type, quantity, price, broker reference if present). Exact key matches across batches are flagged as duplicates (not silently dropped); near matches (same day/qty, differing price/time) are flagged for review. Import batch ID is stored on every transaction so a batch can be reviewed or reverted by reversing entries.

## Reconciliation (planned, P1/P2) — report schema
`Discrepancy{ type, accountId, instrumentId, source, expected, actual, delta, confidence (high/med/low + why), suggestedResolution, status }`.
Types: missing_transaction, duplicate_transaction, quantity_mismatch, corporate_action_gap, statement_vs_computed_holding, cost_basis_mismatch (broker vs app), unexplained_holding_change, stale_data, unmatched_transfer.
Method: rebuild holdings from the ledger at each statement date and compare with statement holdings; detect transfer pairs (out/in, same ISIN/qty within window) before flagging; check known corporate actions explain quantity changes. Users inspect, accept the suggestion (creates an adjusting entry), or mark ignored with a note. Nothing inconsistent is accepted silently.

## Recovery
Restore validates fully before touching data and replaces atomically. Regular-backup nudges; "last backup" recorded locally. Encrypted backups are planned (passphrase-based, WebCrypto AES-GCM); until then the UI warns that backups are plain text.

## M02 investment import
Independent first-sheet CSV/XLSX mapping with explicit account/instrument selection. Mandatory stable event IDs; duplicate IDs reject the entire append. Preview parses and replays, apply replays in a transaction. Synthetic example in docs/examples. JSON covers all new tables; legacy editable Excel export does not yet cover the ledger.

## M03 backup
v3 JSON includes prices, observations and links; v1/v2 migrate through sequential steps. Structural/reference validation for new records. No full replay validation yet; Excel registry export does not contain ledger, observations or links. Always use JSON for full backup.
