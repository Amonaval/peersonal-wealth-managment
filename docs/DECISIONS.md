# Decisions

Format: ID · decision · alternatives · rationale · consequences. Status: ✅ confirmed (settled), 🟡 assumption (reversible), ⏸ deferred.

## Confirmed
**D-01 Separate git repo inside `Fin_Proj`** (`git init`; parent `D:\AI_1.0` repo untouched). Alt: use parent repo. Why: parent has unrelated deleted-file state; clean history for this product. Cons: nested repo — parent may show it as untracked.

**D-02 pnpm workspaces monorepo; TS sources consumed directly** (`main: src/index.ts`, no per-package build). Alt: npm/turbo, built packages. Why: fewer moving parts; Vite/Vitest compile TS. Cons: packages not publishable as-is. pnpm 12 requires build-script approval → `allowBuilds: esbuild` in `pnpm-workspace.yaml`.

**D-03 Money = integer paise (branded `number`)**, half-away-from-zero rounding at boundaries. Alt: `bigint`, decimal.js, floats. Why: exact sums, JSON/IndexedDB-friendly, safe to ~₹9×10¹³. Cons: derived analytics (XIRR etc.) are floats and labelled as such.

**D-04 Dexie/IndexedDB is the single local source of truth.** Alt: localStorage (5 MB, sync API), SQLite-wasm. Why: capacity, transactions, indexes, `liveQuery`.

**D-05 Records are versioned with tombstones; conflicts are detected, not overwritten** (`Repo.update(expectedVersion)` → `ConflictError`). Import conflicts are reported, not applied. Why: no last-write-wins for financial data. Cons: UX for resolution is future work.

**D-06 Transactions are append-only; corrections via adjusting entries.** (Types/table now; logic in M02.)

**D-07 JSON = lossless backup (checksummed, versioned, atomic restore); Excel = human-readable, not lossless.** Both tested independently.

**D-08 Pure packages enforced** (ESLint restricted imports + no-DOM tsconfig for domain/engine/reference-data).

**D-09 ExcelJS, lazy-loaded** (dynamic `import("@wealth/io")` on the backup screen). Alt: SheetJS (licence/distribution concerns), CSV only. Cons: ~1 MB chunk, still precached for offline use.

**D-10 Browser gates use bundled Chromium.** QA02 superseded the historical Edge default. PW_CHANNEL can opt into an installed browser.

**D-11 No statutory values in code; seed has unverified placeholders only.** See REFERENCE_DATA_GOVERNANCE.

**D-12 No aggregate financial-health score.** Independent dimensions only; an optional aggregate later must expose formula/weights/limits.

**D-13 Rebalancing is user-defined** (no hard-coded 5/25); four allocation scopes; goal allocations are fractions (no double counting).

**D-14 Ownership has separate legal/economic/tax shares (bps).**

## Assumptions (reversible)
**A-01 Web-first PWA; INR; Indian FY; India-first with `currency` on records.**
**A-02 Zustand deferred** until cross-screen UI state exists. ECharts is in use.
**A-03 `importers` folded into `io`** until real adapters exist.
**A-04 Node ≥ 22 supported;** verified on Node 26.9 (all toolchain installs worked).
**A-05 Nominal monthly compounding (rate/12)** for SIP/loans; effective-annual variant to be offered later with clear labelling.

## Deferred / blocked
**⏸ E2EE** until key creation, recovery, device migration and key-loss consequences are designed (ARCHITECTURE).
**⏸ Cloud sync, AA, market data, AI** — P3, gated by legal/licensing review.
**⏸ Import adapter formats** — need real sample files from the user; will not guess columns.
**⏸ Verified reference values** — need sourced entry (blocker for tax-dependent features, not for M00–M01).

## Open risks
1. Regulatory interpretation of analytic/rebalancing features (counsel needed).
2. Importer fragility as broker/CAS formats change.
3. Market-data licensing could limit performance/benchmark features.
4. Browser storage eviction → mitigated by backups, not eliminated.
5. Scope growth: protect P1 before P2.
6. Competitor movement (a India-focused incumbent adding local-first or planning depth).
7. Bundle size (ExcelJS) on low-end mobile.

## M01 decisions
- Daily snapshots are explicit immutable household captures, not backdated reconstructions; liability detail remains latest-state.
- Local ownership profiles are attribution, not permissions. Masking is not security.
- Use native SVG/bars without a new chart dependency. No DB schema bump: existing snapshots and ownership tables suffice.
- Reject repeated file application and stale preview writes atomically; full projected-state validation remains a separate integrity task.
- Mission-based single commit; no task commits. Runtime verification remains mandatory for closure but may be executed by the user or CI.

## M02 decisions
- Separate investment event table to preserve legacy asset records; no automatic wealth valuation until reconciliation.
- FIFO book cost, quantity millionths, explicit order within date, same-owner transfers preserve acquisition lots. No statutory tax calculation yet.
- Generic import scoped to one account and instrument; stable external IDs required. Broker formats must be tested against actual samples before claiming support.

## M03 decisions
- Manual dated prices only. Explicit one-to-one manual asset/ledger link replaces valuation, not asset identity or ownership. Missing link values excluded, no silent manual fallback. Historical snapshots remain immutable.
- Household XIRR excludes internal transfers and suppresses opening-lot, stale-price, missing-price cases; ambiguous roots not displayed as unique returns. No CAGR/TWRR or benchmark fabricated without required data.
- Closing statement quantity observations are independent evidence, not transaction adjustments. Report discrepancy without guessing cause.

