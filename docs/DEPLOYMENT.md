# Swadhan deployment and release runbook

## Scope
Static Vite PWA; no server, OAuth, telemetry or financial-data upload. Use the
existing production project at https://swadhan.vercel.app. A different hostname,
browser profile or scheme has a different IndexedDB workspace. Keep site data
when installing an update. The Encrypted backup option protects a complete
export file. The live database and ordinary JSON/Excel exports are plaintext.

## Release gate
From a clean reviewed commit, Node 26 and pinned pnpm 12.21.0:
```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm lint
pnpm docs:check
node scripts/generate-family-demo.mjs --check
pnpm test
pnpm build
pnpm test:e2e
pnpm audit --audit-level high
```
Require green CI and local synthetic review before production. No personal
backup, credentials or secrets belong in Git or a deployment.

## Existing Vercel project (preferred, no Git integration needed)
From repository root, use the Vercel CLI:
```sh
npx vercel link
npx vercel
```
Select the existing **swadhan** project and correct personal account. Do not
create a new project. Root vercel.json defines install/build/output and security
headers. Select Node 26 if supported, otherwise verify the supported >=22
runtime against the pinned pnpm before release. Review preview (separate
storage origin; synthetic data only). After passing gates, from the same
linked project:
```sh
npx vercel --prod
```
Inspect the URL and deployed build identity. Vercel's source deployment applies
vercel.json; drag/drop of dist alone is not evidence of those headers. If using
a static upload, confirm it updates the existing project and configure/verify
headers independently. Do not upload real data. No Vercel secrets needed in app.
Hosting plan and usage limits are account-specific.

## Hosted smoke test (candidate release gate)
- Inspect response headers using `curl -I https://swadhan.vercel.app/` and
  `curl -I https://swadhan.vercel.app/sw.js` and manifest.webmanifest.
  Require CSP, frame denial, nosniff, permissions/referrer policy and worker
  revalidation. Compare with root config. Preview uses the same security
  policy; Vercel cache behavior is only verified on Vercel.
- Open a separate browser profile with synthetic balances. Check Home,
  Monthly Wealth Book, populated charts, investment/scenario paths and JSON/
  Excel download/restore; watch console CSP violations and Network requests.
  No external application requests or financial uploads expected; hosting
  infrastructure may process ordinary connection metadata.
- Verify manifest and service worker control, offline reload after first
  successful online load, install where browser supports it, persistence
  after reload. Physical Android/iOS and other browsers require manual review.
- Two-release update: save synthetic balance on build A, deploy build B
  to the same origin. Finish any work in all open tabs. Check update prompt,
  Later and cancellation, then explicitly reload and compare build identity
  and balance. Also test rejecting Monthly Book discard confirmation.
  Other tabs may reload on worker activation; no global cross-tab dirty lock.
- Rollback rehearsal on synthetic origin: use a known-good compatible release
  in Vercel deployments, then verify worker refresh and saved data. Never
  roll back across incompatible database migrations without a tested restore.

## Release identity
apps/web/release.json controls public product version/channel. Vite injects
public Git revision and UTC build time; missing Git metadata is labelled
unidentified, development mode dev. GitHub PR builds may identify the merge
test commit. Dirty tracked source is marked -dirty on local builds. No user
data is included. The version label does not imply release readiness.

## Current release evidence
The local production preview exercises policy headers, offline update behaviour,
lazy financial views, and file workflows. Backup validation uses Zod’s
interpreted mode to comply with the script policy. Read-only header checks against the
current public Vercel origin returned HTTP 200 on `/`, `/sw.js` and
`/manifest.webmanifest`, without the candidate's CSP, frame, nosniff, referrer
or permissions headers. Verify an approved candidate preview and repeat the
two-build update and rollback rehearsal before release.
[Project verification status](PROJECT_STATUS.md) ·
[Mission record](missions/DEP01_REL01_RELEASE_READINESS.md)
