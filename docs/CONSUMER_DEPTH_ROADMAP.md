# Consumer depth roadmap — proposed sequencing

User direction: deepen recurring value through money movements, monthly wealth book,
income/expense tracking, wealth attribution, contextual investment education,
statement import and retirement decisions. This is planning, not implemented
functionality. Existing consumer-first rules and release gates remain.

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

## D02 — Money movements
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
Review D01 locally; refine the sheet before D02. D02 requires explicit accounting
design and batched financial checks before D03 attribution claims. D04 can
ship selectively once sources verified; D05 requires real format samples.
Beta observations and consolidated Codex review continue in parallel with
planning; no broad new modules or speculative integrations. No current tests
run for this planning-only change.