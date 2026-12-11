# Testing and quality

[CODEBASE](../../CODEBASE.md) lists commands. [CI](../../.github/workflows/quality.yml)
uses Node 26, exact pnpm, frozen install, typecheck, lint, unit tests, build,
browser and high-severity dependency audit. The link checker uses Node only.

[Vitest config](../../vitest.config.ts) selects package and app tests.
[fake-indexeddb setup](../../vitest.setup.ts) enables persistence tests.
[Playwright](../../playwright.config.ts) uses a production preview and bundled
Chromium by default. [Browser cases](../../apps/web/e2e) use isolated local data.
The [family verification guide](../examples/FAMILY_VERIFICATION.md) documents
the reusable synthetic backup, headed Chrome and slow motion, the flow coverage
matrix, and the checks for each user-facing round.

Independently derive financial values. Check rounding, timing, stale data,
missing data and extreme values. Exercise historic schemas, checksum validation
and rollback. Use [synthetic examples](../examples) and record executed results,
counts and gaps in [the QA02 report](../audits/QA02_ENGINEERING_AUDIT.md) or the
current mission. Remaining priorities include cross-browser PWA, larger
workspaces and assistive technology coverage.
