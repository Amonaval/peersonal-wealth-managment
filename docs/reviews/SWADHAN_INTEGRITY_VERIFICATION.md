# Swadhan integrity branch engineering review

Reviewed December 11, 2026 against `main` at `0966aee548fdfdf1b9577d7790c589038d5e20df`.
The nine-commit review started from `swadhan-integrity` at
`4f869645965c2e60f85e49c1a946066a83ae649a`. The remote base and head were
verified before checkout. This review used synthetic records in isolated
Chromium contexts.

| Mission commit | Independent review |
| --- | --- |
| `02c1449` BRAND01 | Browser title, manifest, build identity, local data disclosures and separation of personal and Playground records. |
| `048f77c` SEC01A | Counted household range, transaction scopes, restore and import projection, tombstones and reviewed writes. Current and future checkpoints use the same net-worth and linked-valuation logic. A transient future peak can invalidate an otherwise safe import. |
| `c5729f5` SEC01B | Starting balances prompt for possible overlap. Matching live and historical account coverage gates recorded change. Missing surplus inputs stay visible in the sheet. |
| `d465308` SEC01B2 | Manual aggregate tags, explicit link consent, compared account IDs and root classes, projected drafts, in-transaction rechecks and mobile sticky headers. Whole-portfolio analytics no longer determine whether counted positions can be valued. |
| `ba3a324` D01D | Per-workspace presentation preferences, protected destination drafts, selective copy, undo, and transposed paste and focus. Review & save flushes the active editor without moving the control during the click. A measured minimum width keeps sticky row headings readable on narrow screens. |
| `c91ac79` DEP01 / REL01 | Vercel policy, release identity, production CSP and offline worker. Routed preview cache headers mirror `vercel.json`. Zod backup validation uses the interpreted path under CSP. |
| `d6eef4d` D01E / UX05 | Older known confirmation preserves the mark kind and prior evidence. Category expenses reconcile to the prior or explicitly reviewed total, archive the aggregate and reject stale and duplicate writes. In-sheet record creation reuses the Registry, and monthly review loads committed data before freezing its baseline. |
| `4e8abe6` SEC02 | Independently reviewed v1 container and passphrase encoding, benchmarked the crypto path, and verified portable complete workspace recovery. |
| `4f86964` D02A | Checked authority boundaries, transaction and retry order, ownership rounding, reversal and migration risks. Review conditions and golden examples are in the [architecture record](../missions/D02A_MONEY_MOVEMENT_ARCHITECTURE.md#13-independent-review). |

## Financial and persistence findings

- The net-worth guard runs within existing write transactions. It checks the current day and future days where active manual marks, debt, acquisitions or linked positions can change totals. Zero is a known amount. Unpriced linked assets remain missing, and a failed counted valuation rejects the write. Standalone portfolio analytics can report range errors separately.
- Expense category amounts must be positive. A known zero remains available as a monthly total. The category replacement checks the exact reviewed records, archives the previous summary, writes all details and checks the combined monthly cash-flow range within the same transaction. The concurrency regression submits identical reviews together, checks one rejection, one tombstone and the exact resulting categories. The overflow regression checks that both cash-flow records and a concurrent-in-the-transaction balance change roll back.
- The pre-existing single-capture-per-day rule, frozen profile evidence, append-only historical revisions and tombstones remain authoritative. An account-level historical draft can contribute to a comparison when the coverage matches. A category override cannot certify account-level coverage. Matching recorded IDs do not establish unchanged underlying holdings, historical ownership or complete household reporting.
- The synthetic Rao fixture spans all 18 saved tables. Browser checks exercise the recorded household total of ₹1,21,07,131, the HUF view of ₹33,96,000, linked positions, account and ownership lifecycle, cash flow and protection, and saved historical corrections. Clean destination contexts compare re-exported records and checksums for the supported complete formats.

## Encryption and privacy findings

- Container v1 authenticates bytes 0–35 as AES-GCM additional data. The magic and version determine the format. The 16-byte salt and 12-byte IV are generated independently for each export. Fixed PBKDF2-HMAC-SHA-256 uses 600,000 iterations to derive a non-exportable 256-bit AES key. The final 16 bytes are the GCM tag. The inner complete JSON checksum and validators still run before an atomic restore. The ciphertext reveals length.
- Passphrase input uses exact UTF-8, including spaces and Unicode, with a 12-code-point export minimum and 1,024-byte upper bound. Malformed UTF-16 is rejected on new exports. Input fields clear at submission, and browser storage checks cover local and session storage and IndexedDB in the tested paths. Temporary owned passphrase and plaintext byte buffers are cleared where possible. JavaScript strings, browser internals, extensions and the local IndexedDB are outside that guarantee.
- The browser export and external recovery cases compare the Rao workspaces using Node's OpenSSL-backed PBKDF2 and AES-GCM APIs in both directions. Unit cases cover independent salts and IVs, header/ciphertext/tag tampering, wrong passwords, size/version limits, stale destination state and an authenticated invalid inner backup. The emulated 390px recovery starts with an empty browser context and verifies cancel, reload and all-table re-export. JSON and Excel use their existing restore paths.
- An isolated Node 26 benchmark of the actual crypto module with the Rao file and a 50 MiB synthetic payload observed about 142/123 ms and 496/512 ms for encrypt/decrypt, respectively. Peak process RSS reached about 416 MiB in the 50 MiB round trip, including the loaded compiler, strings and Node runtime. These observations are for this Cloud machine. A physical low-memory phone and end-to-end maximum-size validation remain open.

## Gate and release evidence

Local toolchain was Node `26.15.0`, pnpm `12.21.0` and Playwright Chromium
`159.0.8154.6` on Debian. The production tests used the Vite preview from
the built candidate, with independent Playwright browser contexts.

| Gate | Command | Result |
| --- | --- | --- |
| Dependency install | `pnpm install --frozen-lockfile` | Pass across all eight workspace projects |
| Typecheck and lint | `pnpm typecheck`, `pnpm lint` | Pass |
| Documentation and fixture | `pnpm docs:check`, `node scripts/generate-family-demo.mjs --check` | Pass, 67 Markdown files, Rao fixture up to date |
| Units and integration | `pnpm test` | 173 passed across 29 files |
| Production build | `pnpm build` | Pass, 27 Workbox precache entries |
| Production Chromium | `pnpm test:e2e --workers=2` | 42 passed on the final runtime, including desktop, emulated mobile, offline, PWA update, CSP, and all seven Rao family cases |
| Headed Rao family | `PW_HEADED=1 PW_SLOW_MO_MS=125 pnpm test:e2e:family --workers=1` | 7 passed in a virtual display, before the final monthly-review baseline fix. The full production suite includes the same family workflows. |
| Immediate add and review | `pnpm test:e2e monthly-book.spec.ts --grep 'adds an asset in place' --repeat-each=3 --workers=1` | 3 passed after the baseline fix |
| High severity dependency gate | `pnpm audit --audit-level high` | Pass, zero high or critical advisories |

The initial branch passed frozen install, typecheck, lint, docs, fixture check,
169 unit cases, production build and the high-severity audit. It passed 38/41
production Chromium tests. Two failures were ambiguous visibility/transition
locators. The active-editor Excel transfer failure reproduced a lost click
while the draft was being staged. The new CSP audit also found a Zod JIT
capability probe attempting eval in the lazy backup bundle. The preview now
checks the same CSP plus route cache headers, including worker and manifest.

The local worker test uses the actual generated Workbox worker and changes its
served revision on one loopback origin. Later, a cancelled reload and a
declined Monthly Book discard leave the second worker waiting. Approval
activates it and preserves the saved synthetic balance after reload.
The test keeps the same app bundle between the two worker revisions. The
populated touch screenshot also exposed a row heading that wrapped one
character per line. The new geometry check verifies its dimensions and that
the month fits on one line and stays pinned while the data columns scroll.
A repeated browser round also reproduced a race in which immediately opening
the monthly review after a Registry save could freeze a pre-save live-query
result. The dialog now reads committed records on entry and retains that
baseline until confirm or cancel.

Read-only HTTPS checks of `https://swadhan.vercel.app/`, `/sw.js` and
`/manifest.webmanifest` returned 200. All three advertised
`public, max-age=0, must-revalidate`, and none returned the configured CSP,
frame denial, nosniff, referrer or permissions policy. This is an open hosted
release gate. The candidate branch needs an approved Vercel preview smoke test,
an actual two-build update and rollback rehearsal, and physical-device checks.

Build warnings remain for chunk size, mixed static/dynamic scenario imports
and Zod annotations stripped by Rollup. The registry reported one moderate
`glob` advisory (`GHSA-c6wh-w8c3-cv3g`) and zero high or critical advisories.
The workspace still uses Dexie/backup v5. A durable restore generation for
same-content replacement, portfolio-wide and planning range limits outside
the reviewed write paths, and performance on large future-dated ledgers remain
open. No Vercel deployment, database migration or merge was performed.

## Handoff

Review effort was high. Runtime follow-ups are `5680ae7` for financial
persistence and the review click, `fbff725` for encrypted backup verification,
`fe584f4` for release enforcement, `88defae` for mobile row headings, and
`da083cf` for the monthly review baseline. This
record batches the supporting documentation and the independent D02A design
review. Next are the local owner review, approved hosted release validation,
and D02B planning after the D02A decisions are settled.

[Project status](../PROJECT_STATUS.md) · [User guide](../USER_GUIDE.md) ·
[Deployment runbook](../DEPLOYMENT.md) · [Family verification](../examples/FAMILY_VERIFICATION.md)
