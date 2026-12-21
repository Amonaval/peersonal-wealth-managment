# Swadhan codebase

Swadhan (formerly Wealth OS) is an India-first personal and household wealth tracker. The browser
owns the financial records. The app combines the wealth registry, an investment
ledger and read-only scenario planners. INR is the supported currency.

## Start here

- [Consumer-first direction](docs/CONSUMER_FIRST.md) governs active UX and scope.
- [Historical product plan](docs/PRODUCT_PLAN.md) retains the original catalogue.
- [Status](docs/PROJECT_STATUS.md) distinguishes delivered and deferred scope.
- [QA02 audit](docs/audits/QA02_ENGINEERING_AUDIT.md) records executed evidence and risks.
- [QA03 consolidated review](docs/reviews/QA03_CONSOLIDATED_REVIEW.md) records branch, migration, financial and browser evidence.
- [Swadhan integrity review](docs/reviews/SWADHAN_INTEGRITY_VERIFICATION.md) records the nine mission commits, financial and encryption findings, and release gates.
- [Engineering instructions](AGENTS.md) define mission and knowledge-sync requirements.
- Read the linked subsystem guide and inspect its source before editing.

## Delivered scope

| Mission | Implementation |
| --- | --- |
| M00 | Offline shell, INR domain model, record persistence, backup and registry import |
| M01 | Registry, dated valuations, household and economic ownership, custom classes, manual snapshots |
| M02 | Account and instrument registry, FIFO events, mapped CSV/XLSX, transfers and corrections |
| M03 | Dated prices, position valuations, XIRR eligibility, reconciliation and explicit wealth links |
| UX01 | Mantine shell, Lucide navigation, appearance, ECharts and registry drawers |
| QA01 | SpreadsheetML compatibility, stale import guards, ledger restore replay and valuation corrections |
| M04 | Equal-budget property/loan scenarios, gold/silver comparisons and fixed deposits |
| M05 | Actual cash flow, monthly plans, custom marginal tax, policies and protection estimates |
| M06 | Phased FIRE, deferred capital, obligations, reserves, corpus inversion, stress and seeded risk |
| QA02 | Dependency, runtime, financial, persistence, import, browser and documentation audit |
| M07A | Contribution evidence, explicit link reconciliation and Overview calculation drawer |
| UX02A/B | Focused onboarding and consumer home; CI verified |
| UX02C | Direct grouped navigation and interactive allocation explorer, exercised in Chromium |
| UX03 | Accordion navigation, reviewed balance updates and restricted same-class aggregate split, exercised in Chromium |
| UX04 | Question-led FD and prepayment, exercised in Chromium |
| D01/B/C | Monthly book, isolated historical revisions and linked trends, exercised with v5 migration and restore coverage |
| BRAND01 / SEC01A/B/B2 | Swadhan branding, transaction-level range checks, reviewed record state, overlap prompts and comparable recorded-account coverage |
| D01D / D01E / UX05 | Saved sheet layout, selective copy and draft undo, dated balance confirmation and atomic expense breakdown |
| DEP01 / REL01 / SEC02 | Preview hosting policy, build identity, PWA update prompt and optional encrypted complete backups |
| SJ01 / SJ04 / SJ03 | State-aware Welcome, optional starting budget continuity, reviewed reset and context-prioritized Home |

[D02A](docs/missions/D02A_MONEY_MOVEMENT_ARCHITECTURE.md) is the reviewed design proposal for money movements. The runtime database remains at v5.

See the [roadmap](docs/ROADMAP.md) for active UX priorities and frozen opportunities. Market
feeds, cloud sync and comprehensive statutory data are deferred.

## Stack

- pnpm workspace with Node 26 in CI. The exact pnpm pin and minimum Node version are in [package.json](package.json).
- React 18 and strict TypeScript, bundled by Vite.
- Mantine theme and controls, Lucide navigation icons and on-demand ECharts canvas.
- Dexie and Dexie React hooks for browser persistence and reactive reads.
- Workbox service worker with app shell precache and user-triggered application updates.
- ExcelJS, JSZip and Zod for local files and validation.
- Vitest, fast-check, fake-indexeddb and Playwright for test execution.

## Package boundaries

| Package | Responsibility and direction |
| --- | --- |
| [domain](packages/domain/src/index.ts) | Record types, paise, unit scale, dates, ownership and built-in classes. No workspace dependencies |
| [engine](packages/engine/src/index.ts) | Pure domain calculations. Depends on domain |
| [data](packages/data/src/index.ts) | Dexie schema, repositories, append transactions, seed and storage. Depends on domain |
| [io](packages/io/src/index.ts) | File parsing, import preview and restore. Uses domain, data and the pure engine |
| [reference-data](packages/reference-data/src/index.ts) | Standalone rules, provenance and as-of ruleset resolution |
| [ui](packages/ui/src/index.tsx) | React primitives, money formatting and masking context. Uses domain |
| [web](apps/web/src/main.tsx) | App startup, composition and feature orchestration |

Workspace packages expose source entry points. TypeScript project configuration
and [ESLint](eslint.config.js) enforce strict types and selected pure imports.

