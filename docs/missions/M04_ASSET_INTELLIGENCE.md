# M04 — Real estate, precious metals and fixed income

Status: source implementation delivered; independent runtime verification pending. One mission commit. No new dependencies or DB schema changes.

## Delivered
- Pure engine: monthly equal-budget property decisions (rental buy vs invest, own-use buy vs rent, existing rental keep vs sell), amortisation, terminal liquidation, cash flows, illustrative taxes, initial rental yields, equity XIRR with ambiguity guard. Separate financial, risk/liquidity and qualitative lifestyle lenses. Appreciation sensitivity.
- Prepay vs invest: equal capital and monthly payment capacity, original EMI retained, freed EMI invested, outstanding debt deducted, interest saved and payoff month.
- Gold and silver: physical jewellery/bars, ETF/fund, existing/secondary SGB scenario; entry markup, annual drag, exit cost, simplified gain tax and coupon/tax, break-even and proceeds. Editable assumptions rather than market/issue quotes.
- Fixed income: cumulative/payout deposits, annual/half-yearly/quarterly/monthly nominal compounding, stub periods, assumed effective tax, purchasing power and terminal growth.
- Mantine scenario workspace, ECharts line/bar charts, tables, synthetic defaults, explicit property/loan prefill and JSON exports. Disabled under balance masking. No actual wealth mutations. No hidden composite score.
- Regression cases for budget equivalence, principal repayment, rent/vacancy/tax, negative sale equity, prepayment, metal costs, deposit compounding and validation.

## Verification
Remote QA01 workflow 48545295499 failed at frozen install; subsequent gates skipped. User previously approved local lockfile regeneration; main still has old lockfile. No new dependencies introduced. M04 tests authored but not run here. No claim of verified build, charts, screenshots or financial audit.

## Limitations and follow-up
No persisted scenario library, historical scenario editing/import, automatic property-to-loan linking, real market data, verified tax rates/holding periods, stamp-duty schedules, GST, exemptions, depreciation schedules, variable loan rates, prepayment fees, bond YTM/credit modelling, issuer-specific SGB cash flows or fixed-income ladder. Property basis and effective taxes are simplified scenario assumptions; owner-use utilities/deposits/moving costs can be entered as aggregate assumptions but are not individually modelled. Cash flows are monthly, not exact transaction dates. No forecast guarantee. Scenario export is not lossless app backup. Complete QA01 independent audit and lockfile regeneration before a public release.

## Acceptance
Run all workspace gates, verify synthetic examples in docs/examples/m04-validation.md, review responsive visual experience, validate no writes to actual net worth after scenario editing and export. Run regression tests for M00–M04.


## QA02 follow-up

QA02 executed the scenario tests and browser tabs and added an underwater keep/sell benchmark. [Evidence](../audits/QA02_ENGINEERING_AUDIT.md).
