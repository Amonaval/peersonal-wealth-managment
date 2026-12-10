# Wealth OS engineering instructions

## Product and architecture

India-first, local-first and privacy-first. Start with [CODEBASE](CODEBASE.md).
Keep domain and engine pure, persistence in data, import/export in IO and
feature composition in web. Store money as integer paise. Explain dates,
provenance, assumptions and missing data. Use synthetic fixtures. Keep real
financial records, secrets and production credentials out of Git.

## Mission-based delivery

Inspect the current remote HEAD and local changes. Prefer one cohesive mission
commit. Use a small number of independently verifiable commits when a mission
spans distinct batches. Preserve unrelated work and never force-push. Use the
pinned toolchain and frozen install. Report commands and outcomes actually
observed, including gates that could not run.

## Mandatory knowledge synchronization

For every material change, review [CODEBASE](CODEBASE.md), the affected
[area guides](docs/codebase) and the [closure checklist](docs/codebase/10_EXTENSION_PLAYBOOK.md).
Synchronize the impacted architecture, domain model, calculation catalogue,
decisions, status, roadmap, mission records, user guide, release notes,
What's New, tests and validation examples. Update affected records only.
Preserve historical rationale and evidence. Every mission must leave the
codebase understandable without historical chat context. Run pnpm docs:check.

## Financial and data safeguards

Keep tax and market assumptions sourced or clearly user-authored. Preserve
dated records, optimistic concurrency, atomic writes and complete backups.
Reject stale import writes. Cloud calls using user data require explicit consent.

## Design system

Use Mantine, Apache ECharts and Lucide React. Use existing patterns for forms,
charts, feedback and navigation. Verify actual populated desktop/mobile and
keyboard workflows in the running app. Label synthetic examples and keep them
isolated from real workspaces.
