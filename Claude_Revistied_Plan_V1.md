# Personal Wealth OS — Product Plan v2 + M00 execution plan

## Context
`Final_Revised.md` asks for one consolidated, implementation-ready plan, the 12 docs it lists, and a start on M00 (foundations). It also asks for verified results, not assumed ones. Inspection findings:
- `D:\AI_1.0\Fin_Proj` contains only `Final_Revised.md`. It is greenfield with no conventions to follow.
- `D:\AI_1.0` is a git repo (branch `main`) whose tree shows the old health app as deleted. Fin_Proj sits inside it. **Decision:** `git init` a separate repo inside `Fin_Proj` so the product has clean history, and never touch the parent repo's state. No commits unless asked.
- Tooling: Node v26.9.0, npm 11.21, pnpm 12.21. **Decision:** pnpm workspaces. Verify that Vite, Vitest, Playwright and Dexie install on Node 26. If one fails, pin an LTS via `.nvmrc`/`engines` and record it in `DECISIONS.md`.

## Positioning (executive summary, to be restated on execution)
An India-first, local-first financial model of a household. Assets, liabilities, transactions, cash flow, goals and tax are tied together in one consistent, explainable model, with a ledger-grade investment record and a reconciliation engine. It is not a feature-count tracker, an advisory service or a broker.

**Key changes from v1**
1. Investment ledger plus reconciliation engine promoted to P0/P1 foundation (v1 had it at M5).
2. Import/export framework in P0 (JSON lossless backup, Excel human-readable, CSV adapters).
3. The 0–100 health score is replaced by independent dimensions (no aggregate by default).
4. Rebalancing is user-defined with 4 separate allocation scopes (no hardcoded 5/25).
5. Ownership model has four distinct roles: legal, economic, tax, household. Profiles are permissioned.
6. Wealth attribution (what caused net-worth change) and a decision/thesis journal.
7. Sync is not last-write-wins: event/version based with conflict detection. E2EE is advertised only with a recovery design.
8. Regulatory section rewritten: no claim that disclaimers or "no commissions" resolve obligations; legal review gates public launch.
9. Competitor claims are marked verified/unverified; the "no incumbent does this" claim is dropped.
10. No arbitrary timelines. Gamification and confetti are removed.

## Architecture decisions (final, recorded in DECISIONS.md)
| Area | Decision | Why / reversibility |
|---|---|---|
| Stack | React 18 + TS (strict) + Vite + vite-plugin-pwa | As preferred. Standard. |
| Monorepo | pnpm workspaces; packages: `domain`, `engine`, `reference-data`, `data` (Dexie), `io` (JSON/xlsx/csv), `importers`, `ui`; app `apps/web` | `domain` and `engine` have zero DOM/DB deps (enforced by lint rule + tsconfig `lib` without DOM). Merge `importers` into `io` if it stays thin. |
| State | Zustand for UI state only; Dexie `liveQuery` for persisted data | Avoids duplicate sources of truth |
| Storage | Dexie (IndexedDB), schema-versioned with migrations; `navigator.storage.persist()` requested; eviction warnings and backup nudges | Local DB is the source of truth |
| Money | Integer paise (`bigint`/branded number) for amounts; decimal strings in JSON; explicit rounding policy per calculation | Avoid float drift |
| Records | Stable UUIDv7 IDs, `version`, `createdAt/updatedAt`, tombstones (`deletedAt`). Transactions are append-only; corrections are reversing/adjusting entries | Auditability, sync-readiness |
| Charts | ECharts (tree-shaken); accessible fallbacks (tables) | Sankey, treemap and sunburst are needed |
| Excel | ExcelJS (lazy-loaded) for export; SheetJS-compatible read via ExcelJS. Decide in M00 after a spike | Keep the bundle small |
| Cloud/sync (P3) | Supabase Auth + Postgres RLS. Per-record version vectors, idempotent op-log, conflict detection with a user-mediated resolution UI. **E2EE deferred** until key creation, recovery (recovery key/passphrase) and device migration are designed; documented in the security doc | No cloud dependency for offline use |
| Tests | Vitest (unit, golden, property via fast-check), Playwright (offline e2e with the network disabled after install) | |
| AI | Not in M00. Any later use is opt-in per request, BYO key, with a disclosure of exactly what is sent | |

Reference-data items carry: rule ID, source URL, FY, effective-from/until, last-verified, schema version, superseded-by, provenance class (official / licensed / user / estimate). The M00 seed contains **structure plus clearly marked placeholder or unverified entries only**. I will not invent tax rates or limits; entries not verified against an official source are flagged `unverified`.

## Domain model highlights (full detail in DOMAIN_MODEL.md)
`Household → Profile(Person)`; `Ownership{assetId, profileId, legalShare, economicShare, taxShare}`; `Account` (broker/demat/folio/bank); `Instrument` (ISIN, type, classification); `Asset` (extensible via `AssetClassDef` with valuation-method plugin); `Valuation{value, source, asOf, kind: market|estimated|manual}`; `Liability`; `Transaction` (buy/sell/transfer-in/out/dividend/bonus/split/merger/rights/fee, charges, source, import batch ID); `TaxLot`; `CorporateAction`; `CashFlow`; `Goal` + `GoalAllocation` (fractional, non-double-counting); `Snapshot`; `Discrepancy`; `ImportBatch`; `JournalEntry` (thesis/decision with assumptions and review dates); `RuleRef` to reference data.

