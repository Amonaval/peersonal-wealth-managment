# Consumer-first product direction (approved December 2026)

## Current execution priority (December 18, 2026)

Follow [the active roadmap](ROADMAP.md) and [product harness](harness/PRODUCT_HARNESS.md).
Current mode is DISCOVERY; founder approved the consolidated direction and narrow
initial audience, not implementation. All prior implementation sequences
and UX02–UX05 sections below are capability history and design constraints, not a
new implementation queue. Improve the
existing welcome, quick setup, isolated Playground, Home and question-led
Explore rather than rebuild them. D02B/D02C, new accounting architecture and
v6 migration remain deferred. No mandatory login, cloud sync, backend or
speculative infrastructure. Invite initial users as soon as a stable meaningful
consumer experience is available; use feedback before expanding scope.

## Product promise
Understand your money today, take the next useful step, and explore your future.
Initial discovery focuses on Indian working professionals and households with
scattered financial information and responsibilities; ordinary savers, first earners,
retired and advanced users remain supported through contextual depth, not a separate
product. See [product harness](harness/PRODUCT_HARNESS.md) for persona details.

## Simplicity contract (mandatory)
- Less visible functionality, faster useful results, fewer inputs and better UX
  take priority over feature count. Reuse existing engines and workflows.
- No more than four primary navigation destinations: Home, My Money, Explore,
  More (labels subject to usability tests). Advanced analytical tools are hidden by default and discoverable only by opting in through Settings.
- Minimize interaction count as well as visual complexity. Group existing child
  destinations in a directly selectable desktop sidebar and mobile All pages
  menu. Keep four primary groups, not four mandatory intermediate pages.
- Only one submenu expands at a time; opening a child selects its group. A
  separate chevron opens/closes without changing the current page. Avoid hover-
  only or double-click behaviors; use keyboard and touch-friendly controls.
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
- Default to the smallest complete journey. Optional analytical tools have master, section and individual preferences in Settings; within enabled tools use contextual disclosure. No duplicate modules or hidden essential assumptions. Remove unnecessary features when evidence supports it.
- Optional spotlight guidance after first value: short, skippable, replayable
  via Guide, accessible by keyboard/touch, never recurring nag or mandatory tour.
- Sheet-first maintenance: inline edit with visible touch/keyboard alternatives,
  explicit draft/save, historical corrections with original evidence preserved,
  alternate orientations and linked charts from the same records.
- Mobile-first, fast startup, lazy-load advanced tools where compatible with
  offline guarantees. Measure actual cold-start performance; no new dependencies
  by default. Preserve accessibility, privacy, backup and financial invariants.
- A new feature requires an observed user problem, an outcome measure, and a
  reason existing capabilities cannot solve it. Remove/simplify before adding.
- No new financial modules until beta evidence supports them.

## Depth of value and voluntary return (approved direction)
Less functionality is not the goal by itself. A small set of complete, genuinely
useful journeys is the goal. Depth means the user can answer a real question,
understand why the answer is credible, act on it when appropriate, and return
later with little effort. Sophistication belongs behind the experience.

Prioritize three recurring outcomes before new modules:
- Understand: what I own, owe, and can access; what changed and what is unknown.
- Maintain: update the money I already track without repeating setup or forms.
- Decide: explore a relevant financial question with editable assumptions and
  an understandable result; no unsolicited recommendation or prediction.

A meaningful wow moment is personal clarity from existing records, not visual
complexity. Design for voluntary return when circumstances change (salary,
expenses, loan balance, valuations, decisions), not daily checking for its own
sake. Avoid artificial engagement loops, scores, streaks and notifications.
Before enhancing a journey, identify the exact user need, smallest improvement,
expected outcome, taps/effort removed, and what can be hidden or removed.
Review observed first value, comprehension, confidence, update effort and
willingness to return; do not equate time spent with value. Keep these as
hypotheses until observed in beta. Preserve privacy and honest data semantics.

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

## UX02B — Home and navigation (CI green)
Only after UX02A review and green gates. Four top-level destinations, one main
question per screen, summary and next action first. Home is a full financial
overview presented in layers, with net worth/assets/debt, accessible money,
allocation and available history; missing data gets a useful next action rather
than a wall of empty cards. My Money groups records and updates;
Explore offers existing calculators as ordinary questions; More contains
backup/settings/advanced access. Keep old capabilities accessible without
duplicating them. No history chart until real dated captures exist. Preserve
masking and all existing workflows; measure task completion and navigation.

## UX02C — Visual wealth exploration and direct navigation (delivered scope)
The dashboard should be a comprehensive overview, not an onboarding screen or
an exhaustive analytics wall. At a glance: recorded net worth, assets vs debt,
available money, asset mix and actual dated progress when available. One
contextual next action. Optional detail below the fold or on interaction.
- Default allocation chart: donut with plain-language legend and values. Offer
  a horizontal bar view and a hierarchical treemap via one compact view switch,
  not three duplicate charts. Treemap is for relative size, not performance.
- Select a class to drill into its actual child classes and recorded assets;
  breadcrumb/back, clear level/denominator, and keyboard-accessible list/table
  equivalent. Example: investments -> recorded stocks or funds, cash -> bank
  records. Use actual registry hierarchy, not invented groupings. Ledger
  details only where explicit links support them; never count both a manual
  balance and linked position. No fake detail for aggregate starting records.
- Keep dated net-worth line/area trend when at least two real captures exist;
  actual vs plan monthly income/spending or cash surplus only when data exists,
  separately labelled. Assets vs loans can use a simple comparison bar.
- Heatmaps are optional Explore tools only if repeated comparable observations
  support meaningful time/category or performance patterns. Never imply returns
  from balance change, and do not add a heatmap merely for decoration. Defer
  until a real use case and reliable data are demonstrated.
- Reuse ECharts and canonical counted contribution lines, exact paise and
  existing source/date/ownership semantics. Sum of drill children must equal
  displayed parent; include direct parent-class records, exclude unresolved
  links, archived/unvalued records as engine dictates; show incomplete data
  honestly. Handle zero/negative wealth without misleading pie slices.
- On-demand chart loading, no chart placeholders for missing data; preserve
  privacy masking (including tooltip/labels/table), keyboard/touch, mobile
  responsiveness and offline behavior. No new chart library.
Acceptance: independent synthetic hierarchy including linked replacements,
direct parent records, unknown and zero values; drill down/up, view switching,
table parity, masking, small viewport and no fabricated history. Review actual
screenshots and device performance. No new financial engines or primary destinations. Direct grouped menu shortcuts
are the approved refinement; mobile retains four bottom destinations.

## UX03 — Reduce ongoing effort (delivered scope)
Quick edit of recorded balance, spreadsheet-like bulk entry, explicit review,
and one actual holdings importer after redacted sample files arrive. Existing
Excel preview remains accessible directly from the registry. Preview and reconcile
before applying; aggregate refinement replaces the represented balance, never
silently adds it. No synthetic cost basis or trade history. Existing import
and backup safeguards remain mandatory. No more adapters without demand.

## UX04 — Explore and learn (source delivered)
Expose existing FD, loan, home and future/retirement calculators as questions.
Initial journeys: fixed-deposit growth and loan prepayment versus investing,
selected as hypotheses for ordinary savers and borrowers (not validated demand).
Other calculators remain available through the existing scenario labs. Simple result and editable assumptions; advanced options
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
D02B/D02C, M07B–M09 expansion, new calculators, goals/rebalancing systems, AI, cloud,
family permissions, live prices, international support and journals are
opportunities, not commitments. No work unless explicitly reprioritized after
evidence. Existing advanced functionality is retained, not advertised first.
