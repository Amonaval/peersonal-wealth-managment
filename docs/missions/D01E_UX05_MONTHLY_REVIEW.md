# D01E + UX05 — Monthly review and targeted help

## Changes
Explicit older-known balance confirmation (dated observation, preserves estimated kind and prior history); single atomic save with changed balances and flows. Existing registry drawer reused from sheet for current asset/loan creation; protect unsaved sheet drafts. Optional reconciled expense breakdown replaces only a single monthly aggregate, with archived original, not detailed entries. Contextual explanations of missing, known, dated and linked balances. Welcome update guard fixes DEP01 missing required prop.

## Verification
Prior CI 48813366489 failed TS2741 in FirstValue; correction included. Unit and Playwright regression authored; no local execution. Full batch CI required. See [user guide](../USER_GUIDE.md#d01e--ux05--review-current-balances-and-expenses).

## Limits
No historical unchanged confirmation, no automatic carry forward, no ownership inference, no new tutorial. Expense category editing of existing detailed rows uses existing Financial Planning. Inline creation is disabled during unsaved drafts. No schema change. Five-minute usability target is unmeasured.

## Next
SEC02 high independent; D02A high design only; consolidated Codex review high before merge.

## December 11 branch review

The branch review added an in-place cancellation and aggregate replacement workflow, and transaction regressions for competing breakdowns and overflow rollback. Positive category amounts are validated during review. A known zero remains available as a monthly summary. Opening **Update this month** immediately after an in-sheet save reads the committed records before freezing a fresh review baseline.
[Project verification status](../PROJECT_STATUS.md).