## UX01 decisions
- Mantine 8 and modular ECharts 5, Lucide icons; light default with explicit persistent appearance toggle. No remote fonts or runtime CDNs. Native form controls remain in legacy forms during migration.
- Existing registry workflows move into contextual drawers. All chart values use existing financial calculations; history uses captured snapshots only. No invented history for imported spreadsheets.
- User approved dependency manifest commit with lockfile regeneration locally. Frozen CI unchanged. Do not claim release readiness before regeneration and tests.

## QA01 decisions
- Design system first: choose and establish a mature component library, chart library if needed, shell, theme, reusable patterns and populated demo data before UI feature work. Avoid reinventing commodity components. Mantine/ECharts remain Wealth OS standards.
- Preserve ExcelJS; retry only recognized SpreadsheetML namespace variants on a copy using JSZip, already present transitively. Reject unsupported parsing errors with actionable guidance. Do not modify uploaded bytes.
- Projected import ownership and references must remain valid within one transaction; invalid projections roll back, even if individual rows passed preview. Backup inspection must replay the investment ledger before replacement.
- Missing/archived classes and invalid profile ownership are excluded and flagged instead of silently counted. Acquisition date bounds apply to historical asset values.

## M04 decisions
- Read-only scenario lab: copy property and loan records explicitly, no automatic association or writes. Synthetic defaults, never current quotes. JSON scenario export is a report, not database restore. Session assumptions are not persisted or included in wealth backup.
- Equal-budget comparisons use same initial resources and maximum nonnegative monthly outlay; unused budget grows at an explicit net alternative rate. No simulated borrowing at investment rates. Three property lenses remain separate.
- No statutory rates without verified reference data. User-entered effective gain/interest/rental taxes are illustrative, not tax liability estimates. Property and loan projections assume fixed rates; no refinance, prepayment charge or floating reset.
- Metals compare entry markup, annual drag, exit costs, gain tax and simplified annual cash coupon; no issue-specific SGB terms or bond YTM. Fixed deposits use nominal rates, periodic after-tax compounding, non-reinvested payouts and terminal purchasing power.

## M05 decisions
- Scenario assumptions use reusable Mantine slider + exact input, default Both, locally persisted UI preference (Settings). Slider ranges are practical exploration ranges, not financial validity limits. Preserve exact entry outside the range. Dense tabular edits and actual financial records retain exact input.
- Actual dated cash flows and recurring monthly plans are distinct records; no automatic posting, net-worth adjustment or ledger duplication. Plans cover inclusive start/end months. EMI is a cash outflow, not all consumption; investment purchases and withdrawals separate. Missing transactions do not establish zero actual activity.
- Tax calculator uses user-authored marginal bands and explicit surcharge/cess; example schedule is fictional. No statutory tax advice, automatic regime comparison or unverified rule embedded. Tax assumptions are session state.
- Policy coverage is not wealth; applicable coverage and earmarked assets entered explicitly to avoid double counting. Simple undiscounted protection gaps, no combined score.
- Schema v4 adds two tables; backup migration adds empty tables to v3, validation includes planning records; Excel remains registry-only.

## M06 decisions
- Two cohesive batches approved for quality: pure engine, then UI/integration. No new dependencies or schema migration. Scenario files are explicit export/import, not saved in database; comparisons pinned in session.
- Annual start-of-year income/needs and release, then growth, age horizon exclusive. Accessible capital explicitly selected, locked buckets inaccessible before user-defined release age. All model returns assumed net of taxes/fees. No statutory release-age or rate defaults; no automatic house liquidation, no inferred net-worth eligibility.
- Cash-flow needs include debt and dated goals; deficits recorded permanently, no implicit borrowing or erasure on later recovery. Contributions only from positive surplus, one destination, no double counting; deferred contributions disclosed. Reserve floor separately checked before and after annual growth, not a ring-fenced fund.
- Minimum required accessible corpus uses backward rounded-cashflow inversion; earliest final-stage scan is exhaustive, not a monotonicity assumption. Monte Carlo uses independent lognormal accessible gross factors, seed and log-volatility, fixed inflation/locked returns; report trial frequencies, not forecasts. No market calibration or statutory instrument rules.

## QA02 decisions

- Keep the v4 Dexie and workbook v1 formats. Validate full JSON before replacement and compare the reviewed local state inside the transaction.
- Bound compressed and observed expanded workbook data before ExcelJS. Preserve the targeted SpreadsheetML retry.
- Roll allocations up explicit parent keys and suppress XIRR when dated cash flows admit ambiguous roots.
- Load ECharts on demand and wait for an explicit reload before applying a PWA update.
- Require knowledge synchronization on material changes, with relative source links checked in CI.
- Preserve targeted dependency overrides. Document the remaining legacy Node archiver advisory in the [QA02 report](audits/QA02_ENGINEERING_AUDIT.md).

## M07A decisions
- Emit evidence in the canonical wealth calculation, not a second financial engine. Keep provenance transient; no new schema or dependency.
- Ambiguous active link mappings fail closed. Do not infer overlap from names, amounts or asset classes. Whole-position evidence is separate from economic-share contributions.
- Unlinked position review is informational; failed ledger replay blocks capture only when active links require it. Masking removes the drawer.

M07A review hardening: the calculation drawer distinguishes pre-acquisition observations and ledger-derived closed-position zero, provides same-class household overlap hints without automatic deductions, and inspects unlinked positions on demand when no links are active. Runtime verification remains pending; see the M07A mission record.