## Runtime entry points

- [main.tsx](apps/web/src/main.tsx) initializes the local database and mounts Mantine.
- [App.tsx](apps/web/src/App.tsx) gates first run and reversible Welcome (top brand button, sample return); owns Home / My Money / Explore / More, contextual destinations (cash-flow Budget/Actual intents normalize to the same screen with one workspace-owned view/month context; generic entries retain selection), lazy screens, appearance and masking.
- [Overview.tsx](apps/web/src/screens/Overview.tsx) assembles the consumer home from counted wealth, recorded cash flow and real snapshots; [homeInsights.ts](apps/web/src/homeInsights.ts) derives one next action with no persisted workflow state. Masked home unmounts financial content.
- [FirstValue.tsx](apps/web/src/screens/FirstValue.tsx) is the focused onboarding screen and read-only state-aware Welcome; [firstRun.ts](apps/web/src/firstRun.ts) checks workspace emptiness and saves confirmed starting balances and optional monthly budget totals atomically.
- [AppUpdate.tsx](apps/web/src/components/AppUpdate.tsx) offers to apply a waiting worker.
- [db.ts](apps/web/src/db.ts) creates and seeds the singleton database; owner-confirmed personal reset atomically clears all tables and reseeds defaults.
- [wealth.ts](apps/web/src/wealth.ts) assembles projections, shares recorded overview status between Home and Welcome, and captures snapshots.
- [portfolio.ts](apps/web/src/portfolio.ts) derives linked valuations.
- [screens](apps/web/src/screens) contains the main user workflows.
- [ScenarioControls.tsx](apps/web/src/components/ScenarioControls.tsx) owns persisted input preferences.
- [vite.config.ts](apps/web/vite.config.ts) configures the manifest and Workbox precache.

## Database and migration

- Database name is wealth-os. Current Dexie schema version is 5.
- V1 introduced profiles, asset classes, registry, valuations, ownership, legacy transactions, import batches and snapshots.
- V2 added accounts, instruments and investment events.
- V3 added observed prices, statement holdings and explicit portfolio links.
- V4 added cash-flow records and protection policies.
- V5 added monthly observations indexed by month and by month plus subject. Historical corrections append revisions.
- [Schema declarations](packages/data/src/db.ts) and [backup table types](packages/domain/src/entities.ts) are canonical.
- [Repo](packages/data/src/repo.ts) increments versions and preserves tombstones.
- Existing-record updates compare the observed version inside the write transaction. Reviewed registry and planning edits also compare complete record contents.
- JSON and Excel template v2 retain IDs, timestamps, versions, history and tombstones. Complete restore validates and replaces atomically.
- Encrypted `.swadhan` files authenticate and wrap the same complete JSON. The passphrase and derived key are transient.
- Excel registry edits use the row preview pipeline. Investment CSV/XLSX imports route to a separate event ledger.
- Settings and exported scenarios have a lifecycle independent of persisted financial records.

## Financial invariants

- Persist safe integer paise and round half away from zero at documented boundaries.
- Investments use integer millionths. Transfers preserve acquisition dates and cost basis.
- Event replay orders by date, sequence and ID and rejects unavailable units.
- Keep missing and stale values visible. Acquisition cost provides no fallback price.
- Household wealth counts each asset and debt once. Profile views allocate explicit shares.
- Ownership identity includes subject type, subject ID and profile ID.
- Insurance cover is excluded from wealth. Allocation follows class ancestry.
- Asset valuations retain past observations. Liability history relies on captures.
- Active portfolio links replace manual values. Unlinked positions stay outside household totals.
- The range guard checks counted household totals today and at future booked changes. A failure rolls back the write that invoked it.
- A day-unique snapshot preserves one consistent household projection and its coverage.
- Separate cash-flow plans and actuals. Internal transfers create no net expense or income.
- Monthly expense detail replaces its reviewed aggregate in one transaction. Categories require positive amounts. A monthly summary can record a known zero.
- Scenario values and custom taxes do not mutate actual records.
- FIRE funds annual needs before investment returns and retains every funding gap.
- FIRE locked balances release at the specified age. End age is exclusive.
- Minimum FIRE corpus covers a fixed path and optional reserve checkpoints.
- Seeded simulation reports model frequency for the entered assumptions.

## Cross-module flows

1. Registry → dated valuations → wealth projection → allocation and snapshots.
2. Ledger → FIFO positions + dated prices → portfolio analysis.
3. Explicit portfolio link → derived valuation → wealth projection.
4. Selected records/monthly plans → copied assumptions → M04/M05/M06 read-only calculators.
5. Registry workbook → row preview → version and reference checks in a write.
6. Investment file → mapping → candidate replay → append transaction and duplicate recheck.
7. JSON backup → checksum → version migration → business validation → atomic replacement.

## Read deeper

