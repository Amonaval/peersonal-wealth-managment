# Roadmap

## Next delivery sequence (December 2026)

Main remains the integration baseline. The active swadhan-integrity branch contains BRAND01, SEC01A/B/B2, D01D, DEP01 + REL01, D01E + UX05, SEC02 and D02A design. Source implementation does not imply passed verification. See [status](PROJECT_STATUS.md) and individual mission records. Next: consolidate Codex verification and independent financial/security review; address all failures before merge. Complete hosted smoke and physical-device checks (DEP01), then BETA01 usability and review [D02A](missions/D02A_MONEY_MOVEMENT_ARCHITECTURE.md). D02B1/B2 atomic transfer implementation only after approval, then D02C integrations, D03 insights/retirement, D04 knowledge and D05 reconciliation. Deferred modules remain subject to evidence.

## Active direction — consumer first
[Consumer-first product contract and detailed work plan](CONSUMER_FIRST.md)
supersedes the expansion sequence below. Priorities: close M07A gates and
merge stable baseline (done); UX02A first value (CI green); UX02B home/navigation (CI green);
UX02C interactive dashboard charts, drill-down and direct grouped navigation (source delivered); UX03 easier updates/import (source delivered, verification pending);
UX04 question-led exploration (source delivered); [consumer depth roadmap](CONSUMER_DEPTH_ROADMAP.md) (D01 initial monthly review delivered; D01B sheet-first editing and historical correction source delivered (follow-up entry refinements pending); D01C linked charts (source delivered); UX05 optional contextual tour; then D02–D05 money movements, attribution/retirement, verified contextual knowledge, statement reconciliation); novice beta and consolidated review; release readiness.
One mission at a time with review. No new financial modules. M07B–M09 and
P3 are frozen opportunity backlog, not delivery commitments.

## Historical scope and deferred opportunities

No calendar estimates (none are justified yet). Order is by dependency, value and risk. A foundational capability is never postponed just because its UI comes later: the data model supports ledger, ownership, lots and imports from P0.

Mission titles describe delivery sequence. [Current verification and scope](PROJECT_STATUS.md) are tracked separately.

## P0 — Foundations (M00) ✅ (see `missions/M00_FOUNDATIONS.md` for verified results)
Objective: robust base that supports the whole vision. Scope: monorepo, tokens/UI primitives, domain types, engine skeleton, Dexie v1 + migration pattern, JSON backup/restore, Excel/CSV framework with preview/idempotent apply, reference-data framework, PWA/offline shell, test infra.
Deferred: charts, onboarding, snapshots generation, ownership UI, encrypted backups.

## P1 — Usable wealth foundation (M01) 🔄
Registry, ownership and snapshots are available. Sample workspaces and broader health views remain open.
- **Objective:** a person can record and understand their wealth offline.
- **Scope:** onboarding + sample data; edit/archive/undo for assets & liabilities; custom asset classes UI; valuation history UI; net-worth dashboard with ECharts; allocation views; snapshot generator + trend; manual transactions; basic income/expense/cash-flow; data-quality indicators everywhere; independent health dimensions (no aggregate).
- **Dependencies:** M00. **Deliverables:** screens above. **Acceptance:** all flows work with network disabled; snapshot totals equal `netWorth` for the date; every dashboard number has an explainer (inputs, source, date, estimated flag).
- **Tests:** engine golden tests for snapshots/health dimensions; component tests; Playwright offline flows; a11y checks.
- **Limitations:** manual valuations; no market prices. **Deferred:** imports of investment files.

## P1/P2 — Investment accuracy (M02–M03)
M02 implementation subset delivered; see `missions/M02_INVESTMENT_LEDGER.md` for limitations and verification. M03 implementation subset delivered; see missions/M03_PORTFOLIO_INTELLIGENCE.md. See [QA02](audits/QA02_ENGINEERING_AUDIT.md) for independent checks.
- **M02 Ledger & import:** accounts, instruments, transactions, tax lots (FIFO default), corporate actions (split/bonus/merger/rights/dividend), transfer detection; generic CSV/XLSX mapping UI; first equity + MF adapters (formats from real user samples).
- **M03 Reconciliation & performance:** discrepancy engine + report/resolve UI; realised/unrealised, XIRR/CAGR/TWRR, dividend-adjusted, fees impact, benchmark methodology doc, exposure (cap/sector/industry), MF look-through/overlap where data is licensed/available, attribution.
- **Dependencies:** M01 data model; reference data for holding-period/tax thresholds (verified values required). **Acceptance:** seeded errors (missing/duplicate/quantity/corporate-action) are all reported; sold positions remain in history; transfers don't create gains; golden tests for lots/XIRR/TWRR.
- **Known limitation:** coverage limited to the adapters built. **Deferred:** CAS PDF, many brokers, live prices.

