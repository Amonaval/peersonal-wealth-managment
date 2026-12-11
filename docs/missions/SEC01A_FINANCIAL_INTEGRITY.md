# SEC01A — Financial integrity

## Changes
Canonical current counted-wealth range guard in transactional registry, balance, ledger, mapping, price and registry import writers. Backup inspection checks current wealth and corrected historical month totals using shared projection. Reviewed archive/restore versions in registry, planning and unlink. No dependency, schema or backup version change. Also fixes old branding locator and waits for focus in family transfer.

## User verification
See [user guide](../USER_GUIDE.md#sec01a--financial-integrity-and-rejected-saves). Verify normal save, reload, archive and restore; test overflow only in isolated synthetic workspace. Rejected writes must preserve previous records. Existing family transfer covers ordinary round trips.

## Evidence and limits
[CI 48800670163](https://github.com/Amonaval/peersonal-wealth-managment/actions/runs/48800670163) passed install, typecheck, lint, docs, fixture check; 159/160 unit tests passed. All new IO regressions passed. Existing balance test expected the prior error wording; assertion updated in consolidated commit, rollback assertions retained. Build/browser/audit skipped; fresh full CI required. Focus timing fix is still unverified. Future-dated projections, workspace-replacement conflict tokens, other planning/portfolio aggregate limits and independent runtime audit remain open.

## Next
SEC01B high (overlap and coverage), D01D high (sheet convenience), DEP01 + build identity medium. Do not batch financial correctness with large UX changes.

## December 11 branch review

The branch review exercised blocked household overflow, atomic import and restore rejection, and stale record actions. The range guard now includes future booked peaks, using counted linked positions independently from standalone portfolio analytics.
[Project verification status](../PROJECT_STATUS.md).
