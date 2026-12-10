# Asset intelligence

[Asset intelligence screen](../../apps/web/src/screens/AssetIntelligence.tsx)
passes explicit scenario inputs to [the M04 engine](../../packages/engine/src/asset-intelligence.ts).
Prefill copies current property and liability observations. Scenario changes
stay in memory and can be exported. Actual records remain independent.

- analyseProperty compares rental purchase, buy vs rent and keep vs sell.
  Initial and monthly budgets are equal. Liquidation deducts friction, taxes
  and debt. Keep vs sell can start underwater.
- comparePrepayment retains the original installment, invests released
  payments and deducts the two remaining balances.
- compareMetals uses the same all-in budget, entry markup, annual drag,
  exit costs, assumed gain tax and non-reinvested coupons.
- projectFixedIncome models cumulative/payout deposits, stub periods and
  inflation-adjusted terminal value.

[Loan amortization](../../packages/engine/src/loan.ts) adjusts the final payment
to repay exact principal. There are no statutory terms, variable rates or
issuer-risk models. Preserve equal resources and the read-only boundary.
See [calculations](../CALCULATION_CATALOGUE.md), [M04](../missions/M04_ASSET_INTELLIGENCE.md),
[golden examples](../examples/m04-validation.md) and
[tests](../../packages/engine/src/asset-intelligence.test.ts).
