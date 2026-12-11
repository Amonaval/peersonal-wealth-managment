# SEC01B — Financial clarity, first slice

## Changes
Registry Add asset flags active quick-setup aggregates in the selected root asset class. Save requires explicit separate-money confirmation; the transaction rechecks candidate IDs and versions. Reuse the existing split/update path rather than guessing duplicates. Monthly Book Change is withheld when consecutive periods cannot demonstrate matching known account coverage; corrected and category-only history and historical profile comparisons are conservatively unavailable. Row notes list missing inputs for recorded surplus. Charts clarify differing coverage.

## User verification
See [user guide](../USER_GUIDE.md#sec01b--review-overlap-and-monthly-comparisons). Use synthetic setup and confirm the warning, rejection, explicit save and reload. Check monthly Change and missing surplus explanations.

## Evidence and limits
Tests authored: quick-setup overlap rejection and persistence, missing comparison/surplus UI, pure comparison boundaries. Full CI pending. This is a first slice: manual aggregates without quick-setup tags, imported overlaps, linked-position overlap confirmation, exact historical coverage and revision detail, chart comparable-only mode, workspace replacement conflicts and planning aggregate limits are not solved here. No schema, formula or dependency change.

## Next
SEC01B follow-up high: remaining overlap and stale/conflict cases, based on review; D01D high: monthly sheet preferences, copy selection and undo; DEP01 + release identity medium. Do not merge until gates pass.

## December 11 branch review

Chromium exercised rejection without separate-money acknowledgement, successful explicit save and reload, and the visible missing-surplus and comparison states.
[Project verification status](../PROJECT_STATUS.md).
