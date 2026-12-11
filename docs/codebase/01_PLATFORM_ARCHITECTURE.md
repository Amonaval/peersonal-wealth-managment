# Platform architecture

[main](../../apps/web/src/main.tsx) starts [the database](../../apps/web/src/db.ts)
and renders Mantine and [App](../../apps/web/src/App.tsx). The shell uses in-memory
tabs. Dexie subscriptions drive financial reads. Scenario drafts are component
state. Settings persist appearance and input preferences in localStorage.

The Playground selects a separate IndexedDB database at page startup via
`?playground=1`. Each page binds its repositories to one database for its
lifetime. The sample loads the checked-in family backup lazily using validated,
atomic restore. Reset replaces only sample records and uses the existing stale
restore guard. Scenario input preferences have a separate sample key. The sample
uses its fixture date as the earliest date for the shared wealth reporting
helper so the November correction exercise works before December 2026 too.

[Architecture](../ARCHITECTURE.md) owns the dependency graph. Domain and engine
run without a DOM. Data owns IndexedDB. IO orchestrates files and validation.
[ESLint](../../eslint.config.js) guards selected pure imports.

[Vite configuration](../../apps/web/vite.config.ts) generates the Workbox worker.
It precaches the shell and lazy bundles. The first load needs an available origin.
Cached loads use the same origin's IndexedDB offline. [AppUpdate](../../apps/web/src/components/AppUpdate.tsx)
offers to reload when an update is waiting. Export in-memory scenarios before reloading.

[Offline E2E](../../apps/web/e2e/offline.spec.ts) tests worker control, offline writes
and persistence. The app has no backend or runtime telemetry. A separate Chromium check exercised a waiting worker and user-triggered reload.
Cross-browser and installed PWA coverage remain open. Define network consent,
data provenance and ownership before extending the platform. See [M00](../missions/M00_FOUNDATIONS.md),
[UX01](../missions/UX01_PREMIUM_EXPERIENCE.md) and [decisions](../DECISIONS.md).

## DEP01 + REL01
[Deployment runbook](../DEPLOYMENT.md) covers existing-project Vercel deployment, preview CSP and hosted smoke gates. Vite injects public release metadata from apps/web/release.json and revision/build time. AppUpdate retains prompt activation, checks Monthly Book leave guard and asks confirmation; other tabs and other in-memory drafts require manual save. No schema changes.
