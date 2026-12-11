# SEC01B follow-up — Reviewed actions and comparable recorded accounts

## Implementation
- Compare matching projected account identities across consecutive months; retain prior accurate account-only draft comparison, suppress category overrides and mismatched coverage. Separate surplus detail from sticky row headings and constrain mobile heading width.
- Support explicit aggregate-balance tags in the existing registry, alongside quick-setup aggregates. Freeze acknowledgement against reviewed candidate records; no inferred deduction.
- Portfolio link confirmation names selected asset and other same-class unlinked records. Recheck the complete portfolio projection inside the write transaction.
- Repo accepts full reviewed records as well as legacy versions; registry and planning edits, archive/restore and unlink use full record state. Existing import and quick balance state checks preserved.

## Evidence
[Previous run](https://github.com/Amonaval/peersonal-wealth-managment/actions/runs/48803772139) passed install, typecheck, lint, docs, fixture, unit and build. Browser: 34/36, failed matching-account draft comparison (now restored by revised semantics) and mobile edit timeout (sticky heading layout candidate fix). New regression cases for version reuse, manual aggregate tags, portfolio cancel/reload, and mobile layout. Full new CI pending. No local runtime execution.

## User guide
[Steps](../USER_GUIDE.md#sec01b-follow-up--recorded-coverage-aggregate-tags-and-stale-review). Verify using synthetic records only.

## Limits
Unmarked aggregates cannot be reliably inferred. Registry import aggregate-specific warnings, full workspace replacement epochs, valuation form review tokens, planning/standalone portfolio range bounds, historical capture staleness evidence and comparable-only chart series remain open. No schema, backup format or dependency changes. Mobile root cause is a candidate, not confirmed.

## Next
Resolve CI before advancing. D01D high (monthly preferences, selective copy, undo), DEP01 + build identity medium; schedule remaining import/aggregate boundaries as a dedicated follow-up, not silent deduplication.

## December 11 branch review

The browser review exercised manual aggregate acknowledgement, cancelled/reviewed portfolio linking, projected account changes and 390px touch editing. Same-content restore still needs a durable generation for stale commands.
[Project verification status](../PROJECT_STATUS.md).
