# Consumer-first product direction (approved December 2026)

## Product promise
Understand your money today, take the next useful step, and explore your future.
Designed first for Indian households with limited financial knowledge and modest
or no savings. Advanced investors remain supported through Explore and contextual
details, not through mandatory setup or a separate product.

## Simplicity contract (mandatory)
- Less visible functionality, faster useful results, fewer inputs and better UX
  take priority over feature count. Reuse existing engines and workflows.
- No more than four primary navigation destinations: Home, My Money, Explore,
  More (labels subject to usability tests). Advanced tools remain discoverable.
- No compulsory sign-in, import, portfolio, financial jargon or multi-step tutorial.
- A new user can try an isolated example immediately or enter their own amounts.
  Never seed example balances into real data. Label all illustrative results.
- Unknown/skip is not zero. Explicit none is zero. Negative and incomplete wealth
  are valid situations; never shame users or imply that wealth is a score.
- Teach one concept at the point of need, in plain language with a practical
  example and optional detail. No mandatory course, quizzes, gamification or
  investment recommendations. No unsupported statutory or market assumptions.
- Show the result before asking for extra configuration; precise numeric input
  is always available. Progressive disclosure, not parallel calculators.
- Mobile-first, fast startup, lazy-load advanced tools where compatible with
  offline guarantees. Measure actual cold-start performance; no new dependencies
  by default. Preserve accessibility, privacy, backup and financial invariants.
- A new feature requires an observed user problem, an outcome measure, and a
  reason existing capabilities cannot solve it. Remove/simplify before adding.
- No new financial modules until beta evidence supports them.

## Primary audience
1. First salary / modest savings: bank, FD, PF, income, spending, debt; may own no
   investments or home. Wants to know what is left and how to build a cushion.
2. Household with a home or loan: bank, FD, home, home loan, PF, optional SIPs;
   wants to understand accessible money, commitments and future affordability.
3. Growing investor: stocks/MFs/gold optional; wants convenience and progress.
4. Expert: retained existing ledger, ownership, reconciliation and planning.
These are design hypotheses, not measured market segments or wealth thresholds.

## UX02A — First useful experience
One cohesive normal-entry workflow; no new financial calculation engine.
- Welcome: Understand my money, Explore an example, or Explore a question.
  One primary CTA, no mandatory login. Existing workspaces bypass welcome.
- Quick setup: ask approximate monthly take-home income and spending only when
  relevant; initial wealth entry starts with bank savings and FD; optional
  home, outstanding loan, PF, stocks/MFs, gold and other assets via simple
  choices. Never force all categories. Explicit skip/none/known distinction.
- Preview recorded assets minus known debt, with completeness explanation and
  no assertion of a complete net worth if categories are unknown. Monthly
  surplus only when relevant amounts are known. No fabricated history.
- Explain savings vs wealth vs accessible cash with tiny contextual examples.
  Select one useful next step from data (e.g., understand cash cushion or add
  missing loan); neutral language, no generic health score.
- Isolated example: modest saver (bank 50k, FD 1L, loan 30k = 1.2L recorded
  wealth); show demo label and exit; no real writes or backup contamination.
- Confirm personal save explicitly, atomically using existing repositories;
  use estimated dated valuations; no synthetic ledger events. Avoid duplicate
  quick setup on reload/retry; existing data never overwritten. Do not combine
  incompatible asset classes in one persisted aggregate. If safe partial
  conversion cannot fit scope, keep preview read-only until explicit save.
- Preserve exact paise and current schema where feasible; no hidden migrations.

Acceptance: first value target <60s, example <15s, novice understands purpose
<10s (observed usability targets, not claims). Test empty, existing, modest,
zero, negative, missing, loan-only, reload/retry, demo isolation, privacy,
keyboard, narrow 360–390px viewport and offline behavior. Obtain actual
desktop/mobile screenshots and record executed gates. Measure baseline and
cold start on representative mobile before optimizing. Stop for review.

## UX02B — Home and navigation
Only after UX02A review. Four top-level destinations, one main question per
screen, summary and next action first. My Money groups records and updates;
Explore offers existing calculators as ordinary questions; More contains
backup/settings/advanced access. Keep old capabilities accessible without
duplicating them. No history chart until real dated captures exist. Preserve
masking and all existing workflows; measure task completion and navigation.

## UX03 — Reduce ongoing effort
Quick edit of recorded balance, simple spreadsheet entry and one actual
holdings importer after redacted sample files arrive. Preview and reconcile
before applying; aggregate refinement replaces the represented balance, never
silently adds it. No synthetic cost basis or trade history. Existing import
and backup safeguards remain mandatory. No more adapters without demand.

## UX04 — Explore and learn
Expose existing FD, loan, home and future/retirement calculators as questions.
Start with one or two high-use journeys (selected from observed users), not
all at once. Simple result and editable assumptions; advanced options
contextual. Reuse engine and existing scenario data; no second formula path.
No automatic advice, unsourced tax rules or guaranteed forecasts.

## Beta and release
Observe 5–10 consenting novice/household users in synthetic or private local
workspaces, without coaching. Target 80% completing first setup and 90%
completing basic tasks unaided; small-sample targets are directional. Record
time to value, confusion, abandonment, repeat usage, update effort. No remote
financial telemetry. Prioritize observed blockers; stop when value is clear.
Before public distribution review compliance, deployment security, encrypted
backup/recovery and mobile performance. Verified reference data is a separate
demand-led task with sourcing and human sign-off.

## Frozen backlog
M07B–M09 expansion, new calculators, goals/rebalancing systems, AI, cloud,
family permissions, live prices, international support and journals are
opportunities, not commitments. No work unless explicitly reprioritized after
evidence. Existing advanced functionality is retained, not advertised first.
