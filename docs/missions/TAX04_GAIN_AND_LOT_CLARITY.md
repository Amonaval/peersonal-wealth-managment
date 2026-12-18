# TAX04 — Realized gains and tax lot understanding

Status: deferred opportunity; evidence and separate approval required. Read [roadmap](../ROADMAP.md) and
[delivery gates](../harness/DELIVERY_HARNESS.md) . No implementation authorization.

## Trigger
Existing investor cannot understand realized/unrealized gains, holding periods or recorded costs. Reuse
[M02](M02_INVESTMENT_LEDGER.md) and [M03](M03_PORTFOLIO_INTELLIGENCE.md) .
## Scope
First explain recorded lots, amounts, relevant dates, fees, closed holdings and coverage. Reconcile
incomplete/source records and corporate actions; do not invent purchase dates or costs. Distinct
taxpayer, realized/unrealized, tax period, applicable methods and source rules. Tax liability unavailable
if missing evidence; historical rule resolution TAX01.
## Acceptance
Known sale proceeds ₹120 less known cost ₹100 and disclosed fees ₹2 gives ₹18 illustrative recorded gain;
missing acquisition cost suppresses computed tax. Transfer is not sale, duplicates/retries do not double
count, correct date and owner. Independent fixture, not a new ledger or broker execution.
