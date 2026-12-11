# Architecture

## Stack (decided; see DECISIONS.md)
React 18 + TypeScript (strict) + Vite + vite-plugin-pwa · Dexie (IndexedDB) · pure TS engine · ExcelJS (lazy-loaded) · zod · Vitest + fast-check · Playwright (bundled Chromium by default) · pnpm workspaces. Mantine, ECharts and Lucide are in use. Zustand is deferred: Dexie `liveQuery` covers persisted state and local `useState` covers UI state; add Zustand when cross-screen UI state appears.

## Packages and dependency direction
```
domain  ← engine
reference-data (standalone, Zod)
domain ← data (Dexie) ← io (ExcelJS, JSZip, Zod) ← apps/web
engine ← io
domain, ui ← apps/web ; engine, reference-data ← apps/web
```
| Package | Responsibility | Must NOT import |
|---|---|---|
| `domain` | Types, Money (integer paise), INR formatting, UUIDv7, ownership validation, built-in classes | any workspace pkg, DOM, DB |
| `engine` | Pure calculations (net worth, allocation, XIRR, CAGR, loan, SIP; more per CALCULATION_CATALOGUE) | DB, DOM, UI, I/O |
| `reference-data` | Versioned rule schema, as-of resolver, validation, seed | DB, UI |
| `data` | Dexie schema/migrations, generic `Repo` (versioning, tombstones, conflict detection), seeding, storage persistence | UI |
| `io` | JSON backup/restore, Excel/CSV sheets, import pipeline (preview/apply), hashing | UI |
| `ui` | Tokens (CSS), small React primitives | data, io |
| `apps/web` | Screens, PWA shell, wiring | — |

Enforced by ESLint `no-restricted-imports` (pure packages) and tsconfig `lib` without DOM for `domain`/`engine`/`reference-data`. `importers` are folded into `io` until real adapters justify a package.

## Data model essentials
- **Money** = integer paise (branded number); rounding half away from zero, only at conversion boundaries; JSON stores integers.
- **Records** carry UUIDv7 `id`, `version`, `createdAt/updatedAt`, `deletedAt` tombstone. Legacy Transaction rows are retained. The investment ledger appends InvestmentEvent rows, including explicit void events.
- **Valuation** is separate from **Asset** (value history with `kind` + `source` + `asOf`); asset current value is derived, never stored.
- **Ownership** has distinct legal / economic / tax shares in basis points.

## Offline-first
Local IndexedDB is the **single source of truth**. The app shell is precached by a Workbox service worker (`generateSW`, user-triggered reload when an update is waiting). No runtime network dependency. E2E test disables the network after install and verifies add/reload persistence. `navigator.storage.persist()` is requested; eviction/"clear site data" remains possible → backup nudges (`backupNudge`) and prominent backup UI.

## Sync model (P3, designed now so the schema does not need rewriting)
- Not last-write-wins. Each record has `version`; writes use optimistic concurrency (`ConflictError` locally today).
- Future: append-only **op-log** of idempotent operations (op id = UUIDv7, `recordId`, `baseVersion`, patch). Server (Supabase Postgres + RLS) stores ops; clients pull ops since a cursor.
- Conflict = two ops with the same `baseVersion` on a record → surfaced to the user with both values; user picks/merges; resolution is itself an op. Tombstones propagate deletes; transactions never merge silently.
- Idempotency: ops are deduplicated by op id; re-sent batches are safe.
- **E2EE is NOT offered until** key creation (user passphrase → KDF → data key), storage (wrapped key on device), **recovery** (recovery key shown once + optional passphrase re-derivation), device migration (re-wrap on new device), and the consequence of key loss (data unrecoverable) are designed, tested and explained in the UI. Until then cloud data is encrypted at rest/in transit by the provider only, and this is stated plainly.

## Backups and migrations
- Dexie schema versions + `DB_SCHEMA_VERSION`. JSON backup envelope has its own `schemaVersion` and a registry `BACKUP_MIGRATIONS[from]` upgrading tables to `from+1`; restore refuses newer versions and verifies a SHA-256 checksum before writing; restore is one atomic transaction.
- Excel is a convenience format with `templateVersion`; not lossless.

## Security architecture (summary; details in SECURITY_PRIVACY_COMPLIANCE.md)
No third-party runtime scripts, analytics or client secrets. Dependency audit runs in CI. Deployment CSP/security headers and cloud access boundaries remain future work.

## Extensibility
- Asset classes are **data** (`AssetClassDef`) with a `valuationMethod`; new classes need no new screens to be recorded.
- Engine functions are pure and versioned in the catalogue; new return formulas are added per valuation method.
- Importers are adapters producing rows for the shared validate → preview → apply pipeline.
- Reference data is JSON with effective dating; annual budget changes are data edits.

## Current gaps
The production preview is static. Deployment security headers, encrypted backups and cloud permissions remain deferred. Large on-demand chart and IO bundles are still precached. See [QA02](audits/QA02_ENGINEERING_AUDIT.md) for measured sizes and scope.

## M02 schema v2
Dexie v2 adds investmentAccounts, instruments, investmentEvents with unique account/externalId compound index. No destructive migration. v1 JSON backup upgrade adds empty tables. Ledger calculation is pure engine; data append accepts validator callback to preserve dependency direction.

## M03 schema v3
Adds investmentPrices, holdingObservations, portfolioLinks. Non-destructive migration; v2 backup migration adds empty tables. Portfolio analysis pure engine; web derives linked valuations inside wealth read transaction; snapshot capture reads the same tables. Link lifecycle reserves original pair to prevent accidental reassignment.

## M05 additive schema v4
Dexie v4 adds cashFlowRecords (id,date,mode,kind) and protectionPolicies (id,kind,endDate), without rewriting prior tables. Both included in BACKUP_TABLES and JSON migration v3→v4, shape and business validation before restore. Scenario control preference is nonfinancial localStorage; actual vs plan records are distinct and do not feed net-worth computation automatically.

## M07A read model
Pure netWorth emits contribution evidence alongside totals. Pure resolveWealthLinks supplies effective marks and replacement evidence to the existing web overview composition. Snapshot and scenario consumers keep the same calculation path; the Overview drawer does not independently sum balances.

## D01B — Schema v5 historical sheet observations
`monthlyObservations` stores append-only user-reported household month/subject
balances and a supersedesId chain. Independent of current registry valuations,
liabilities and portfolio ledger. Original snapshots are immutable. Category
and total-debt overrides replace component sums; individual account display is
suppressed when an override is authoritative. Backup v4→v5 adds an empty table;
backup validation verifies unique roots, links, shape and acyclic chains. Old
applications cannot restore v5 backups. Profile captures remain original;
reported household history is never distributed using current ownership.
