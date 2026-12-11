# D01C — Sheet-linked trends and save integrity

User reported lost inline edits after save. Source-level defects addressed:
active cell buffer was separate from staged drafts; review could omit the
last cell and discard reset to an older reactive read. Active editor flushes
before review; blur stages valid edits; invalid input blocks review. Save
checks every requested persisted amount inside the outer transaction before
commit, then returns fresh data. Generation-tagged query avoids showing the
previous result after save. Error preserves the staged draft.

Optional trend panel consumes the exact displayed sheet matrix before transpose.
Select up to eight series, balance or relative balance change, 6/12/36 months
or up to 120 months. Missing values are gaps; no interpolation. Relative
baseline must be positive; not investment returns. Full-screen graph and
month jump, keyboard-accessible month selector. Drafts explicitly included.
No new dependencies or schema. Remaining in-sheet account creation and
categorized expense refinement deferred. Browser regression authored for
mixed-month save, active input, chart and reload. Not executed; no confirmed
runtime fix or recovery of prior unsaved amounts. User local verification and
consolidated review required.

QA03 exercised chart mounting from draft rows, relative mode, full-screen and
reopen persistence. Absolute trend points use integer paise with exact formatted
tooltips. Missing periods remain gaps and a positive starting balance is
required in relative mode. See the [QA03 review](../reviews/QA03_CONSOLIDATED_REVIEW.md)
for executed coverage and open chart accessibility checks.
