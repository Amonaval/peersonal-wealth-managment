# M07A — Financial provenance and reconciliation

Status: source and regression cases delivered on a dedicated QA02-based branch; runtime verification pending. No M07B work.

## Before and after

QA02 netWorth exposed counted asset lines and completeness IDs, but not a
liability contribution list, source identity or explicit per-record exclusion
reasons. Web linkedValuations replaced marks but discarded replacement evidence.
M07A adds contribution evidence in the existing calculation branches and a pure
link resolver shared by Overview, snapshot capture and existing scenario copies.
Overview → View calculation exposes dates, sources, values, ownership, exclusions,
replaced manual marks and unlinked positions. Review portfolio links navigates
to the existing explicit mapping workflow. Masking unmounts the detail UI.

Active conflicting mappings now fail closed, exclude both affected manual
representations, and block snapshot capture through existing portfolio issues.
Normal one-to-one writes and backup validation still reject duplicates. Missing
prices never fall back to a replaced manual mark. Unlinked positions are not
added; unverified aggregate overlap must still be reviewed by the user.

## Independent oracle

Synthetic bank ₹5L + property ₹60L + linked 2,000 units × ₹600 = ₹12L + FD ₹8L
= ₹85L. Less debt ₹20L = ₹65L. The superseded ₹10L manual mark and unlinked
₹3L ledger position do not enter wealth. A duplicate active mapping or missing
price excludes the linked balance; after unlink the eligible ₹10L manual mark
returns. Profile 50% of ₹12L and ₹20L debt = negative ₹4L.
See [engine tests](../../packages/engine/src/wealth-links.test.ts) and
[normal-entry browser regression](../../apps/web/e2e/portfolio.spec.ts).

## Evidence and limitations

Remote QA02 baseline verified at b36914576e1e6f5273546946a379b0f700e4887a.
The execution container has Node 22.16.0, no pnpm and cannot resolve GitHub;
no checked-out workspace or runnable browser was available. No frozen install,
typecheck, lint, package tests, build, E2E, audit, docs:check or screenshots are
claimed for M07A. QA02's executed evidence remains historical. Run all gates
before accepting this mission. No schema/dependency changes. Existing cash-flow
plans and scenario copy behavior are not changed; isolation regression remains
to be executed. No historical debt/ownership/link reconstruction or automatic
aggregate overlap detection. Future/superseded valuation history remains in the
registry; the drawer explains effective observations and excluded subjects,
not every historical mark. Ledger evidence uses full position values even in
profile view. Large-ledger performance needs runtime measurement.

## Review hardening

Preserved the concurrently delivered M07A head e328a686b430697e21afe8eaa042eac135cccb98;
this follow-up refines the same workflow rather than replacing it.
Pre-acquisition observations now have a distinct exclusion reason; closed
ledger positions identify ledger-derived zero rather than a price source.
Same-class manual records are surfaced as household review hints, never as
proven duplicates or deductions. Registry navigation is available in the drawer.
With no active links, ordinary overview/snapshot/scenario reads skip ledger
replay; opening the drawer inspects unlinked positions. Masking closes the drawer.
Four additional engine regression cases and pre-link/unlink browser assertions
are authored, not executed. Existing cash-flow and retirement isolation cases
remain required. Independent integer arithmetic checked ₹85L − ₹20L = ₹65L
and the erroneous ₹78L double-count case; this is not engine execution.
Runtime verification remains pending.
