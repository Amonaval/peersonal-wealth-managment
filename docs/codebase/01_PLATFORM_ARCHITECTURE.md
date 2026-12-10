# Platform architecture

[main](../../apps/web/src/main.tsx) starts [the database](../../apps/web/src/db.ts)
and renders Mantine and [App](../../apps/web/src/App.tsx). The shell uses in-memory
tabs. Dexie subscriptions drive financial reads. Scenario drafts are component
state. Settings persist appearance and input preferences in localStorage.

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
