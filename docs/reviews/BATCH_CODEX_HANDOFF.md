# Consolidated Codex verification handoff — swadhan-integrity

This records the handoff before execution. The [independent engineering
review](SWADHAN_INTEGRITY_VERIFICATION.md) records the results, fixes and open
release gates.

## Scope and baseline
Canonical integration baseline main; active branch swadhan-integrity.
Nine mission commits after main when D02A is applied. Do not force-push,
delete historical commits, reset unrelated local changes or merge until green.
All previous user guides and mission records are in docs/missions and
[USER_GUIDE](../USER_GUIDE.md). D02A is design-only, no v6 implementation.

## Known evidence
Last DEP01 CI 48813366489 failed TS2741 (FirstValue missing canReload);
fix is in D01E. Earlier type failures and browser comparison/mobile failures
were corrected in source, not confirmed by subsequent full suite. No
successful full release run for this branch yet. D01E, SEC02 and D02A have
not been executed locally in the connector environment.

## Codex high-effort review order
1. Inspect main vs current branch, AGENTS.md and all affected code paths;
   reproduce with pinned Node 26, pnpm 12.21.0 and frozen lockfile.
2. Run typecheck, lint, docs:check, fixture generation check, unit tests and
   build. Fix genuine failures, not weaken assertions. Then full production
   Playwright, headed slow-mo family suite if feasible and audit high.
3. Financial integrity: aggregate range paths, stale/full-record state,
   category and account coverage, mobile sticky column, focus after inline
   save, copy draft protection, undo baseline, preference isolation.
   Review D01E confirmation cannot refresh unknown/linked/current marks;
   dated source and estimated-kind preservation; expense breakdown exact
   sum, aggregate replacement with tombstone, no duplicate detailed entries,
   rollback and stale concurrency; in-sheet add cancel/save/persistence.
4. SEC02 security: inspect authenticated header, PBKDF2 parameters,
   independent salt/IV, input caps, byte encoding, no secret persistence,
   wrong password/tamper/invalid inner backup, clean family restore/re-export,
   cancel/atomicity, low-memory/mobile latency. Confirm plaintext legacy
   backup compatibility; ensure UI privacy text distinguishes encrypted
   file vs local database.
5. DEP01: production preview CSP across lazy bundles, charts, worker,
   file downloads, import/restore, browser console/network. Hosted Vercel
   smoke, two-release update and rollback remain separate real-host checks.
   Confirm update prompt never activates on cancellation/dirty book.
6. Review D02A independently with golden examples and existing authority
   boundaries. Record design feedback; do not implement schema v6 yet.
7. Add targeted normal-path/cancel/reload regressions for genuine gaps;
   re-run full gates. Update mission and status with observed evidence,
   exact commands, unresolved limitations and hosted manual checks. Use
   one cohesive verification/fix commit or distinct independently testable
   batches; no per-file commits. Main merge only after user review.