## Roadmap (P0–P3; no calendar estimates)
Each phase has objective, scope, dependencies, deliverables, acceptance, tests, limitations, and deferred items; the detail goes into ROADMAP.md.
- **P0 Foundations (M00):** monorepo, design-system tokens, domain types, engine skeleton with first golden-tested functions, Dexie schema v1 + migration runner, JSON backup/restore, Excel/CSV export-import framework with validation/preview/idempotency hooks, reference-data framework, PWA/offline shell, test infra.
- **P1 Usable wealth core:** onboarding + sample data, asset/liability registry, custom asset classes, net-worth dashboard, allocation, snapshots, manual transactions/valuations, basic expenses/cash flow, data-quality indicators, dimensioned health view.
- **P1/P2 Investment accuracy:** ledger, tax lots, corporate actions, transfer detection, first 1–2 importers (one equity tradebook CSV, one MF CAS-like CSV/XLSX; formats chosen only after inspecting real samples from the user), reconciliation engine and report, XIRR/CAGR/TWRR, benchmark methodology, exposure and attribution.
- **P2 Deep intelligence:** real estate (3 lenses and the buy-vs-rent / prepay-vs-invest scenarios), gold/precious metals, retirement instruments, protection, tax intelligence, goals, rebalancing, FIRE/phased retirement, decision simulator, wealth attribution, journal.
- **P3 Platform:** family collaboration/permissions, optional cloud sync, AI explanations, market data licensing, Account Aggregator (partner-based; I will describe the actual AA roles, FIP/FIU/TSP, accurately once researched, not guess), more importers, mobile, international.

## Competitor research (COMPETITOR_ANALYSIS.md)
List of 20 products in the brief. Use WebSearch/WebFetch (deferred tools, loaded at execution time) to verify current features/pricing. Anything I cannot verify is labelled "unverified / from memory". Conclude with borrow / don't copy / differentiate, with no MVP expansion.

## Execution sequence (after plan approval)
1. **Inspect/confirm:** done above; re-verify installs on Node 26.
2. **Docs (12 files in `Fin_Proj/docs/`):** PRODUCT_PLAN, ARCHITECTURE, DOMAIN_MODEL, CALCULATION_CATALOGUE, IMPORT_EXPORT_STRATEGY, REFERENCE_DATA_GOVERNANCE, SECURITY_PRIVACY_COMPLIANCE, COMPETITOR_ANALYSIS, ROADMAP, DECISIONS, missions/M00_FOUNDATIONS. Plan v2 content is folded into these (no separate competing PRD). Regulatory text is framed as boundaries and open questions for legal review, with no definitive conclusions.
3. **M00 implementation** (files under `Fin_Proj/`):
   - Root: `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, ESLint flat config (with import-boundary rules), Prettier, `.gitignore`, `.nvmrc`, `README.md`.
   - `packages/domain`: branded IDs, Money (paise), Profile/Ownership/Asset/AssetClassDef/Valuation/Liability/Transaction/TaxLot/Snapshot types.
   - `packages/engine`: `netWorth`, `allocation`, `xirr`, `cagr`, `loanAmortisation`, and `sipProjection` with doc-comment specs (formula/inputs/units/rounding/edge cases) and golden + property tests; results carry `confidence/completeness` flags.
   - `packages/reference-data`: schema (zod), loader, as-of resolver (picks the rule by transaction date and FY), staleness flags, placeholder seed.
   - `packages/data`: Dexie DB v1, migration runner and a migration test, repositories for assets/liabilities/valuations/ownership, tombstones and versioning, and a persist/eviction helper.
   - `packages/io`: JSON backup/restore (versioned envelope, checksum, migration on restore) and an Excel export/import sheet framework (README/version sheet, Assets, Liabilities, Valuations, Ownership). Import pipeline is parse → validate → diff preview → idempotent apply, with a CSV generic mapper and an import log. Round-trip tests for JSON and Excel independently.
   - `packages/ui` + `apps/web`: design tokens (white/soft-blue, light/dark), a few primitives, an INR lakh/crore formatter, a minimal app shell with an asset/liability add-list screen that proves the stack end to end, a PWA manifest + service worker, and an "export/restore backup" screen.
4. **Verify (actual output reported):** `pnpm install`, `typecheck`, `lint`, `test` (unit + integration + round-trips), `build`, and a Playwright offline test (load, go offline, add an asset, reload) if the browser install works. Failures are reported as they are.
5. **Report** with Completed / In progress / Deferred / Blocked / Tested-and-verified.

## Scope guards
No P1+ features in M00 beyond the thin proof screen. No invented rates, sources or integrations. No commits, no touching the parent repo, no external services.

## Verification (M00 exit criteria)
- Asset/liability create → persisted in Dexie → JSON export → wipe → restore = identical state.
- Excel export → import yields a diff preview with zero changes, and re-import is idempotent.
- Migration test v1→v1+ fixture passes; the engine golden tests pass (XIRR, loan amortisation against reference values computed independently).
- `build` succeeds and the app loads and works with the network disabled after the first load.