| Guide | Scope |
| --- | --- |
| [01 Platform architecture](docs/codebase/01_PLATFORM_ARCHITECTURE.md) | Startup, boundaries and offline |
| [02 Domain and data](docs/codebase/02_DOMAIN_AND_DATA.md) | Domain, repositories and migrations |
| [03 Wealth and portfolio](docs/codebase/03_WEALTH_AND_PORTFOLIO.md) | Ownership, valuation, XIRR and links |
| [04 Import and export](docs/codebase/04_IMPORT_EXPORT.md) | JSON, Excel, CSV and size budgets |
| [05 Asset intelligence](docs/codebase/05_ASSET_INTELLIGENCE.md) | Property, loans, metals and deposits |
| [06 Financial planning](docs/codebase/06_FINANCIAL_PLANNING.md) | Cash flow, tax and protection |
| [07 Retirement and FIRE](docs/codebase/07_RETIREMENT_AND_FIRE.md) | Annual cash flow, corpus and risk |
| [08 UI design system](docs/codebase/08_UI_DESIGN_SYSTEM.md) | Mantine, ECharts and accessibility |
| [09 Testing and quality](docs/codebase/09_TESTING_AND_QUALITY.md) | Runtime gates, fixtures and coverage |
| [10 Extension playbook](docs/codebase/10_EXTENSION_PLAYBOOK.md) | How to start and close a mission |

## Start and verify

    pnpm install --frozen-lockfile
    pnpm dev
    pnpm typecheck
    pnpm lint
    pnpm test
    pnpm build
    pnpm exec playwright install chromium
    pnpm test:e2e
    pnpm audit --audit-level high
    pnpm docs:check

Use Node 26 to match [CI](.github/workflows/quality.yml). Playwright starts
production preview on port 4173 and defaults to bundled Chromium. PW_CHANNEL
can select installed Edge. Regenerate the lockfile when manifests or overrides change.

## Next mission

Check remote HEAD and local edits. Read the affected guide, the
[calculation catalogue](docs/CALCULATION_CATALOGUE.md) and the
[decision log](docs/DECISIONS.md). Use synthetic data and test the normal entry
point. Follow the [knowledge-sync checklist](docs/codebase/10_EXTENSION_PLAYBOOK.md).
See [QA02 evidence](docs/audits/QA02_ENGINEERING_AUDIT.md) before claiming verification.

M07A review hardening: the calculation drawer distinguishes pre-acquisition observations and ledger-derived closed-position zero, provides same-class household overlap hints without automatic deductions, and inspects unlinked positions on demand when no links are active. Runtime verification remains pending; see the M07A mission record.

UX02C entry points: [allocation hierarchy](apps/web/src/allocationTree.ts),
[allocation explorer](apps/web/src/components/AllocationExplorer.tsx), and
[App shell](apps/web/src/App.tsx). UI grouping uses counted lines, not another
financial calculation. See [mission](docs/missions/UX02C_VISUAL_WEALTH.md).

UX03: [QuickBalances](apps/web/src/components/QuickBalances.tsx) is shared by
Home and registry; [balanceUpdates](apps/web/src/balanceUpdates.ts) validates
review baselines and writes atomically through existing repositories. See
[mission](docs/missions/UX03_EFFORTLESS_BALANCES.md).

UX04: App passes initial scenario into AssetIntelligence. FD and prepayment
reuse existing engines and ScenarioValue inputs, with extra assumptions and
charts disclosed on demand. Tabs mount on first selection and retain state
within a visit; leaving the lab discards temporary drafts unless exported.

D01: [MonthlyBook](apps/web/src/screens/MonthlyBook.tsx) and [monthlyBook](apps/web/src/monthlyBook.ts) combine existing balances and cash flows. Snapshot.details is optional frozen account/profile evidence captured in wealth.ts and validated by backup.ts; no new table. Monthly summary cash flows use source `monthly wealth book`, explicit zero allowed, overlapping detail rejected. Existing backups without details remain readable; do not assume old application versions understand new zero summaries.

SJ08: Home's `monthly_review` navigation intent opens the existing MonthlyBook editor; direct sheet entry remains unchanged. The editor prepares the same atomic balance/actual-flow transaction and shows only reviewed changes. The summary reads the month-oriented grid's net and comparable-change cells, labels unsaved projections, and retains explicit snapshot capture.

D01B: [SheetGrid](apps/web/src/components/SheetGrid.tsx) renders the shared cell model in either orientation; [sheetModel](apps/web/src/sheetModel.ts) handles historical overlays, paste validation and atomic multi-month writes. DB v5 monthlyObservations is append-only and included in JSON backup; historical overlays never alter live balances or original captures. D01C should reuse historicalView and current canonical overview. See [mission](docs/missions/D01B_SHEET_EXPERIENCE.md).

D01B persistence repair: SheetGrid exposes flush/cancel; MonthlyBook flushes active input before review, and saveSheet returns a verified read-back from inside the atomic transaction. A generation-tagged live query avoids reverting to stale pre-save data. D01C SheetTrends reads the same month-oriented GridRow matrix before transpose; missing periods remain gaps and chart point IDs identify sheet months.

Sheet follow-up: `sheetCopy.ts` plans same-key balance copies from the month-oriented matrix; the screen protects staged target cells. `saveSheet` verifies direct table values before commit, independent of display projection. Failed drafts remain unsaved; no automatic copying of cash flows or derived totals.
