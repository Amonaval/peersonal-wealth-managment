# Competitor Analysis: India-first, local-first personal wealth app

Research date: 2026-12-10 (all "accessed" dates below = 2026-12-10).

## Method and honesty notes

- Sources: official product pages fetched via WebFetch. WebSearch was unavailable (tool error), so no third-party reviews, news, or shutdown checks were possible.
- Tag legend: `[V: url]` = read on that official page on 2026-12-10. `[U]` = unverified (from general knowledge or not on the fetched page). Do not rely on `[U]` claims for decisions.
- Pages are summarised by a fetch tool, not read raw. Treat numbers as "as shown on the page that day"; re-check before quoting externally.
- Could NOT verify (fetch failed or page empty): Kuvera current status (page shows only "Kuvera by CRED" title), Trackr+ (domain tried did not resolve; may be wrong URL or discontinued), Value Research (HTTP 403), Moneycontrol (HTTP 403), Ghostfolio pricing page (domain unresolved; GitHub page used instead), Zerodha fee details, ET Money Genius price.

## 1. Landscape summary (one table)

| Product | Type | India fit | Local/offline | Verified pricing |
|---|---|---|---|---|
| INDmoney | Broker + tracker super-app | High | No (cloud) [U] | Per-trade fees only; no subscription shown |
| ET Money | MF/insurance/NPS marketplace + tracker | High | No [U] | Genius price not shown |
| Kuvera | MF platform (by CRED) | Was high | Unverified | Unverified |
| Groww | Broker + MF platform | High | No [U] | Direct MF zero commission |
| Zerodha Console/Coin | Broker back-office + direct MF | High (Zerodha clients) | No | Not verified |
| MProfit | Portfolio accounting for investors/CAs/family offices | High | Cloud login seen | Quote-only |
| Trackr+ | Unverified | Unknown | Unknown | Unknown |
| WealthGamma | Family net worth + Monte Carlo + tax, India | High | Unverified (no account linking) | Free / Rs299 mo / lifetime |
| Value Research | Research + MF tracker | High | Unverified | Unverified |
| Tickertape | Stock research + portfolio tracker | High | No [U] | Rs399/mo, Rs2,999/yr |
| Moneycontrol | Market portal + portfolio | High | Unverified | Unverified |
| Kubera | Net worth tracker (global) | Low-medium | No | $250/yr, $2,500/yr |
| Sharesight | Portfolio + tax reports (global) | Low (India not listed) | No [U] | Free to $31/mo |
| Ghostfolio | OSS portfolio tracker | Low-medium | Self-hostable | Hosted price unverified |
| Wealthfolio | OSS local-first portfolio + planning | Low-medium | Yes | Free; optional paid add-ons |
| Empower | US wealth dashboard + advisory | None | No | Free tools; advisory fee on AUM |
| Monarch | US/Canada budgeting + net worth | None | No | $99.99/yr, $14.99/mo |
| ProjectionLab | Planning/FIRE simulator | Low | Unverified | Free / $129/yr / $549/yr |
| FIRECalc | Historical-backtest retirement calc (US data) | None | Stateless | Price not stated |
| YNAB | Budgeting method app | Low | No [U] | $109/yr, $14.99/mo |
| Actual Budget | OSS local-first budgeting | Low (no India bank sync) | Yes | Not stated; free OSS + 3rd-party hosting |

## 2. Detailed profiles (important products)

