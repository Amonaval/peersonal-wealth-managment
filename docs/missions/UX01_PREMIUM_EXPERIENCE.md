# UX01 — Premium product experience

Status: source implementation delivered; dependency lockfile and runtime validation pending.

## Delivered
Mantine provider, responsive AppShell/sidebar, Lucide navigation, explicit light/dark toggle (light default), common Paper/Title/Alert/Progress, refined visual tokens, dashboard allocation doughnut and recorded snapshot line charts, portfolio concentration bars, privacy-aware charts, onboarding import/add actions, asset/liability/valuation drawers. Corrected M03 missing bonus-lot sequence. Existing data model and financial logic preserved.

## Install and validation
User explicitly approved leaving pnpm-lock.yaml unchanged because the execution environment cannot resolve npm. Run pnpm install --no-frozen-lockfile once locally, then pnpm typecheck, pnpm lint, pnpm test, pnpm build, pnpm test:e2e. Commit the regenerated lockfile in the next consolidated QA batch. Frozen CI unchanged and expected to fail until lockfile is regenerated. No build, tests or screenshots independently verified in this execution.

## Demo
Use the two synthetic Excel workbooks supplied in chat. They remain outside Git by user request. Import via Backup & export, preview and apply in separate browser profiles. Excel does not include investment ledger or snapshot history; capture snapshots and enter example investments independently. Never fabricate historical net worth from asset-only valuations.

## Remaining
Complete migration of investment/portfolio entry forms and tables, isolated in-app demo workspaces with ledger and snapshots, design playground, local font bundle, accessibility and desktop/mobile screenshot review, full QA01 financial integrity and runtime validation. Native controls retained where existing form semantics matter. Do not rate visual quality before actual runtime review.


## QA02 follow-up

QA02 regenerated the lockfile, exercised Chromium layouts and fixed keyboard/accessible input controls and masking navigation. Original handoff notes reflect conditions at the time. [Evidence](../audits/QA02_ENGINEERING_AUDIT.md).
