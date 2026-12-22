# Swadhan engineering instructions

## Mandatory start gate (December 18, 2026)

Read the active [roadmap](docs/ROADMAP.md), [product harness](docs/harness/PRODUCT_HARNESS.md)
and [delivery harness](docs/harness/DELIVERY_HARNESS.md) before any mission.
The active mode and exact next mission are owned by the roadmap; default to DISCOVERY.
Read ONLY that mission brief and affected guide(s); future and historical links are
conditional. Do not preload the mission catalogue or archived plans. No runtime
implementation until the owner approves one named mission and G0–G2 evidence. Earlier mission sequences are historical,
not permission to continue. [Lessons](docs/harness/LESSONS.md) records prevention.
The harness adds gates; existing financial, design, testing and release safeguards remain.

## Product and architecture

India-first, local-first and privacy-first. Use [CODEBASE](CODEBASE.md) as a map
when inspecting source or preparing an implementation contract; load only relevant sections.
Keep domain and engine pure, persistence in data, import/export in IO and
feature composition in web. Store money as integer paise. Explain dates,
provenance, assumptions and missing data. Use synthetic fixtures. Keep real
financial records, secrets and production credentials out of Git.

## Consumer-first product rules (mandatory)

Read the applicable [consumer-first direction](docs/CONSUMER_FIRST.md) before UX or feature work. Design for initial Indian working professionals/households without assuming financial expertise; other users retain access.
Max four primary navigation destinations; immediate value before setup;
plain-language contextual education; advanced tools on demand. Prefer removing
complexity and reusing engines to adding features. No new financial modules
without observed need and explicit reprioritization. Protect mobile startup,
accessibility, privacy, exact financial semantics and offline use.
Depth means completing a valuable user journey, not exposing more features.
Favor immediate, meaningful outcomes and voluntary repeat use: clear answers,
minimal entry and taps, trust, useful context and effortless maintenance.
Do not pursue engagement through artificial urgency, streaks, notifications or
financial anxiety. Judge enhancements by user outcomes and observed friction,
not feature count or session length.
Owner correction (December 23): default to simple record management. Existing optional analytical tools are opt-in through Settings master/section/individual switches; retain contextual progressive disclosure within enabled tools. Common record maintenance and essential caveats must never depend on flags. Do not add even a hidden feature unless its value justifies implementation.
Sheet editing must support keyboard and touch, review and safe historical
correction. Optional tours follow first value, are skippable and replayable;
no mandatory walkthrough or hover-only action.

## Mission-based delivery

Inspect the current remote HEAD and local changes. Prefer one cohesive mission
commit. Use a small number of independently verifiable commits when a mission
spans distinct batches. Preserve unrelated work and never force-push. Use the
pinned toolchain and frozen install when running checks. User reviews each
mission locally. Batch verification across the edits in each round. Keep
targeted tests for new financial invariants and fix known defects. Full CI
runs on main push, PR ready-for-review, or manual dispatch.
Report observed results and distinguish authored tests from executed checks.

**Commit discipline:** stage all changed files, tests and docs for one mission
and create one atomic commit. Do not use one commit per file. When working via
GitHub APIs use a tree + commit + non-force ref update. Split a large mission
only at independent, reviewable boundaries and explain the split. If a prior
branch needs consolidation, preserve the old ref and reconstruct on a fresh
branch from main; never force-push. Only merge after required gates pass.

**Mission handoff:** update USER_GUIDE with user-visible changes, exact screen
paths, synthetic verification steps and expected results (or say there is no
visible change). Add or update a concise mission record under docs/missions,
linked from ROADMAP, PROJECT_STATUS and the guide when relevant. Include scope, changed contracts,
test evidence, limitations, next 2–3 missions, reasoning effort and batching.
Post the same short handoff with links in chat. Keep implementation and handoff
in the same commit; later verification evidence may accompany the next mission.

## Verification after every round

For each user-facing flow added or changed, add or update a Playwright case
that executes the normal screen action. Cover the visible result, applicable
create, edit, archive, restore or correction actions, and a meaningful rejection
or cancel path. For a saved change, verify the result after reload. When a
persistence or backup contract changes, extend the clean-browser round-trip to
verify the affected records after import and compare the re-export. Use targeted
engine tests for financial invariants beyond the UI matrix.

Before handing off a user-facing round, run typecheck, lint, docs check, unit
tests, and the full production Playwright suite. Playwright starts a production
build. Use the synthetic family sample for populated paths and maintain its
integrity check when schema or restore contracts change. For docs-only changes,
run docs check. Record commands, outcomes and coverage gaps in the relevant
status or review notes. Keep headed and slow-motion runs available for human
review. [Family verification guide](docs/examples/FAMILY_VERIFICATION.md).

## Lean knowledge synchronization

Update status and actual validation for each material mission. Update CODEBASE
or the affected area guide only when navigation, contracts or architecture
change; update the calculation catalogue when financial semantics change.
Update roadmap/product direction only on priority changes. Other docs only
when affected. Preserve historical evidence; no repeated boilerplate or
mandatory per-feature doc set. Include docs:check in batched review gates.

## Financial and data safeguards

Keep tax and market assumptions sourced or clearly user-authored. Preserve
dated records, optimistic concurrency, atomic writes and complete backups.
Reject stale import writes. Cloud calls using user data require explicit consent.

## Design system

Use Mantine, Apache ECharts and Lucide React. Use existing patterns for forms,
charts, feedback and navigation. Review actual populated desktop/mobile and keyboard workflows at meaningful
review boundaries; user validates the incremental experience locally. Label synthetic examples and keep them
isolated from real workspaces.
