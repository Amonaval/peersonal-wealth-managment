# Synthetic portfolio walkthrough

In a clean browser profile create an account and equity instrument. Buy 10 units for ₹1,000 dated 2025-01-01 (zero fees). Record price ₹120 on 2026-01-01. Set analysis date 2026-01-01. Expected value ₹1,200, unrealised gain ₹200, XIRR 20%. Record an independent statement balance of 9 units dated 2026-01-01; mismatch +1 unit. For dashboard testing use a current dated price, create a manual equity asset at ₹900, link its position, verify net worth becomes ₹1,200 not ₹2,100. Unlink and verify ₹900 restored. Back up JSON and restore in a separate browser profile. These are synthetic inputs, not actual investment recommendations.

## Same-day cash-flow and ambiguity cases

A ₹1,000 buy and a ₹1,200 mark one year later produce 20% XIRR. An interim ₹0.03
fee and dividends of ₹0.01 and ₹0.02 on the same day net to exact zero.
For annual flows −₹100, +₹230 and −₹132, both 10% and 20% satisfy the return
equation. Wealth OS reports the displayed XIRR as unavailable.