## UX01 — Premium product experience
Mantine light-first shell and shared primitives, responsive sidebar, ECharts, registry drawers, dashboard onboarding. QA02 regenerated the lockfile and tested the running shell. Accessibility and remaining native control migration continue.

## QA01 — Foundation hardening
Source-level fixes for external XLSX compatibility, transactional reference/ownership validation, backup replay, date/class/ownership guards, and regression coverage. QA02 ran the synthetic workbook retry and replay/rollback cases. Original user workbooks require separate local verification.

## M04 — Asset intelligence
Read-only scenario lab delivered in source: rental purchase vs investing, home buy vs rent, keep vs sell, prepayment vs investing, gold/silver vehicles and fixed-rate deposits. Three separate property lenses, sensitivity, explicit assumption inputs, exports and regression tests. See [QA02 evidence](audits/QA02_ENGINEERING_AUDIT.md). See missions/M04_ASSET_INTELLIGENCE.md.

## M05 — Cash flow, tax assumptions and protection
Source delivered: actual vs monthly-plan records, budget comparison and trend, marginal tax estimator with user-authored bands, policy register and independent coverage/reserve gaps. Mantine slider/number/both preference used across M04/M05 scenario inputs. Schema v4, backup migrations and regression tests. See [QA02 evidence](audits/QA02_ENGINEERING_AUDIT.md).

## M06 — Retirement and phased financial independence
Two cohesive commits: M06A pure annual engine and M06B Mantine/ECharts planner. Multi-stage income, spending and debt, accessible/locked capital, future obligations, exact-plan required corpus, reserve, earliest final-stage scan, sequence stress, seeded lognormal risk, generic retirement instruments, comparison and scenario file round-trip. QA02 reproduced the 1,030 corpus boundary cases and added an independent 512-case oracle. See missions/M06_RETIREMENT.md.

## M07A — Financial provenance
Overview calculation evidence, linked/manual replacement and unlinked position review. Source delivered; runtime acceptance pending. See [mission](missions/M07A_FINANCIAL_PROVENANCE.md). Scenario-specific evidence, automatic aggregate matching and goal allocation remain separate.

## P2 — Frozen deep intelligence opportunities (M07B–M09)
Extensions to delivered real estate and metals · Verified retirement/protection and tax rules · Goals & obligations · Rebalancing (4 scopes) · Enhanced retirement withdrawal strategies · Decision simulator · Wealth attribution · Decision/thesis journal.
- **Dependencies:** reference data verified for each domain; goal allocation model; engine catalogue entries with golden tests per feature before UI.
- **Acceptance (each):** documented formulas; scenario sliders/assumptions editable and shown; unverified rules disclosed; no merged "single score" for real-estate lenses.
- **Deferred within P2:** insurance recommendations (educational/adequacy-inputs only).

## P3 — Frozen advanced platform opportunities
Family collaboration & permissions · optional cloud sync (op-log, RLS, E2EE only with recovery design) · AI explanations (opt-in, BYO key, per-request consent) · market data (after licence review) · Account Aggregator (partner + counsel) · more importers · mobile · international assets/FX.
- **Gate:** legal/compliance review (SECURITY_PRIVACY_COMPLIANCE §5) before any public launch or any online data processing.

## Quality gates
Independent Codex/runtime audit after M03 and M06; user local validation between missions. One cohesive commit per mission, see AGENTS.md.

## Cross-cutting every phase
Docs updated with code; CALCULATION_CATALOGUE entry before a formula ships; DECISIONS.md for new decisions; no feature marked complete without tests passing and results reported.
