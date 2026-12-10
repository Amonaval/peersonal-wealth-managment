# Release notes

## M07A — Financial provenance (runtime acceptance pending)

Overview adds an explainable net-worth calculation drawer. Linked manual marks and unlinked positions are visible separately; ambiguous active links fail closed. No change to storage format or dependencies. See [mission evidence](missions/M07A_FINANCIAL_PROVENANCE.md).

## QA02 — Independent engineering audit

Rebuilt the pinned lockfile, patched elevated dependency findings, validated historical stores and strengthened backup and workbook validation. Financial changes cover exact decimal rounding, class ancestry, joint ownership, dated XIRR, underwater property, loan overflow and retirement corpus guards. Balance masking hides detailed data and analytics. Offline updates offer a reload after work is saved. See [QA02 evidence](audits/QA02_ENGINEERING_AUDIT.md).

## M01 — Trusted Wealth Foundation (historical release)
New wealth overview, registry editing, custom classes, archive/restore, valuation history, local ownership, manual daily snapshots and history trend, masking, and guide. Import stale-preview and duplicate-file guards, atomic asset creation, date/amount checks, backup structural checks and money overflow guard. CI and regression tests included. See M01 mission for deferred scope and actual validation status.

## M02 — Investment ledger (historical release)
Accounts, instruments, append-only events, FIFO acquisition and disposal lots, corporate action subset, same-owner transfers, void corrections, generic mapped investment CSV/XLSX, v2 schema and v1 backup migration. See M02 mission for unsupported cases.

## M03 — Portfolio intelligence (historical release)
Manual price observations, market values, gain analysis, household XIRR, exposure and concentration, statement quantity comparison and explicit wealth dashboard linking. Schema v3 and backup migration; M02 lint findings corrected. See mission document for deferred functionality and first quality gate.

## UX01 — Premium experience (historical release)
Mantine shell, cards, alerts and progress, light default, appearance switch, ECharts allocation/history/concentration, registry drawers, empty-state actions. Known M03 bonus-lot sequence compilation error corrected. At the historical UX01 handoff the lockfile had not been regenerated. QA02 regenerated it.

## QA01 — Foundation hardening (historical release)
Targeted XLSX compatibility retry, clearer import errors, atomic projected-state guards, backup ledger replay, precise quantity parsing and net-worth date/class/ownership guards. Regression cases authored. Lockfile regeneration still required.

## M04 — Asset intelligence (historical release)
Mantine/ECharts scenario workspace: rental purchase, buy vs rent, keep vs sell, prepay vs invest, gold/silver vehicle comparison, cumulative and payout deposits. Equal-budget projections, property sensitivity and separate lifestyle/risk lenses, user-entered assumptions, read-only property/loan prefill, JSON scenario exports and engine regression coverage. No dependencies/schema changes, no verified tax rates, no writes to actual net worth.

## M05 — Financial planning and scenario UX (historical release)
Configurable slider/numeric/both inputs, monthly actual cash flow and separate recurring budget records, trends/category charts, marginal tax scenario calculator, insurance register and protection/reserve gaps. Additive v4 migration, full JSON backup, regression tests. No automatic tax rules, auto-posting or wealth mutation.

## M06 — Retirement & phased FIRE
Multi-stage timeline, accessible and locked capital, obligations, deterministic funding/reserve analysis, minimum corpus, earliest feasible final-stage age, pinned scenario comparison, selectable sequence shock and seeded simulation percentiles; generic EPF/PPF/NPS/SSY accumulation. Read-only explicit asset and budget prefill, slider/number preference, scenario JSON import/export. Engine exact-source strict compile and 14-group isolated harness passed; See the later QA02 entry for executed workspace and browser evidence.

M07A review hardening: the calculation drawer distinguishes pre-acquisition observations and ledger-derived closed-position zero, provides same-class household overlap hints without automatic deductions, and inspects unlinked positions on demand when no links are active. Runtime verification remains pending; see the M07A mission record.
