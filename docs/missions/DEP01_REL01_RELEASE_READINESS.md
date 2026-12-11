# DEP01 + REL01 — Deployment and release engineering

## Changes
- Root Vercel static project configuration, monorepo build/output and security
  headers; production preview enforces the same CSP/security headers.
- Public version, channel, source revision and build time in About; What's new
  explains D01D and integrity changes. No schema or backup identity changes.
- Existing prompt-based PWA update flow now requires explicit confirmation,
  respects Monthly Book leave guard, warns about other tabs and reports errors.
- Fix D01D boolean setter compile regression; no layout semantics weakened.
- Deployment runbook and production-preview security/offline regression.

## Verification
[Previous D01D CI](https://github.com/Amonaval/peersonal-wealth-managment/actions/runs/48812304624)
failed TypeScript (boolean setter invoked as updater); later gates skipped.
Correction authored. New full CI pending. Brand test checks build identity
after reload; release test checks preview headers, CSP violations, network
requests and saved offline data. Existing browser suite retained.
No local execution or live Vercel deployment performed.

## User guide
[Usage](../USER_GUIDE.md#dep01--rel01--app-version-and-safe-updates).
[Deployment runbook](../DEPLOYMENT.md).

## Limits
Hosting configuration is not proof of applied headers. Actual preview/production
deployment, installability on physical phones, two-release update, rollback,
full network/console review and legal launch gates remain open. Prompt checks
Monthly Book and asks confirmation globally; not a comprehensive cross-tab
dirty guard. CSP allows inline styles for Mantine/ECharts; no inline scripts.
At the DEP01 handoff all backups were plaintext. SEC02 adds a separate encrypted export. No financial API or new dependency.

## Next
Green CI and local review first. D01E high (unchanged-balance review and inline
registry journey), UX05 targeted contextual help with D01E if scope permits,
SEC02 high independent (encrypted backup). DEP01 hosted closure requires
access to existing Vercel project and actual smoke evidence.

## December 11 branch review

The branch review extended local coverage to exact policy and worker/manifest cache headers, populated charts and file workflows under CSP, and a two-revision worker test for Later, cancellation and approved activation. The public Vercel origin did not return the configured headers on the three checked routes; hosted release verification remains open.
[Project verification status](../PROJECT_STATUS.md).
