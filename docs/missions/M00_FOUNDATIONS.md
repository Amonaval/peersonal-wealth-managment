# M00 — Foundations

Objective: a robust, tested base for the full vision; no premature features.

## Scope delivered
- Monorepo (`apps/web`, `packages/{domain,engine,reference-data,data,io,ui}`), TS strict, ESLint boundaries, Prettier.
- Domain: Money (paise), INR lakh/crore formatting, UUIDv7, entities, ownership validation, built-in asset classes.
- Engine: net worth, allocation, XIRR, CAGR, loan amortisation, SIP projection.
- Reference data: schema, as-of resolver, dataset validation, FY helper, placeholder seed.
- Data: Dexie v1 schema, generic `Repo` (versioning, tombstones, optimistic conflict), idempotent seeding, persistence + backup nudge.
- IO: JSON backup/restore (checksum, versions, atomic); Excel export/import; CSV parse/serialise/mapping; import pipeline (validate → preview → idempotent apply, batch log, file-hash).
- UI/web: tokens (light/dark), primitives, app shell with Overview, Assets & liabilities, Backup & export; PWA (Workbox generateSW).

## Tasks / exit criteria and results
Results are recorded from actual runs on 2026-12-10 (Node 26.9, pnpm 12.21). See the final report for command output summaries.

| Exit criterion | Evidence |
|---|---|
| Asset/liability create → persisted → JSON export → restore = identical | `io.test.ts` "round-trips losslessly…" |
| Excel export → import preview zero changes; re-import idempotent | `io.test.ts` "export → import into the same DB is a complete no-op", "second import…" |
| Dexie upgrade preserves data | `data.test.ts` "Dexie schema upgrade" |
| Engine golden tests | `engine.test.ts` (EMI ₹88,848.79; SIP ₹1,26,825.03; closed-form XIRR; properties) |
| App works offline after first load | `apps/web/e2e/offline.spec.ts` (Edge, network disabled) |
| Build/typecheck/lint | `pnpm build`, `pnpm typecheck`, `pnpm lint` |

## Known limitations
No charts; no ownership/valuation-history/edit UI; no transactions logic; Excel not lossless; backups unencrypted; no CSP headers; Excel library adds ~1 MB (lazy chunk); `Playwright` tested on Edge only; no CI config yet; no component/a11y tests yet.

## Explicitly deferred
Everything in P1+ (ROADMAP.md).

## How to run
```
pnpm install
pnpm dev            # http://localhost:5173
pnpm test           # unit + integration (Vitest, fake-indexeddb)
pnpm typecheck && pnpm lint && pnpm build
pnpm test:e2e       # builds, previews, runs offline test with installed Edge (PW_CHANNEL to override)
```


## QA02 follow-up

QA02 reran the current foundation and replaced the original migration fixture with v1, v2 and v3 production-schema upgrade cases. Mantine, ownership UI and CI were later additions. [Evidence](../audits/QA02_ENGINEERING_AUDIT.md).
