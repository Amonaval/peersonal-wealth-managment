# Roadmap history — archived December 18, 2026

Historical evidence and prior proposals only. The [active roadmap](ROADMAP.md) owns current mode, order and authorizations. Do not execute old sequences.

`DISCOVERY — implementation paused` (December 18, 2026)

The founder requested deliberate brainstorming, design and harness review before
more building. [Product harness](harness/PRODUCT_HARNESS.md) and [delivery gates](harness/DELIVERY_HARNESS.md)
are mandatory. No implementation mission, production release or migration is
advanced automatically. Existing working features and financial integrity stay intact.

## Proposed plan for owner review — not an approved implementation queue

| Stage | Design outcome / exit |
| --- | --- |
| D0 Foundation | Review and agree harness, north star, non-goals; verify current baseline and known risks |
| D1 Understand | Walk current journeys as first earner, tax-conscious professional, wealth beginner, household and expert; observe uncoached users where practical |
| D2 Design | Compare minimal professional welcome + intent entry; one personal answer with direct next task; lightweight Learn structure. Sketch on mobile first; evaluate reuse over redesign |
| D3 Validate | Test clickable/low-cost conceptual flows with 5–10 consenting users where available; document observed blockers vs assumptions, elapsed time and feedback; decide what not to build |
| D4 Decide | Owner selects one bounded mission and approves its G0–G2 contract; only then build and validate a small slice |

Candidate outcomes (not missions approved to start): professional first impression;
intent-based onboarding and retained confirmed figures; context-prioritized Home
and direct next action; minimal Learn and contextual education; guided monthly
review. Reuse welcome, overview, Playground, financial planning, monthly book and
Explore. Select one only after design review. Existing GROW02A/BETA01 ideas are
candidates, not a mandate. Early uncoached validation should occur before a full
personalization or education system is built. No new dashboards, universal journey
engine, tax engine, accounting model, auth, cloud or AI by default.

Later discovery pool only: earnings/career scenarios, other income, goals and
obligations, accessible reserves and protection, risk/reward and diversification,
investment tax efficiency/harvesting, retirement. Validate problem and safe rules
before prioritizing. No career prediction, product recommendations or statutory
claims without appropriate scope and verified sources.

Release track remains separate: QA05 hosted security headers, PWA two-build
update/cancel, rollback, physical device and owner approval are unconfirmed;
no broad distribution until required gates pass.

## Historical delivery sequence — consumer first (December 12, 2026)

Prior sequence: QA05 → GROW01A → GROW01B → WOW01 → GROW02A → BETA01.
The record below describes historical decisions; the active discovery hold above
supersedes old next-step language and verification states. See current status.

- **QA05 — integration merged; hosted release checks still unconfirmed:**
  PR #4 merged at f005fee; integrity CI on d17b8b7 passed. Main push CI passed
  (48870098578). The owner authorized GROW01A; hosted release evidence
  remains required before wider distribution. Historical inspection: the six Codex corrective commits are
  remotely present on swadhan-integrity at b93aafb4 (15 commits ahead of main
  0966aee at inspection); PR #4 was open and mergeable, not approved or merged.
  No remote checks were reported for b93aafb4; the previous run on 4f86964 failed.
  Run Quality gates manually on the final candidate, verify hosted security
  headers on /, /sw.js and /manifest.webmanifest, candidate smoke, actual
  two-build PWA update/cancel, rollback and physical-device checks. Resolve
  critical security, data loss and primary-workflow blockers only. Merge after
  approval and required gates; branch future development from verified main.
  Preserve the [Codex evidence](reviews/SWADHAN_INTEGRITY_VERIFICATION.md);
  no repeat architecture review. Schema stays v5.
- **GROW01A — first impression and acquisition (CI passed):** improve the existing
  FirstValue welcome, not a separate marketing application. One clear promise,
  benefit-led copy, clearly labelled illustrative preview, one primary action
  and secondary sample/question entry; accessible mobile layout, local-storage
  and backup disclosure, returning users bypass welcome. Reuse existing routes;
  no auth, backend, tracking or new engine. Test personal/sample/skip/returning
  paths and narrow viewport. Target comprehension within 10 seconds, not a claim.
- **GROW01B — activation (CI passed):** streamline the existing quick-setup preview and
  explicit save, then hand off naturally to Home or a decision tool. Make an
  immediately usable isolated sample the secondary path, retain the Rao family
  and its activities for optional depth. Prefer fewer required inputs and
  progressive disclosure; never conflate unknown with zero, silently persist
  monthly preview data or copy sample records to personal workspace. Test
  save/reload, cancel, missing/zero/negative values, sample isolation and mobile.
  Target first useful personal result within 60 seconds and example within 15.
- **WOW01 — personal financial clarity (review fixes delivered; CI pending):** enhance Overview, using its canonical
  wealth/coverage, accessible money, monthly records and allocation. Answer
  what I have/owe, what I can access, and one useful next step. Show a cash
  cushion only when relevant recorded inputs and scope support it; separate
  actual from plan and incomplete data, respect masking, avoid composite scores
  or fabricated trends/returns. Reuse existing charts and navigation; test
  sparse, debt-only, populated, masked and missing-data cases. No new engine
  or accounting model by default.
- **GROW02A — discover decisions:** question-led routes to existing FD,
  loan prepayment, property and retirement experiences; simple result/assumptions
  first, advanced controls on demand, no duplicated calculators or automatic
  copying of personal records. Start with the highest-friction existing paths.
- **BETA01 — early-user feedback:** invite 5–10 consenting users once the
  first meaningful consumer journey is stable (do not wait for every later
  mission). Observe unaided first value, comprehension, completion, update
  effort, trust and voluntary return. No financial telemetry; prioritize
  demonstrated friction. Review public distribution compliance and release gates.

Then prioritize WOW02A, WOW02B, public financial tools, sharing,
privacy-conscious analytics, financial goals, major life decisions, investment
intelligence lite and monthly retention. Scope these using user evidence, not
as an automatic commitment to new modules. Optional OAuth and encrypted cloud
backup are demand-driven future capabilities.

D02A is retained as reviewed design evidence only. D02B, D02C and any v6
migration are deferred; no new accounting architecture, mandatory authentication,
cloud sync or dedicated backend. Existing financial features remain available.
The [consumer contract](CONSUMER_FIRST.md) and [depth backlog](CONSUMER_DEPTH_ROADMAP.md)
supply constraints, not a competing execution order. One cohesive commit per
mission; concise guide/status/mission records and affected codebase docs.
See [status](PROJECT_STATUS.md) for actual verification.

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
