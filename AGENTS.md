# Wealth OS engineering instructions

## Product and architecture
India-first, local-first and privacy-first. Preserve package boundaries: domain and engine are pure; data owns persistence; IO handles import/export; web composes UI. Financial money is integer paise. Explain dates, provenance, assumptions and missing data. No real user financial information, secrets or production credentials in Git.

## Mission-based delivery
One cohesive mission = one commit. No task-level commits, interim documentation commits or unnecessary branches. Read the current repository head and mission before changing code. Bundle related implementation, fixes, tests and docs. Do not force-push. Verify as much as the runtime permits and disclose every unexecuted gate. A written test is not a passing test. The user has approved local runtime validation by them and periodic Codex quality gates when this environment cannot run dependencies.

## Closure
For each mission: implementation, tests, validation results, user guide, demo/playground where useful, What's New, project status, roadmap, decision log, risk register and release notes. Mark deferred work and limitations explicitly. Avoid repeated planning/approval for reversible engineering decisions.

## Safety
No fabricated market data, tax rules or performance history. Never treat disclaimers as compliance. Reject stale import writes; preserve dated valuations and backups. No cloud calls with user data without explicit consent. Do not introduce dependencies unnecessarily.

## Design-system-first requirement
Before implementing any new product UI, select a mature, accessible component library and establish its theme, application shell, common interaction patterns and realistic demo states. Use a mature chart library for analytical products. Wealth OS standard: Mantine and Apache ECharts. No parallel design systems or unnecessary scratch-built primitives. Validate the actual populated desktop/mobile experience; do not claim visual quality from source alone.
