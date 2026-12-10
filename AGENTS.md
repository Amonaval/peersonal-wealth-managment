# Wealth OS engineering instructions

## Product and architecture

India-first, local-first and privacy-first. Start with [CODEBASE](CODEBASE.md).
Keep domain and engine pure, persistence in data, import/export in IO and
feature composition in web. Store money as integer paise. Explain dates,
provenance, assumptions and missing data. Use synthetic fixtures. Keep real
financial records, secrets and production credentials out of Git.

## Consumer-first product rules (mandatory)

Read [consumer-first direction](docs/CONSUMER_FIRST.md) before any UX or feature
work. Design for ordinary Indian savers first, not advanced investors.
Max four primary navigation destinations; immediate value before setup;
plain-language contextual education; advanced tools on demand. Prefer removing
complexity and reusing engines to adding features. No new financial modules
without observed need and explicit reprioritization. Protect mobile startup,
accessibility, privacy, exact financial semantics and offline use.

## Mission-based delivery

Inspect the current remote HEAD and local changes. Prefer one cohesive mission
commit. Use a small number of independently verifiable commits when a mission
spans distinct batches. Preserve unrelated work and never force-push. Use the
pinned toolchain and frozen install. Report commands and outcomes actually
observed, including gates that could not run.

## Lean knowledge synchronization

Update status and actual validation for each material mission. Update CODEBASE
or the affected area guide only when navigation, contracts or architecture
change; update the calculation catalogue when financial semantics change.
Update roadmap/product direction only on priority changes. Other docs only
when affected. Preserve historical evidence; no repeated boilerplate or
mandatory per-feature doc set. Run pnpm docs:check.

## Financial and data safeguards

Keep tax and market assumptions sourced or clearly user-authored. Preserve
dated records, optimistic concurrency, atomic writes and complete backups.
Reject stale import writes. Cloud calls using user data require explicit consent.

## Design system

Use Mantine, Apache ECharts and Lucide React. Use existing patterns for forms,
charts, feedback and navigation. Verify actual populated desktop/mobile and
keyboard workflows in the running app. Label synthetic examples and keep them
isolated from real workspaces.
