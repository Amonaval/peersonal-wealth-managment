# Wealth OS — Product Plan v2 (historical catalogue)

**Current governing direction:** [Product harness](harness/PRODUCT_HARNESS.md) and [active roadmap](ROADMAP.md).
The original investor-first personas, MVP and expansion order below are retained
as historical rationale, not active commitments. Initial discovery focuses on Indian working professionals and households;
other users retain access. The detailed catalogue below is historical, and no
item authorizes implementation.

This consolidated product plan supersedes the V1 plan. The feature table describes intended scope. See [implementation status](PROJECT_STATUS.md), [decisions](DECISIONS.md) and [roadmap](ROADMAP.md).

## 1. Vision
An India-first, privacy-first **financial operating system for an individual or family**: one consistent, explainable model connecting assets, liabilities, income, expenses, returns, taxes, obligations and goals. The differentiator is **model accuracy and interconnectedness**, not feature count.

A user must be able to answer: what do I own/owe; how is it allocated; how did it change and *why*; what is my liquidity and risk exposure; are my goals funded; can I step down from full-time work in stages; what do big decisions mean over 5–30 years.

Non-goals: brokerage, product distribution, transaction execution, ads, selling user data, a trading app, arbitrary composite scores.

## 2. Principles
1. Local-first; fully usable offline after install. Cloud is optional and never required.
2. User owns data: lossless JSON backup + human-readable Excel.
3. Explainable: every key number shows meaning, formula, inputs, source, last-updated, and what is estimated.
4. No false precision: no hidden-weight scores; completeness/confidence shown; missing data is never silently substituted.
5. Rules are versioned and sourced; historical events use historical rules.
6. Calm, trustworthy UI over decoration. No confetti, no artificial urgency, no red/green-only signals.
7. India-first (INR, FY Apr–Mar) without blocking future international support (currency on every monetary record).

## 3. Personas and journeys
- **Self-directed investor (primary):** imports tradebook/CAS, wants true XIRR, tax lots, reconciliation, allocation, rebalancing.
- **Planner / FIRE-minded professional:** models staged transition (employment → consulting → partial → full), obligations, bridge years.
- **Household manager:** spouse/parents/children profiles, shared assets without double-counting, permissioned views.
- **Privacy-conscious saver:** wants zero cloud, one file they control.

Core journey: onboard (sample data or blank) → add/import assets & liabilities → see net worth with data-quality indicators → track over time (snapshots) → import transactions → reconcile → analyse allocation/returns → plan goals/retirement → rebalance → review decisions.

## 4. Feature catalogue (priority P0–P3; full dependencies in ROADMAP.md)
| Area | Capability | Pri |
|---|---|---|
| Foundations | Domain model, calc engine, Dexie, migrations, JSON backup, Excel/CSV framework, reference-data framework, PWA offline, tests | P0 (M00 – built) |
| Wealth core | Asset/liability registry, custom classes, valuations with source/date, net worth, allocation, snapshots, data-quality indicators, onboarding + sample data | P1 |
| Cash flow | Income/expense tracking, categories, savings rate, recurring items | P1 |
| Health view | Independent dimensions (liquidity, emergency fund, savings rate, debt burden, allocation, diversification, insurance, retirement readiness, goal funding, resilience); no aggregate by default | P1/P2 |
| Investment ledger | Multi-account, transactions, corporate actions, tax lots, transfers, history after sale | P1/P2 |
| Importers | Generic CSV/XLSX with mapping UI; 1–2 representative equity/MF formats (chosen from real user samples) | P1/P2 |
| Reconciliation | Missing/duplicate txns, quantity & cost-basis mismatches, corporate-action gaps, stale data; report with type, account, source, confidence, suggested fix | P1/P2 |
| Performance | XIRR, CAGR, TWRR, realised/unrealised, dividend-adjusted, benchmark (documented method), attribution, fees | P2 |
| Exposure | Cap/sector/industry, MF look-through & overlap, concentration, drawdown/volatility where data supports | P2 |
| Real estate | Three lenses (financial / liquidity-risk / lifestyle — never merged), buy-vs-rent, prepay-vs-invest, keep-vs-sell | P2 |
| Gold & metals | Jewellery, coins/bars, ETF/FoF, SGB (existing/secondary), silver; sliders, break-even, date-correct tax | P2 |
| Retirement & protection | EPF, PPF, NPS, SSY, LIC, term, health: limits, lock-ins, tax (versioned), educational, no universal recommendations | P2 |
| Goals & obligations | Library (education, marriage-if-modelled, parents' care, healthcare reserve, home, vehicle, business, sabbatical, travel, debt payoff, custom); amount/date/inflation/priority/funding source; fractional allocation (no double counting) | P2 |
| Rebalancing | User-defined targets; absolute/relative bands; 4 scopes (household, investable, retirement, goal); new-money-first; tax/cost/liquidity-aware | P2 |
| FIRE / phased retirement | Stage timeline, per-stage income/expense, withdrawal strategy, sequence risk, Monte Carlo (not a guarantee), bridge years, scenario compare, illiquid-asset treatment chosen by user | P2 |
| Attribution & journal | "Why did net worth change by ₹X" (contributions, appreciation, dividends, interest, rent, debt reduction, realised, withdrawals, taxes/fees, FX); decision & thesis journal vs outcomes | P2 |
| Family | Roles: legal/economic/tax owner; per-profile privacy | model P0, UI P3 |
| Cloud sync | Opt-in, op-log based, conflict-aware | P3 |
| AI explanations | Opt-in, per-request consent, BYO key | P3 |
| Market data / AA | Only after licensing/partner review | P3 |

## 5. Differentiation (evidence-based; see COMPETITOR_ANALYSIS.md)
The combination of *local-first data ownership + India-specific instruments/tax + ledger-grade reconciliation + staged retirement planning* is the intended niche. Individual pieces exist elsewhere (e.g. India-specific tax tools, local-first trackers, FIRE planners); we do **not** claim uniqueness of any single feature. The competitor document flags where an incumbent could close the gap.

## 6. MVP definition
MVP = P0 + P1 (+ first importer and reconciliation slice from P1/P2): a user can record everything they own/owe offline, see net worth and allocation with honest data-quality indicators, track history, import an equity/MF file, reconcile it, and back up/restore losslessly.

## 7. Success measures (qualitative until real users)
Track lossless backup fixtures, independently derived calculation values, seeded reconciliation discrepancies and offline workflows. [QA02 evidence](audits/QA02_ENGINEERING_AUDIT.md) records the checked scenarios.
