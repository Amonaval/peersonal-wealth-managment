# Consumer depth roadmap — retained design and deferred backlog

User direction: deepen recurring value through money movements, monthly wealth book,
income/expense tracking, wealth attribution, contextual investment education,
statement import and retirement decisions. This is planning, not implemented
functionality. Existing consumer-first rules and release gates remain.

## Priority override (December 18, 2026)

The [active roadmap](ROADMAP.md) supersedes this document's historical delivery
order. That former QA05/GROW/WOW sequence is historical; the approved next
step is DISC01 in DISCOVERY mode, not implementation. D01 through D01E and UX05 provide existing capabilities to reuse;
the Codex review verified the integrity branch locally. D02A is design only.
D02B, D02C and v6 migration are deferred, not next missions. D03–D05 remain
opportunities; consumer insights must use existing reliable data, not depend on
a new money-movement model. Revisit deferred work only on explicit approval
and real user evidence.

## D01 — Monthly money review (initial source delivered)
One month-row, configurable asset/account columns, liabilities, household and
economic-ownership profile views, consolidated net worth. Support category
aggregates without invented account detail. Explicit dated observations only;
carry forward as unconfirmed suggestions, distinguish missing/stale/zero,
no fabricated month-end snapshots. Historical profile attribution needs
dated ownership evidence; otherwise unavailable or clearly current-share view.
Reuse existing valuation and snapshot paths; do not rewrite saved captures.
Quick edit/review, actual monthly take-home/other earned income and rough
consumption expense totals, optional detail. Show change only between comparable
captured periods; record coverage and date. Monthly totals and category details
must be alternative representations or reconciled, never added twice.
Deliver useful review before demanding transaction history.

## D01B — Sheet-first editing and historical corrections (core source delivered)
The sheet is the primary maintenance interface, not a read-only report plus
forms. Desktop double-click, visible edit affordance, touch single-tap and
keyboard Enter/Tab/Escape; preserve focus, exact rupee entry, blank vs zero,
draft totals, discard and explicit atomic save. Rectangular Excel paste with
preview, validation, no silent truncation or mixed-account writes. Add an
account from the sheet using existing registry creation; no duplicate registry.
Keep current balance editor as accessible fallback. Default category/month rows;
optional transpose (assets as rows), account detail and configurable columns.

Past-month entry is a first-class need: support explicitly dated user-reported
balances and corrections, including missing historical months, loans and
income/expenses. Design a versioned historical observation/revision model
before writing; original captures remain immutable, corrected views clearly
identified with provenance, dates and coverage. Never mutate today's balance
or ledger from historical correction, infer historical ownership from current
shares, fabricate trades, or silently overwrite linked valuation authority.
Unknown historical ownership stays unassigned; household totals still useful.
Review backup/migration, correction conflict, exact sums, duplicate prevention
and cross-tab writes at a batched risk gate. Start with manual household
historical records; expand ownership-aware corrections only when supported.
Optional category-wise expenses in same workflow; quick total and detailed
entries replace/reconcile, never add twice. Keep categories editable and
grouped, not a mandatory exhaustive form.

## D01C — Sheet-linked visual exploration (source delivered)
One shared ECharts trend panel within Monthly Wealth Book, collapsed/on demand
by default. Select categories or individual accounts from sheet headers or
legend; compare multiple lines, date ranges, net worth, assets/debt and known
cash-flow series. Full-screen expansion and chart-point navigation to a sheet
month; same selected scope and canonical history. Offer absolute balances and
relative balance change from a valid nonzero baseline (not investment returns);
do not invent points, interpolate unknown periods or treat missing as zero.
Keep units consistent and avoid mixing incomparable percentages and amounts.
Use actual captures or explicitly corrected observations with source labels;
show gaps and stale dates. No additional chart package or separate dashboard.

## UX05 — Optional contextual tour and progressive disclosure
After first useful result, offer a short skippable spotlight tour (3–5 steps):
Home, My Money/monthly sheet, Explore and privacy/backup when relevant.
Dim background around the focused target, concise explanation, Next/Back,
Skip/Finish and keyboard Escape. Never block initial value or force a tour.
Mobile anchors adapt, missing targets skipped, focus restored, screen-reader
labels, reduced motion, scroll and resize handled; no hover-only interaction.
Persist completion/dismissal locally, replay via Guide; no auto-repeating
after upgrades or financial telemetry. Use existing Mantine primitives where
possible; no new dependency by default. Optional first-use contextual hint
for inline edits and charts, not a tooltip on every control.

