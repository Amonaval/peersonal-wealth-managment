# WOW01 — Personal financial clarity on Home

## Outcome
Replace the generic maintenance prompt on populated Home with a compact
read-only explanation: recorded liquid assets; illustrative cash/bank
coverage against the explicit monthly plan; optional recorded/planned income
less outgo when all four operating kinds are present; one contextual action.
Empty Home keeps Quick setup. Existing allocation, charts, monthly data,
provenance, history and balance maintenance remain accessible.

## Semantics
Reuse canonical counted lines, liquidity classifications and cashFlowMonth.
Coverage uses only nonnegative cash/bank lines marked liquid, positive
recorded planned outgo and an expense entry. Known debt requires a planned
loan payment. Missing/stale cash, incomplete wealth, invalid budget and
individual ownership scope withhold coverage. Plan is computed separately
even when current actual entries exist; no actual-to-plan extrapolation.
Label the month and denominator, disclose missing costs/earmarking and
uncertain access. Operating surplus requires income, expense, tax and debt
payment entries in the same view. Actual is month-to-date. Negative and
zero values remain meaningful. No score, advice, automatic transfer, new
schema, dependency or financial authority. Masking unmounts insights.

## Verification
GROW01B full CI passed on 9b657b9 (48872043215). Added pure presentation
tests for actual/plan separation, 0 and positive coverage, missing/stale/
incomplete/profile/loan gates, signed operating difference and action
priority. Extended existing Home tests for empty, debt-only, liquid value,
masking. Added normal browser budget creation, debt gate, 6.0-month ratio,
reload, masking and archive regression. Full candidate Quality gates
pending; local runtime unavailable in connector-only environment.
Physical-device and actual user comprehension remain unmeasured.

## Owner review
Use the [guide](../USER_GUIDE.md): bank ₹3L, FD ₹5L, debt ₹1L; monthly
expense ₹40k plus planned EMI ₹10k gives 6.0 months, not 16 months from
including the FD. Archive EMI and the ratio is withheld. Review Rao
household and individual scopes; mask Home and ensure no insights remain.
Check desktop/mobile presentation and usability.

## Next
Consolidated consumer milestone verification and owner review (Medium),
then GROW02A decision discovery (Medium), BETA01 early-user observation
(Medium). Hosted QA05 evidence remains unconfirmed before wider release.
WOW01 effort: High.

## Consolidated review follow-up
First candidate a0bdd64 passed static, unit and build checks; 44/45 E2E
passed. Budget drawer interaction timed out; audit skipped. See
[consumer milestone review](../reviews/CONSUMER_MILESTONE_REVIEW.md) for
corrective changes, actual screenshot findings and remaining gates.