### INDmoney
- Target user: Indian retail investor wanting stocks (India + US), MFs, NPS in one app. [V: https://www.indmoney.com, 2026-12-10]
- Value prop: "Your Money Operating System": track investments and net worth, family accounts, plus trading. [V: indmoney.com]
- Strengths: breadth (US stocks, Indian stocks, MFs, F&O, IPO, NPS, ETFs), calculators, screeners. [V: indmoney.com]
- Limitations: tracking is a funnel to its brokerage/distribution products [U]. Planning depth not shown on fetched page.
- Pricing/model: no subscription shown. US stocks 0.25% per trade (max $25) or 0.10% plan; Indian equity 0.1% or Rs20 per order; direct MFs no commission; NPS Rs200 onboarding + 0.20% AUM annually from year 2. [V: https://www.indmoney.com/pricing, 2026-12-10]
- Data ownership: cloud, account-linked [U].
- Learn: family view, single net-worth screen.

### ET Money
- Target: Indian MF/SIP investor wanting guidance. [V: https://www.etmoney.com/, 2026-12-10]
- Value prop: MF investing (1600+ funds) plus FD, bonds, NPS, SIFs, loans against MF, insurance; tools: Portfolio Health Check, Portfolio Fix, Goal Pilot, "Track external mutual funds". [V: etmoney.com]
- Strengths: guided MF workflows (health check, fix); external MF tracking. [V]
- Limitations: Genius paid-plan price/features not on fetched pages; monetisation includes insurance/loan distribution [V: lists term/health insurance and loans; conflict-of-interest inference is [U]].
- Offline/ownership: [U].
- Learn: "portfolio health check" framing as a single actionable report; goal-linked SIP.

### Kuvera
- Status: could not verify. Page title "Kuvera by CRED" only. [V: https://kuvera.in, 2026-12-10 (empty content)]. Do not assume it is shutting down or live; check manually.
- Historically known for free direct MFs and goal planning [U].

### Groww
- Target: first-time/mass Indian investors. [V: https://groww.in/mutual-funds, 2026-12-10]
- Offers stocks, ETFs, IPOs, F&O, commodities, direct MFs (zero commission), fund screener/compare, "Track Funds" import by email + OTP. [V]
- Limitations: tracking exists to feed its platform [U]; fetched page inconsistent on min SIP (Rs100 vs Rs500). [V]
- Learn: OTP-based MF import (CAS-style) as the lowest-friction onboarding for MFs.

### Zerodha Console / Coin
- Console = central dashboard with reports/visualisations for Zerodha account; Coin = commission-free direct MFs, delivered to demat. [V: https://zerodha.com/products/, 2026-12-10]
- Limitations: only useful to Zerodha clients; no fee numbers verified.
- Learn: Zerodha tradebook / P&L / tax-P&L exports are the de facto import format for many Indian users (WealthGamma imports Zerodha tradebooks [V: wealthgamma.com]).

### MProfit
- Target: "Astute Investors, Family Offices, Wealth Managers, CA and Trusteeship Firms." [V: https://www.mprofit.in/pricing, 2026-12-10]
- Pricing: quote-request form only; no public prices. Cloud login at cloud.mprofit.in. [V]
- Strengths/limits beyond the above: [U] (known as deep portfolio accounting incl. capital gains for Indian assets; not verified here).
- Learn: the pro/CA segment pays for accuracy of capital-gains and multi-entity accounting. Treat as the depth benchmark.

### WealthGamma (closest direct comparator)
- Target: Indian families wanting one view across members. [V: https://www.wealthgamma.com, 2026-12-10]
- Value prop: net worth for stocks, MFs, gold, PPF, FDs, property, loans without linking bank/broker; Monte Carlo (1,000 paths) retirement projections; goals with inflation-adjusted SIP needed; tax engine (FIFO, LTCG/STCG, Rs1.25L LTCG exemption, per-PAN, tax-loss harvesting, sell preview); dividend calendar; imports of Zerodha tradebooks, CAMS/NSDL statements, broker CSVs. [V]
- Pricing: Free (1 portfolio, 20 holdings); Pro Rs299/month (14-day trial); Lifetime from Rs4,999 (first 200). [V]
- Gaps vs our idea: whether data is stored locally/encrypted is not stated on the page [U]. Treat as a serious competitor; our claim of novelty must not rest on "India family net worth + tax + Monte Carlo".

### Tickertape
- Target: Indian self-directed equity investors. [V: https://www.tickertape.in/pricing, 2026-12-10]
- Pro: Rs399/mo, Rs899/3 mo, Rs2,999/yr; features: multi-asset portfolio analysis, link multiple demat accounts, benchmark comparison, diversification score, red-flagged assets, data export, ad-free. [V]
- Learn: diversification score and "red flag" alerts are what paying users value in tracker tiers; price anchor for India subscriptions (~Rs250-400/mo).

### Value Research / Moneycontrol
- Both returned HTTP 403. No claims verified. [U] Known generally as research/news portals with portfolio trackers; verify manually before citing.

### Trackr+
- Could not verify existence or features (domain tried did not resolve). May be discontinued, renamed, or wrong URL. Excluded from conclusions.

### Kubera
- Target: HNW/global multi-asset tracking incl. private investments, trusts, entities. [V: https://www.kubera.com, 2026-12-10]
- Plans: Essentials $250/yr (2 portfolios, 2 users, 1GB docs, 5,000 AI agent ops/day); Black $2,500/yr; 14-day trial. [V]
- Distinct features: ownership tags rolling up only your share of entities, dead man's switch delivering portfolio to chosen people, works with AI assistants (Claude/ChatGPT/Grok), "doesn't sell data or run ads." [V]
- Limits for India: India-specific support (MF CAS, PAN-wise tax, EPF/PPF) not shown. Price very high for Indian retail.
- Learn: dead man's switch / inheritance handover is a real, paid-for feature.

### Sharesight
- Plans: Free (no tax reports), Starter $7/mo annual, Standard $18/mo, Premium $23.25/mo. Regional sites: Global, AU, CA, EU, NZ, UK, US; India not listed. [V: https://www.sharesight.com/pricing/, 2026-12-10]
- Learn: tax reports are the paywall line.

### Ghostfolio
- OSS (AGPLv3), self-host via Docker (needs PostgreSQL + Redis), PWA, performance (incl. dividends), static risk analysis, import/export, experimental MCP server; official hosted "Ghostfolio Premium" (price not on fetched page). [V: https://github.com/ghostfolio/ghostfolio, 2026-12-10]
- India: Indian MF/NAV and tax-lot support not shown [U].
- Learn: AGPL + hosted-premium is a proven OSS monetisation; but self-host stack (Postgres+Redis) is too heavy for non-technical Indian users.

### Wealthfolio (closest local-first comparator)
- Free, open-source, local-first, no account needed; desktop (mac/Win/Linux), mobile (iOS/Android), Docker self-host. Tracks investments, net worth (property, cash, crypto, debts), spending/budgets, goals and FIRE planner; AI assistant with MCP / local model / bring-your-own key and per-provider data controls; add-ons. [V: https://www.wealthfolio.app, 2026-12-10]
- Optional Wealthfolio Connect from $2.99/mo (broker imports, encrypted device sync, household view); broker imports from $7.99/mo; household sharing $12.99/mo. [V]
- India: not stated; Indian MF/CAS/tax unlikely [U]. This is the strongest proof that "local-first + AI + planning" exists; it is not India-specific.
- Learn: monetise sync/imports, keep core free; bring-your-own-key AI with granular data permissions.

### Actual Budget
- Local-first envelope budgeting; works offline; background sync; self-hostable sync server with optional end-to-end encryption; net worth and cash-flow reports; bank sync via GoCardless (EU/UK) or SimpleFIN (US/Canada); imports QIF/OFX/QFX/CAMT.053/CSV; developer API; license not stated on page. [V: https://actualbudget.org, 2026-12-10]
- India: no India bank sync listed. [V (absence)]
- Learn: optional E2E-encrypted sync server; import-format breadth; undo/redo.

### ProjectionLab
- Basic free (forecasting, planning, Monte Carlo, historical backtesting); Premium $129/yr (cash-flow, tax optimisation, withdrawal strategies, estate, multiple plans, international planning); Pro $549/yr for advisors. Users need not link accounts; storage model not stated. [V: https://projectionlab.com/pricing, 2026-12-10]
- India: "International Planning" listed; India tax modelling not verified [U].
- Learn: free core simulator + paid depth; scenario comparison; no account linking required.

### FIRECalc
- Historical backtest from 1871 (US data; data through 1/1/2026), success rate across every start year, spending models (constant, Bernicke, % of portfolio), pensions/other income, does not store entered data; price not stated. [V: https://firecalc.com, 2026-12-10]
- India: US-based data; no Indian return history. Learn: show "success across all historical start years" instead of one average-return line. Indian long-history data (Sensex/Nifty, CPI, gold) is limited, so a backtest needs careful sourcing [U].

### YNAB
- $109/yr or $14.99/mo, 34-day trial; zero-based "give every rupee a job"-style method ("What's it for?"); prices in USD. [V: https://www.ynab.com/pricing, 2026-12-10]
- Learn: methodology + habit is the product; not portfolio-oriented.

### Monarch
- Core $99.99/yr or $14.99/mo; Plus $199.99/yr (forecasting, multi-income, deeper investment analysis); ad-free; supported countries not listed (has a Canada page). [V: https://www.monarch.com/pricing, 2026-12-10]
- India: bank aggregation is US/Canada oriented [U].

### Empower
- Free tools: Retirement Planner, Net Worth, Budgeting, Portfolio Analysis, Savings Planner, Debt Paydown, Emergency Fund; advisory fees on assets (Personal Strategy for $100k+, Private Client $1M+); site discloses lead-referral compensation conflict. [V: https://www.empower.com/, 2026-12-10]
- Learn: free dashboard exists to funnel to advisory; a cautionary model for trust. Not applicable in India.

## 3. Cross-cutting observations (from verified data only)

1. India incumbents (INDmoney, ET Money, Groww, Zerodha) monetise via brokerage/distribution/NPS/insurance, so tracking is bundled with selling. [V: INDmoney and ET Money pages list those products.] Whether this creates conflicts of interest is an inference, not verified.
2. Pure-play India trackers with paywalls: Tickertape Rs399/mo [V], WealthGamma Rs299/mo [V], MProfit quote-only [V].
3. Local-first exists (Wealthfolio, Actual Budget) but neither lists India-specific support. [V: absence on fetched pages]
4. WealthGamma already covers India family net worth, per-PAN tax, Monte Carlo, CAS imports. [V]
5. Tax reports are consistently the paywall line (Sharesight, WealthGamma). [V]
6. Sharing/inheritance (Kubera dead man's switch; Wealthfolio household sharing) is a paid feature. [V]

## 4. What to borrow

- Import-first onboarding, no bank linking: CAMS/KFintech CAS, NSDL/CDSL statements, Zerodha tradebooks/Console exports, generic CSV (WealthGamma, Groww OTP import, Actual import breadth).
- Per-PAN, per-member views with FIFO LTCG/STCG and tax-loss harvest preview (WealthGamma).
- Manual asset classes common in India: PPF, EPF, NPS, FDs, gold, property, loans (WealthGamma, INDmoney NPS).
- One-screen "portfolio health check" with a few actionable flags (ET Money Portfolio Health Check; Tickertape diversification score/red flags).
- Free core + paid depth/sync (Wealthfolio, ProjectionLab, Sharesight).
- Bring-your-own-key / local-model AI with per-provider data permissions (Wealthfolio).
- Optional end-to-end encrypted sync (Actual Budget).
- Historical-scenario retirement view alongside Monte Carlo (FIRECalc, ProjectionLab).
- Inheritance/handover package (Kubera). Candidate for later, not MVP.

## 5. What not to copy

- Bundled brokerage/insurance/loan selling inside the tracker (INDmoney, ET Money, Empower's lead-referral conflict). It undermines trust for a local-first positioning.
- Bank/broker account aggregation APIs in v1 (cost, compliance, fragility; also contradicts local-first). Account Aggregator integration is [U] and should not be assumed feasible.
- Self-host stack requiring Postgres/Redis/Docker (Ghostfolio) for mainstream Indian users.
- Kubera-level price ($250 to $2,500/yr) for Indian retail.
- Full budgeting/envelope system (YNAB, Actual, Monarch) and trading. These are different products.
- USD-centric retirement logic (FIRECalc, ProjectionLab defaults, Empower IRA/401k concepts).

## 6. Where the product can differentiate

Evidence-based gaps only; none is a claim that "nobody does this".

1. Local-first + India-specific together. Verified: Wealthfolio/Actual are local-first but list no India support; WealthGamma is India-specific but its page does not state local storage. A product that does both is not shown by these pages, though other products may exist that were not surveyed.
2. Explainable calculations. Show formulas, lot-matching, and assumptions for LTCG/STCG, XIRR, and projections, so users and CAs can audit them. (MProfit's depth is the bar; its transparency is [U].)
3. Neutral advice posture: no products for sale, no referral income. Verifiable by design and by stating revenue model upfront.
4. Data-quality honesty: flag stale prices, unmatched transactions, missing cost basis, import gaps before showing totals.
5. Privacy-preserving AI (BYO key/local model, explicit field-level disclosure), as Wealthfolio shows is feasible, applied to Indian documents (CAS, Form 26AS/AIS [U]).
6. Document vault + family handover (Kubera-style), priced for India. Later phase.

Risk: WealthGamma could add local storage, or Wealthfolio could add India support. Differentiation must rest on execution quality (import accuracy, tax correctness), not on an unoccupied category.

## 7. What users would pay for

Evidence is price anchors, not willingness-to-pay studies (none verified). Anchors: Tickertape Rs2,999/yr, WealthGamma Rs299/mo (lifetime from Rs4,999), Wealthfolio Connect $2.99/mo, Sharesight $7/mo, ProjectionLab $129/yr. Most plausible paid items (inference from where competitors paywall):
- Capital-gains/tax reports (ITR schedule CG-ready exports) per PAN.
- Automated/assisted imports and updates (CAS parsing, broker files).
- Encrypted multi-device/family sync.
- Deeper planning (goals, scenarios, tax-aware withdrawals).
- Handover/vault.
Free tier should keep core tracking local and unlimited, to earn trust. A sensible hypothesis is Rs150-300/month or Rs1,500-3,000/year [U: hypothesis to be tested, not evidence].

## 8. MVP guardrails (keep scope tight)

In: import (CAS, Zerodha tradebook, CSV) -> normalised holdings/transactions -> net worth with manual assets (FD, PPF/EPF/NPS, gold, property, loans) -> XIRR and allocation -> FIFO capital gains per PAN -> 1 goal/retirement projection (Monte Carlo) -> data-quality panel -> local encrypted storage and export.

Out of MVP: trading, MF purchase/distribution, bank/Account Aggregator linking, budgeting/expense tracking, cloud sync, AI chat, advisor/CA portal, inheritance vault, stock research/screeners, social features.

Validate before building more: (a) can we parse CAS/tradebooks to CA-acceptable accuracy; (b) do 10-15 target users say they would pay for tax reports + family view; (c) re-check WealthGamma storage model and Kuvera/Trackr+/Value Research/Moneycontrol status manually.

## 9. Open verification items

- Kuvera current status and features. Trackr+ existence/URL.
- Value Research, Moneycontrol portfolio features and pricing (403).
- ET Money Genius price/features; Zerodha Console tax-P&L specifics.
- Ghostfolio hosted price (https://ghostfol.io/en/pricing not reachable via the fetch tool; ghostfolio.org was a wrong domain).
- WealthGamma data-storage and security model.
- Indian regulatory constraints (SEBI, RIA rules, DPDP Act) for any advice-like output: not researched here [U].
