# UX03 — Effortless balance maintenance

## Delivered scope
Home and registry share a quick editor. Individual row action or batch grid,
search for larger lists, current/new values, blank means unchanged, zero explicit.
Review before/after, save all in one transaction. Exact paise, today only,
no synthetic ledger entries. Asset observations append, debt version updates
latest state and retains other metadata. Stale baselines, newly linked, archived,
future-dated or excluded assets fail closed. No snapshot rewrite. Cancel
does not save. Existing Excel preview/apply workflow reachable from registry.

Same-class refinement of eligible quick-setup aggregate: split into 2–20 named
positive parts summing exactly to original recorded value. No acquisition or
tax metadata, ownership, transactions or links may be silently reallocated.
First part retains original id and older aggregate observations with explanatory
notes; earlier labels can now use the renamed record. New parts start today,
not inferred purchase dates. No aggregate plus duplicate details. No automatic
matching of other holdings. Unsupported cases require explicit manual review.

Navigation: one expanded group (initial My Money), selecting a page expands its
group, chevron toggles without routing, other groups close. Four primary
destinations remain. No hover-only or double-tap. Mobile drawer uses same state.

## Acceptance and evidence
Prior UX02C run 48656532266 passed typecheck/lint/docs/unit/build, 13/14 browser
cases; remaining case tried to reopen asset drawer during close. Test now
waits for form hidden. New unit and browser regressions cover stale preview,
linked refusal, exact totals, zero, history, split and retry, menu accordion
and mobile save. Current CI and actual screenshot inspection pending.
No new dependencies or schema. Broker-specific import/refinement across
asset classes or linked positions deferred pending redacted real files and
explicit reconciliation design. No novice usability or startup claims.

Initial CI 48658382389 passed install/typecheck; unused-import lint defect
corrected. User requested batched checks rather than per-push CI. No rerun
requested; authored regression cases remain available for the next review.