Advanced options stay inside the relevant journey (assumptions, detail,
filters, export), not a global expert mode or duplicate navigation. Remove
unused complexity when evidence supports removal; retain meaningful existing
capability without exposing it by default. Basic workflow must remain
complete and discoverable without advanced settings. No hiding essential
assumptions, financial risks, save/undo, provenance or accessibility.

## D02 — Money movements
[D02A architecture proposal](missions/D02A_MONEY_MOVEMENT_ARCHITECTURE.md) defines the event/observed-balance approach, restricted current-date transfer slice, correction, ownership, migration and verification gates. Design only; no D02B implementation yet.
One action from account to account, user-confirmed date and amount. Separate
internal transfers from external income, spending, investment income, trades
and debt repayment. Define canonical event and balance/ledger authority before
implementation; audit existing cash-flow and investment ledgers, avoid parallel
balances. Atomic legs, idempotency, sufficient funds policy, correction/reversal,
ownership scope, source/destination validation, known opening balances,
backdated effects, reconciliation and complete backup/migration. Start with
cash-to-cash and cash-to-manual deposit/PPF; stock purchases reuse actual
account/instrument/quantity/price/fees and settlement cash, not inferred trades.
No actual bank or broker execution. Fees/interest/loan principal split explicit.
Allocation rebalancing suggestions only after reliable holdings and user targets;
no automatic trade or investment recommendations.

## D03 — Monthly insight and retirement bridge
Explain earned savings, external capital flows, investment income, valuation
change, debt and reconciliation residual; avoid attributing unexplained change
to return. Scope consistently by household/profile, dates, assets and debt.
No return percentages without sufficient flow and valuation evidence. Show
expense-to-income ratio, essential spending, budget variance, cash runway
when known, annual comparisons from real periods. No judgement or universal
spending threshold. Copy verified monthly totals and explicitly selected
accessible assets into existing phased retirement planner; full vs partial
retirement under editable assumptions, locked assets/debt/obligations respected.
Do not count gross returns, asset income and withdrawals twice.
Forecast as scenarios not predictions; no invented history.

## D04 — Contextual investment knowledge (cross-cutting)
Small, action-specific tips plus optional Know more. Start with verified PPF
and FD rules; official primary references, product applicability, jurisdiction,
effective dates, review/expiry, distinction between statutory rules, illustrative
assumptions and education. PPF interest timing/tax/contribution claims must be
verified before publishing; no unsourced claims, personalized recommendations,
or fabricated live rates. Add asset types only as rules are validated.
Keep relevant factual guidance visible at entry, never block saving.

## D05 — Local statement reconciliation (incremental)
First obtain consenting redacted sample files, start with one bank CSV/XLSX
format based on demand; expand one format at a time. Bank/credit-card PDFs,
UPI exports, top banks are candidates not promises. File parsing offline,
preview, source identifiers, duplicate detection, transfer/credit-card-payment
matching, refund and reversals, user-confirmed categories, reconciliation to
opening/closing statement balances, atomic import and undo/correction.
Do not request credentials or OTPs, scrape bank/GPay, or promise direct feeds.
No PDF/OCR or online access until format evidence and privacy/security review.
Rough monthly entry remains fully supported; imported detail replaces/reconciles
aggregate, not additive. Never classify an internal investment as consumption.

## Delivery gate

Follow the active roadmap and independent review evidence. No new accounting
mission before consumer validation. Existing sheet and tour work should be
reused; investigate material failures only. Earlier implementation sequencing
is retained below solely as historical context.

### Ongoing sheet usability refinement
Reuse known values instead of repetitive monthly entry: copy an existing month into a target month as editable drafts, default missing-only and protect draft cells. Never silently copy cash flow, invent returns or imply verified balances. Prefer update-only-changed workflow, clear saved/unsaved states, human-readable inline errors and safe one-action confirmation. Next: one-click unchanged-balance review with explicit dates, compact per-row actions, in-sheet account creation and expense breakdown, then contextual tour. Do not add new global modes or duplicate screens.

### D01D — Sheet convenience (source implemented; locally reviewed)
Device-local layout preferences by workspace, selective before/after copy preview and one-step draft undo. [Mission](missions/D01D_SHEET_CONVENIENCE.md). D01E retains unchanged-balance review, inline account creation and expense refinement; no new module or automatic balance posting.
