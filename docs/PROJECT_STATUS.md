# Project status

## SIM01 — simple default and grouped tool preferences — December 23, 2026

Founder rejected calculator-first clutter and approved hiding optional analytical tools behind Settings, subsequently requested section and individual flags under the master. [SIM01](missions/SIM01_SIMPLE_DEFAULT.md): verified canonical baseline `7dd41a90dda7a29b35a2af8b5403a6d5020d3092`, tree `d523d0a9369648acd4cccad7e11909b01bdecd78`. Default core record management and three navigation groups; optional tool switches hide actual routes, panels and prompts. Master/section disable masks child choices, preserving them in existing browser preference storage. Separate Playground preference; core wealth, policy, monthly and investment record data unchanged. Existing opt-in scenarios retained. Founder correction recorded in AGENTS/product harness/lessons; no new calculator, no independent user claim, no next build approved. Typecheck, lint, docs links (109 Markdown files), synthetic family integrity, 192/192 units in one serial full run and final production build passed. Used existing installed dependencies with Node v24.24.0/pnpm 11.25.0, not pinned Node 26/pnpm 12.21.0; no fresh frozen install. Playwright discovered 61 tests; attempted production-preview suite with one worker/max-failures=1, stopped at missing Chromium launch before any assertion, 60 not run; CDN installer returned HTTP 403. New normal-UI hierarchy and personal/sample isolation case authored but not executed; historical advanced tests use an explicit opted-in fixture. Browser/visual and owner verification pending. No main merge, deployment or CI dispatch.

## FIN03 — financial resilience — December 23, 2026

Owner approved bounded income-interruption slice after G0 source check and G1/G2 scope confirmation; independent validation n=0. Baseline `3558867b3f31b322d7f08ff83dc83a668d8a9851`, tree `6c2c621bf4c4a33d525eaff6b31c1ef75cea1de8`. [Mission](missions/FIN03_RESILIENCE_AND_PROTECTION.md): Home direct intent to Protection, household recorded liquidity and budget cues, explicit temporary usable-reserve/spending inputs and optional income/one-off expense/horizon, pure shared reserve calculation. Existing life/health/policy paths preserved; no schema, storage, network, dependency or deployment changes. Node v24.24.0/pnpm 11.25.0 with existing installed lockfile dependencies (pinned Node 26/pnpm 12.21.0 unavailable; no fresh frozen install). Typecheck, lint, docs check (108 files), synthetic family integrity and production build passed (existing bundle/annotation warnings). Unit/integration first run 190/192 with two encrypted-backup timeouts during parallel gates; serial full 192/192 passed. Playwright discovered 60 cases; production preview suite attempted with one worker and max-failures=1, first case failed at browser launch (missing Chromium executable), 59 not run. Browser install blocked by CDN HTTP 403; no browser assertions or fresh screenshots executed. G4 browser and visual checks blocked; G5 owner review pending. No new mission or main merge.

## DISC02 — research preparation and strategic reconciliation — December 22, 2026

Owner selected DISC02 and explicitly cannot arrange independent users now; requested complete preparation, leave validation pending. Canonical branch verified at `b20c095000568f4910d38485b73a17fd9f0ef2cd` and staged baseline tree `d24506de7d4e2afab7a3f6856de26ac1402d33df`. [DISC02](missions/DISC02_USER_VALIDATION.md) distinguishes earlier founder/indirect feedback, source/record observations and all 15 strategic hypotheses; [study script](BETA_REVIEW.md#disc02--short-uncoached-study) includes consent, three uncoached tasks, neutral concept cards, anonymized template, synthesis and voluntary 30–45 day follow-up. Source checks from December 21 review confirmed existing coverage/protection, basic liquidity types, generic import, backup, missing structured dates/nominees, unverified statutory seeds and CSP limitations. No independent interviews (n=0), no measured task outcomes, follow-up not due, no claim of validation or G0 closure. SJ08 manual review remains pending. DISCOVERY parked; FIN03/ADV01/ADV02 conditional hypotheses, no new approved implementation. No runtime changes, participant data, runtime gate reruns, deployment, main merge, CI dispatch or automation. `node scripts/check-doc-links.mjs` passed (108 Markdown files, Node v24.24.0); baseline diff whitespace check passed.

## SJ08 — guided monthly review — December 21, 2026

Owner confirmed RE01/SJ09/SJ10 manual review works, then approved SJ08. Verified base 728d2feb2d337ce1b2dba8e82a8d73a252e64ee1 and staged baseline tree bb8dcf0983003ca4acd9fb74f4c181a9eafcea52. [Mission](missions/SJ08_GUIDED_MONTHLY_REVIEW.md): direct Home entry to existing editor, optional actuals, reviewed changes only, existing sheet-derived comparison and optional dated capture. No financial calculation, persistence, dependency or navigation-destination change. [Verification steps](USER_GUIDE.md#sj08--review-my-month). Pinned Node 26.15.1/pnpm 12.21.0 frozen install, typecheck, lint, docs (108 files), unit/integration 191/191. Initial focused browser 3/3; final full production run 59/59 (8.5m, Chromium 158.0.8127.0 via temporary verification config, 2 workers). Inspected 360/390/1440px screenshots; shortened clipped optional-flow button at 360px (label-only change), production rebuilt and all four affected monthly browser tests passed 4/4 (1.5m); verified revised 360px screenshot. No second full run after label-only correction. Synthetic tests verify ₹1.2L→₹1.5L, ₹30k comparable change, no unwanted actuals, cancellation, offline save, explicit capture, reload, complete JSON restore/re-export, search, linked record protection and individual scope. Longer mobile forms scroll. Independent participants n=0; human 3-minute target and 30–45 day return unmeasured; no physical-device/hosted/pinned-browser CI evidence. Next proposed FIN03, FIN02, then TAX01 only after review/discovery approval; no manual CI dispatch, main merge or deployment..

## SJ10 — safe investment metadata lifecycle — December 21, 2026

Owner approved the [SJ10 contract](missions/SJ10_INVESTMENT_METADATA_LIFECYCLE.md); verified base `11e364b07f3c8fc288dc219bec9dd045977dcf57` and matching tree `cffbd3ec7303569a093698fe247cf346e47d5868`. Existing Investments lists now allow display corrections, unused identity corrections and confirmed archive/restore; all historical reference types lock identity and archive (also reject restoring legacy referenced tombstones). Reviewed metadata is checked inside event, preview apply, price and statement transactions. Portfolio link review retained. No financial engine, schema, backup envelope, package or new primary navigation.

Frozen install Node 26.15.1/pnpm 12.21.0, typecheck, lint, docs links (108 files), 191/191 unit/integration tests (7 new) passed. Initial targeted 1/2: family investment regression passed; new case failed on a locator for the disabled native Owner selector; accessibility tree confirmed it was disabled. Corrected locator. Production build passed; initial full browser run 53/57 (8.1m): SJ10 test read position cells before loading; corrected to wait for visibility, then passed isolated (1.5m). SJ09 and QA02 hit 60s timeouts, QA03 historical backup restore hit a 5s assertion timeout. All three passed in serial rerun on the same build (45.8s, 30.8s, 16.8s); no application code changes. All 57 cases passed across runs, not a single all-green full run. Repeated lint/docs passed. Screenshot inspection 360/390/1440px, long names wrap and require scrolling on mobile. Temporary Chromium 158.0.8127.0 and uncommitted config; no independent participant, hosted, physical-device, or pinned-browser CI evidence. [Owner verification](USER_GUIDE.md#sj10--correct-or-safely-archive-investments); RE01/SJ09/SJ10 manual reviews pending, next candidates SJ08 or RE02 only after discovery and approval. No manual CI dispatch, main merge or deployment.

## SJ10 — investment metadata discovery — December 19, 2026

Owner selected investment maintenance after SJ09. Source at 5d6b9a1 confirms add-only metadata, same-owner transfer constraint, reserved unique instrument keys, active-ID validation in portfolio/ledger writes, and link-type constraints. [SJ10](missions/SJ10_INVESTMENT_METADATA_LIFECYCLE.md) proposes display correction for referenced records; identity changes and archive limited to never-referenced rows, preserving historical references including transfer targets/voids/archived links. No runtime work yet; awaiting explicit G1–G2 approval. Independent participant n=0.

## SJ09 — safe household profile lifecycle — December 19, 2026

Owner deferred manual RE01 review, authorized continuation of SJ09 and selected investment account/instrument maintenance as the next discovery priority. Base `afa8d1e621474a1155d4988144eb3c02c24b3049`, matching tree `0e9a09541b135b7de9ebca8b13c9e4720eefa0aa`. [SJ09](missions/SJ09_PROFILE_LIFECYCLE.md) adds visible edit/archive/restore actions, preserves self and identity, blocks all active ownership and all account references (including archived accounts), and makes owner checks atomic on assigning ownership and adding investment accounts. Existing Repo/backup formats, history and engine preserved; no schema/dependency change.

Frozen install Node 26.15.1/pnpm 12.21.0, typecheck, lint, docs links (107 files), 184/184 unit/integration tests (5 new, including stale and concurrent reference writes) passed. Initial targeted 2/3; new browser case failed on ambiguous relationship option selector, second focused run progressed to ambiguous ownership selector. Corrected selectors; both existing family cases passed. New case passed through JSON/Excel tombstone round-trip, restored ID, unchanged shares/accounts/snapshots, offline and masking in final production run. Full production Chromium suite 56/56 passed. Inspected screenshots at 360/390/1440px; long profile names may wrap controls on narrow displays, no page overflow. Temporary Chromium 158.0.8127.0 and uncommitted config. Independent participant n=0; hosted/real-device/pinned-browser checks unverified. Manual review deferred, not deemed accepted. [Owner verification](USER_GUIDE.md#sj09--correct-or-safely-archive-a-household-profile); no merge, deployment or manual CI dispatch.

## RE01 — property decision experience — December 19, 2026

Owner approved the [RE01 presentation contract](missions/RE01_PROPERTY_DECISION_EXPERIENCE.md) first; verified base `e793bf726f8ee322c376d08e8658219ae4f2fdcb` and matching tree `b12d5ceb27c4463be0eea992848e7e1a41cc5139`. Explore now presents three everyday property questions, four initial inputs, cash/loan and advanced assumptions on demand, explicit optional dated recorded-value copy, side-by-side net wealth and monthly commitment, sensitivity and detailed export. ₹20Cr sliders, exact entry beyond them, years converted to nearest month. Existing equal-budget engine, workspace and export format unchanged; no dependencies, schema, migration or service. The five workbook review is recorded in the mission; RE02 financial-depth candidates are not implemented.

Frozen install Node 26.15.1/pnpm 12.21.0; typecheck, lint, docs links (107 files), 179/179 unit/integration tests and production build passed. Targeted 5/5; first full production suite 55/55. Final full production suite 55/55 after stacking wealth cards at 360px to avoid wrapped decimals; inspected 360/390/1440px screenshots, no observed horizontal page overflow, result below the fold on mobile. Temporary Chromium 158.0.8127.0 and uncommitted config used. Independent participant n=0, no timed improvement claim, hosted/physical-device and pinned-browser CI not verified. Owner review via [guide](USER_GUIDE.md#m04--asset-intelligence) before separate approved SJ09. No manual CI dispatch, main merge or deployment.

## Real-estate discovery / SJ09 approval — December 19, 2026

Owner approved SJ09 and relayed one user's real-estate usability feedback (complex language, many simultaneous fields, ₹2Cr slider ceiling). [RE01 review and proposed contract](missions/RE01_PROPERTY_DECISION_EXPERIENCE.md) at 9300fe3: inspected existing Property UI, shared input control, equal-budget engine and all five supplied workbook formula paths/cached results. Actual temporary synthetic engine case passed; equivalent actual scenario inputs produced a close result and sensitivity reversal. No new application code or workbooks changed. Source files not committed. No direct participant study or exhaustive spreadsheet recalculation; statutory/market assumptions not verified. SJ09 approved and pending, property-specific scope/sequence awaiting approval. Docs check passed.

## SJ06 owner acceptance / next discovery — December 19, 2026

Owner confirmed the navigation fix at branch HEAD `65c6ea54192eb7c5fc257e8bb08f2bcbdcb814fd` and asked to move on. [SJ07 reassessment](missions/SJ07_NEXT_ACTION.md): source and existing regression evidence support reusing the single contextual Home action and view/month navigation contract; no separate implementation recommended. [SJ09 proposed contract](missions/SJ09_PROFILE_LIFECYCLE.md) addresses the observed add-only Ownership screen before additional guidance. Source inspection found stale-profile reference risks in ownership and investment-account creation; proposal preserves stable identity, shares, account links and captured history. Independent participants n=0; no new runtime/financial model work. Await named scope approval. Docs-only link check passed.

## SJ06 — owner navigation review correction — December 19, 2026

Owner observed saved budget via Home but not via the menu. Base `33cd00b9f1df0579d41e9320e7266c8cd04e09bf`, matched tree `f3152876c136bbad6ac53a3cad405245bcf0594f`. Removed generic navigation's forced Actual reset; one workspace-owned cash-flow view/month is used by both menu and contextual links, with a saved-data-aware first visit. No data, formula, package or schema change. Regression tests cover direct entry after reload, Home/menu parity on mobile, explicit view and month retention on desktop, Home actual link, and Monthly Wealth Book month. Production build and full browser run: 53/54 passed; remaining case reached the correct budget but failed on an ambiguous cell locator (name and category matched). Corrected the locator to assert the containing row and amount, then the entire case passed on the same production build (Chromium 158.0.8127.0); 54 scenarios verified across runs, not a single all-green full run. Initial concurrent unit run had an encryption timing failure; isolated rerun 179/179 passed. Typecheck, lint and docs checks passed. Temporary browser restored following environment restart. No physical-device/hosted CI or independent participant evidence; owner review remains the gate. No main merge/deployment or new mission.

## SJ06 — implementation checkpoint — December 19, 2026

Owner authorized the [bounded SJ06](missions/SJ06_CONTEXTUAL_ASSISTANCE.md) scope. Base `75d9961af3e6e986629024fa1aec2f0ae92e9356`; reconstructed local tree matched `3227d3e91b217eb52649ff5d77852c9cb61573da`. Existing cash-flow register now precedes charts, shows name/amount/edit/archive/restore at narrow widths with existing Table semantics, explains actual vs recurring plan and inclusive end dates, and confirms removal. Home missing-debt-payment guidance names the existing Debt payment entry type if applicable; coverage math and gates unchanged. No new financial formulas, data store, dependencies, migration or services.

Frozen install Node 26.15.1/pnpm 12.21.0, typecheck, lint, docs links (105 files), 179 unit/integration and production build passed. Focused run 7/8 (wrong required-field test label; corrected to accessible textbox selector); targeted end-date case passed. First full suite 51/54: old selector plus two unrelated Welcome/offline timeouts during overlapping builds, suspected build interference. Final isolated production suite 54/54 passed, including all three prior failures, all seven actual transaction kinds, budget lifecycle, end date preserving previous periods, overlap rejection, offline, backup/recovery, reset and release checks. Used temporary Chromium 158.0.8127.0 with uncommitted config; inspected screenshots 360/390/1440px, actions fit without horizontal scrolling, optional comparison table still scrolls. Independent participant n=0; owner-specific missing repayment prompt not reproduced, no physical-device or hosted/pinned-browser CI verification. User review via [SJ06 guide](USER_GUIDE.md#sj06--correct-or-remove-monthly-records), then consider dependency-safe profile lifecycle discovery and account/instrument metadata management separately; no next runtime mission authorized. Medium bounded effort, no main merge/deployment or manual CI dispatch.

## SJ06 — founder feedback and design checkpoint — December 19, 2026

Owner reviewed SJ03, reported not seeing the planned loan repayment prompt, and requested discoverable edit/removal of anything added. Source inspection at remote HEAD `0877ae55f4436df6ecf6012d5457bbdae41b6393` identifies the cash-flow maintenance actions at the far end of a wide table, and creation-only profile/account/instrument lists. Existing archive/restore, budget end-date, ledger correction and ownership safeguards remain. Owner repayment state not reproduced; previous synthetic case passed; do not treat it as universally required. [SJ06 proposed contract and audit](missions/SJ06_CONTEXTUAL_ASSISTANCE.md) first focuses on the monthly register and contextual language. Independent participant n=0. No runtime change; full docs link check passed. Await explicit approval of the bounded G1–G2 scope; dependency-safe management gaps remain separate discovery candidates.

## SJ03 — implementation checkpoint — December 18, 2026

Owner reviewed SJ04 and approved [SJ03](missions/SJ03_ADAPTIVE_HOME.md). Base `1d7aa7c4fe0786bfa46ffb06cf423ce3b0189eb4`; local tracked tree matched `b46f4c12c518eab3ad445e55f24a3898f9850a9a`. Home now prioritizes one action from current recorded coverage, opens Monthly budget directly, reuses the reviewed balance editor, moves the monthly book shortcut closer and places monthly information ahead of allocation. Incomplete income/outgo no longer presents an inferred cash movement. Profile scope and actual/plan separation retained; no financial formula, storage, dependency or migration changes.

Frozen install (Node 26.15.1, pnpm 12.21.0), typecheck, lint, docs links (105 Markdown files), 179 unit/integration tests and production build passed. Final focused Home tests 7/7; initial viewport assertion failed, then compact summary and action layout passed without weakening it. Full production Chromium suite 53/53 passed (includes offline, restoration, ownership, reset and release regression). Inspected 360/390/1440px Home screenshots: primary action visible above the mobile navigation; monthly book and further detail may require scrolling. Partial priority verified in unit tests; stale, empty, zero/debt-only, profile, budget/actual separation and monthly-only income exercised in browser journeys. Temporary Chromium 158.0.8127.0 and uncommitted config used in place of bundled browser. Independent participant n=0; physical-device and hosted verification, pinned-browser CI remain unverified. No manual CI dispatch, main merge or deployment. Owner review via [SJ03 guide](USER_GUIDE.md#sj03--a-useful-home-and-direct-next-action); reassess SJ07 overlap before choosing one next mission.

## SJ04 — implementation checkpoint — December 18, 2026

Owner reviewed SJ01 and authorized [SJ04](missions/SJ04_MONTHLY_SETUP_CONTINUITY.md), top-only Welcome and full personal-workspace reset. Base `43696f450995a626cc6f877f4d385262ff886695`; local tracked tree matched remote tree `351fe1a4cab9bdf85db0073b8ce957009b1f10f7`. Existing budget authority now receives explicitly confirmed estimates, with spending split by entered EMI, atomic empty-workspace guard, no actual entries, and recurring overlap validation. Welcome has a visible top entry only; reset uses existing backup screen, typed confirmation, stale review detection and atomic reseeding. No data migration or dependencies. Selective reset and independent family workspaces remain future discovery in roadmap.

Frozen install (Node 26.15.1, pnpm 12.21.0), typecheck, lint, docs links (105 Markdown files), 178 unit/integration tests and family fixture check passed. First focused 8/9 (clean-browser fixture used earlier reporting date than source, corrected test clocks); final production browser suite 50/50 passed, including budget restore/re-export, cancel/reset/stale review, offline, release and family data. 360/390/1440px welcome screenshots checked; full summary may require scrolling on mobile. Used temporary Chromium 158.0.8127.0 instead of bundled download, no project dependency change. Independent user n=0, hosted/physical-device checks and pinned-browser CI unverified. Owner review next; recommend Medium for SJ03/SJ07 decision, no next mission authorized.

## SJ01 — implementation checkpoint — December 18, 2026

Founder approved [SJ01](missions/SJ01_PROFESSIONAL_ENTRY.md) following DISC01–DISC04. Base `336e4b1d21610030cdcfaf6586ccd2982391421e`; remote tree reconstructed locally and all 286 blob hashes matched. Welcome is now read-only, state-aware, reversible via brand/More/sample return, and privacy-forward; direct Home boot and existing setup/financial authority preserved. No new package, schema, storage, financial formula or deployment.

Frozen install, typecheck, lint, docs:check (105 Markdown files) and 176 unit/integration tests passed (Node 26.15.1, pnpm 12.21.0). Seven focused Chromium cases passed; first full run 47/48 (accessible brand heading regression), restored heading without weakening test; final full production suite 48/48 including offline, privacy, release and migration flows. Bundled Chromium download returned HTTP 403; temporary Chromium 158.0.8127.0 and uncommitted test config used instead. Screenshot review at 360/390/1440px; no observed horizontal overflow; on mobile the recorded summary follows the main actions and may require scrolling. Independent participant n=0; physical devices, hosted release and pinned-browser CI remain unverified. No manual CI dispatch. Owner reviews [guide steps](USER_GUIDE.md#sj01--your-local-private-welcome) before any next mission; recommend Medium bounded SJ04, then reassess SJ03/SJ07 separately.

## DISC03–DISC04 design checkpoint — December 18, 2026

Founder authorized desk design; [DISC03](missions/DISC03_MINIMAL_DESIGN.md) compares four options; [DISC04](missions/DISC04_MISSION_SELECTION.md) recommends [SJ01](missions/SJ01_PROFESSIONAL_ENTRY.md) (state-aware reversible Welcome, visible local trust) with a bounded G0–G2 draft. Independent participant evidence n=0; no measured improvement or gate approval. Await explicit owner approval before code. No runtime changes. Scoped docs-link check passed for edited files against full tracked path inventory (unchanged Markdown placeholders).

## Founder feedback checkpoint — December 18, 2026

[DISC02 founder input and desk ideation](missions/DISC02_USER_VALIDATION.md) records the three requested improvements: real local-record summary on Welcome, reversible entry navigation, and prominent local/private positioning. Source confirms existing-record bypass and restricted Welcome re-entry. Proposed one primary design comparison: state-aware, reversible, trusted front door; preserve direct workspace startup and existing safeguards. Independent user validation remains open (n=0); no runtime or G0 approval. No further questionnaire needed for desk ideation. Scoped repository docs-link script passed for the three edited files against the tracked path inventory; unchanged docs represented by placeholders, not a full check.

## DISC01 observation checkpoint — December 18, 2026

[DISC01 evidence](missions/DISC01_CURRENT_JOURNEYS.md) recorded at ed7201e. Remote baseline verified; compared to tested main bfa277f (docs only). Main CI 50292749597: 176 unit/integration and 45 Chromium passed; actual 360/390/1440px screenshot artifact inspected. No new runtime execution (checkout TLS/toolchain unavailable), physical-device or participant observation. Three concrete gaps: monthly preview continuity, Home budget CTA routing/mobile maintenance discovery, and tax-intent discoverability/knowledge burden. Preserve existing capabilities. Next DISC02 is gated on real-user evidence or an explicitly scoped founder-led pilot; DISC03/04 follow only in order. Scoped docs-link check passed for the three changed Markdown files against the complete tracked-path inventory (unchanged Markdown placeholders); no new full-repository docs check. No user-visible change, new implementation, CI dispatch, deployment or merge.

## Discovery baseline (historical) — December 18, 2026

PR #5 merged to main at bfa277fd2a03bdda0ecc685e2ad124c21a31f1d9; [main quality gates](https://github.com/Amonaval/peersonal-wealth-managment/actions/runs/50292749597) succeeded.
`swadhan-guided-journey` was created from that revision. Current round: consolidated product direction approved; immediate discovery scope
DISC01–DISC04 and future candidate briefs indexed separately. No implementation
approved. See [active roadmap](ROADMAP.md) and [delivery harness](harness/DELIVERY_HARNESS.md).
The owner must approve a bounded implementation mission after brainstorming and
design. No application changes, deployments or full runtime suites in this round.
Prior harness-only round: docs-link script passed on 74 Markdown files. Current
round: repository docs-link script passed on reconstructed snapshot of all 105
Markdown files and tracked paths; all 61 mission records are explicitly linked
from the active roadmap. No runtime check required for documentation-only work.
Hosted release and novice validation remain open; current main CI is not evidence
of a verified production deployment or product-market fit. Older entries below
are historical handover records, not active instructions.

**Current branch review, December 11, 2026.** See the [independent engineering
review](reviews/SWADHAN_INTEGRITY_VERIFICATION.md) for the nine mission commits,
runtime results and remaining release gates. Frozen install, typecheck, lint,
documentation, fixture, build and high-severity audit passed. The final runtime
passed 173 unit and integration tests and all 42 production Chromium cases.
The headed Rao family run passed seven cases. D02A remains a design proposal.
The public Vercel origin returns none of the configured security headers tested.
Candidate hosted verification and owner approval remain pending.

## Current execution baseline (December 12, 2026)

PR #4 merged at f005fee; the final integrity branch CI on d17b8b7 passed
(run 48855521932). Main push CI 48870098578 subsequently passed.
The owner authorized the next mission. Hosted QA05 security-header, smoke,
two-build PWA, rollback and physical-device evidence is still unconfirmed in
this session and remains required before broader distribution.

[GROW01A](missions/GROW01A_WELCOME.md): benefit-led responsive welcome,
isolated illustrative preview and direct question entry to the existing
Explore hub; personal save and Playground paths unchanged in that mission.
Full CI on 70bfd157 passed (run 48870817746, all quality steps successful).
Physical-device and novice visual review remain unmeasured.

[GROW01B](missions/GROW01B_ACTIVATION.md): live unsaved starting-balance
preview, in-session draft retention, exact save review and direct sample
Home from welcome. Existing save, database and Playground isolation contracts
unchanged. Full CI passed on 9b657b9 (48872043215).

[WOW01](missions/WOW01_HOME_INSIGHTS.md): read-only Home insight cards,
planned-outgo cash coverage with scope/data gates, same-view operating
surplus when all inputs are recorded, contextual next action. Unit and
production browser regression authored. First candidate a0bdd64 passed static,
unit and build gates; 44/45 Chromium tests passed, with budget drawer timeout
(run 48873588454); audit skipped. Consolidated review fixes and fresh CI pending.
See [consumer review](reviews/CONSUMER_MILESTONE_REVIEW.md). Continue on swadhan-consumer / PR #5. Next: consolidated consumer
review/release, GROW02A, BETA01.

### Historical pre-merge inspection

Remote inspection: swadhan-integrity at b93aafb4 contains all six corrective
commits after 4f86964; main at 0966aee is 15 commits behind. PR #4 was open,
mergeable, with no submitted review; no remote checks were reported on the
verified tip. Previous remote CI on 4f86964 failed. Quality gates does not
trigger on ordinary PR synchronization; manually dispatch on final candidate.
Hosted security headers, smoke, actual two-build update, rollback and
physical-device checks remain pending. No merge or deployment was performed.

Approved next sequence: QA05 → GROW01A → GROW01B → WOW01 → GROW02A → BETA01.
See [roadmap](ROADMAP.md) for bounded scope. D02A is reviewed design only;
D02B/D02C, schema migration and additional architecture are deferred. The
documentation-only priority update introduces no runtime changes. Historical
handoffs below preserve earlier test states; the independent review above
supersedes conflicting local verification and next-step statements.

## Historical mission handoffs

[D02A](missions/D02A_MONEY_MOVEMENT_ARCHITECTURE.md): proposed event/observed-balance authority, atomic transfer and reversal contracts, ownership, reconciliation and v6 migration gates. Design only; no runtime or schema changes. D01E, SEC02 and earlier branch verification still outstanding. Next: consolidated Codex review before D02B or merge.

[SEC02](missions/SEC02_ENCRYPTED_BACKUP.md): optional password-protected complete backups, authenticated binary container, validated atomic restore. Tests authored; security review and full CI pending. Live browser and ordinary JSON/Excel data remain unencrypted. [User guide](USER_GUIDE.md).

[D01E + UX05](missions/D01E_UX05_MONTHLY_REVIEW.md): current balance review/confirmation, in-place registry creation, reconciled expense breakdown and targeted guidance; previous DEP01 TS2741 fix authored. Full verification pending. [User guide](USER_GUIDE.md).

[DEP01 + REL01](missions/DEP01_REL01_RELEASE_READINESS.md): Vercel config, preview CSP/security headers, public build identity, update confirmation and release runbook. Prior D01D CI 48812304624 failed boolean setter typecheck; fix included. Full new CI and actual hosted smoke checks pending. See [deployment](DEPLOYMENT.md) and [user guide](USER_GUIDE.md).

[D01D](missions/D01D_SHEET_CONVENIENCE.md): persistent sheet display settings, selective copy, one-step draft undo and Portfolio typecheck correction; tests authored, fresh full CI required. Previous 48810966776 failed TypeScript in Portfolio, later gates skipped. See [user guide](USER_GUIDE.md).

[SEC01B follow-up](missions/SEC01B2_REVIEW_AND_COVERAGE.md): recorded-account comparison including drafts, compact mobile reporting notes, manual aggregate tags, reviewed full-record state and portfolio link confirmation. Prior CI 48803772139: all static/unit/build gates passed, 34/36 browser cases; two corrective changes authored, rerun pending. See [user guide](USER_GUIDE.md).

[SEC01B first slice](missions/SEC01B_FINANCIAL_CLARITY.md): add-asset overlap acknowledgment, conservative monthly change coverage and missing surplus inputs; regressions authored, full CI pending. See [user guide](USER_GUIDE.md). Further overlap and concurrency work remains open.

Mission handoffs: [BRAND01](missions/BRAND01_SWADHAN.md) · [SEC01A](missions/SEC01A_FINANCIAL_INTEGRITY.md) · [User guide](USER_GUIDE.md). Consolidated on a fresh branch; original refs retained. SEC01A CI 48800670163 passed static and fixture checks, 159/160 unit cases; failure was old error wording, corrected in consolidated commit. Full rerun pending.

SEC01A (development branch): canonical counted-household range guard added to registry, linked prices/mappings, investment event UI, balance updates/refinement and registry import; backup inspection checks current counted totals and corrected historical months. Reviewed archive/restore versions supplied for registry, cash flow, policies and unlink. No schema or backup version change. New overflow, rollback and stale-version cases authored. BRAND01 CI 48798310925 passed static/unit/build gates but failed offline branding locator and family sheet focus timing (32/34 browser cases); both test fixes authored. Full post-change verification pending. Outstanding: future-date projections, full-state conflict tokens across workspace replacement, and aggregate planning/portfolio boundaries outside counted wealth.


BRAND01 (development branch): Swadhan browser, welcome, workspace and PWA identity; shared SVG mark; About explains browser-local storage, sample isolation and plaintext backup risks. Existing database names, backup format and financial contracts unchanged. Browser regression authored; execution pending GitHub CI. Main remains the release baseline until review and merge.

[QA03 consolidated review](reviews/QA03_CONSOLIDATED_REVIEW.md) is the current
branch evidence for UX02A–UX04 and the Monthly Wealth Book. The historical CI
entries below retain their original results.

Excel follow-up: the registry importer reuses identical built-in categories
across separately seeded workspaces. The workbook includes reference tabs for
saved monthly balances, original wealth snapshots and actual cash flow. The
production browser export/import regression and synthetic report checks passed.
The browser regression also reproduced the export crash using an observation
from the early sheet format with no reporting month. The fixed export preserves
the undated amount in Rows to review and downloads the valid reports.
Excel template v2 carries the same complete workspace as JSON. Import previews
a replacement of the local financial records. Template v1 remains a registry
import format. Known undated historical observations survive complete restore
and remain available in the Rows to review worksheet.
The Excel transfer tests matched all 18 populated tables and verified checksum
and stale-preview rejection. The Chromium case restored over an already seeded
destination, compared every stored table again after reload, and opened the
transferred historical balance in the sheet.

The [Rao family verification guide](examples/FAMILY_VERIFICATION.md) includes a
reproducible sample with five ownership profiles and records in every backup
table. The browser journeys exercise registry, ownership, cash flow, protection,
investment valuation, scenarios, and Monthly Wealth Book actions. The transfer
cases compare all saved tables and the checksum after restore and reload in
isolated browser contexts. The guide records the checks to run after each round,
the manual transfer steps and the headed browser commands.

Family verification passed `pnpm install --frozen-lockfile`, `pnpm typecheck`,
`pnpm lint`, `pnpm docs:check`, `node scripts/generate-family-demo.mjs --check`,
`pnpm test` (157 cases), `pnpm build`, and `pnpm test:e2e --workers=2`
(31 cases, including six family journeys). The transfer also passed in headed
bundled Chromium at 125 ms slow motion. The production build emitted its
bundle-size and mixed-import warnings. The documented Google Chrome channel
and physical devices were outside this run.

The Playground uses the same sample from welcome and Guide. Two activities
practice ownership filtering and a historical sheet correction in the normal
screens. Free exploration, reload, and reset all use a separate local database.
The four focused Chromium cases passed, covering mobile offline reopen, both
activities, reset, and unchanged personal backup tables and checksum. The
full run also exposed a responsive-chart check that sampled the viewport
before the chart resized. The test now waits for the same width assertion.
See [PR #2](https://github.com/Amonaval/peersonal-wealth-managment/pull/2) for
release verification.

QA02 revalidated the application from remote main at 5a79bb4fde3572268961e315fcecdeb3a876b5e9.
[Audit evidence](audits/QA02_ENGINEERING_AUDIT.md) covers the scope of the
independent runtime, financial, data, security and visual checks.

| Mission | Current state |
| --- | --- |
| M00 | Implemented. Frozen install, startup, core calculations, IO and offline paths exercised |
| M01 | Implemented subset. Registry, valuations, ownership computations and captures exercised. Guided sample workspaces and broad health views remain deferred |
| M02 | Implemented subset. FIFO and mapped CSV/XLSX are available. Broker/CAS adapters, merges and statutory tax remain deferred |
| M03 | Implemented subset. Manual marks, observed quantities and explicit wealth links. Look-through, automated discrepancy attribution and benchmark analytics remain deferred |
| UX01 | Implemented. Mantine shell, appearance, ECharts and drawers. Legacy forms and some tables still use shared wrappers |
| QA01 | Targeted XLSX compatibility and replay checks independently exercised with synthetic fixtures. Original historical user workbooks remain unverified by QA02 |
| M04 | Implemented educational scenario lab. Property, financing, metals and deposit tests cover explicit assumptions |
| M05 | Implemented actual/plan cash flow, custom tax, protection, local input preferences. No official tax rules or automatic actuals |
| M06 | Implemented phased planner, locked assets, obligations, corpus, stress and seeded simulation. Annual timing and single accessible return distribution |
| QA02 | Runtime and data remediation, independent scenario checks, browser validation and knowledge synchronization |
| M07A | Source and regression cases delivered; runtime gates and screenshots pending. See [mission](missions/M07A_FINANCIAL_PROVENANCE.md) |
| M07B–M09 | Frozen opportunity backlog. |
| UX02A | Focused onboarding and atomic starting balances; CI 48652350417 passed all gates. Device performance and novice observation remain open. |
| UX02B | Consumer home and four primary destinations; CI 48654260075 passed. |
| UX02C | Chart drill-down, responsive navigation and masking exercised in QA03. The mobile resize and disabled-state regressions were corrected. |
| UX03 | Reviewed batch and individual balance maintenance, exact split and stale checks exercised in QA03. Broker-specific adapters remain deferred. |
| UX04 | FD and prepayment question routes and progressive assumptions exercised in QA03. Uncoached household review is pending. |
| D01/B/C | Current and historical sheet workflows, v4 upgrade, v5 round-trip and chart controls exercised in QA03. Remembered sheet settings, per-balance copy selection, draft undo and in-sheet record creation remain open. |

## Open release risks

- Cross-browser PWA updates, independent assistive-technology testing and large
  local datasets need further coverage.
- IndexedDB, ordinary JSON and Excel are plaintext. SEC02 adds optional encrypted backup files. The candidate's configured headers still need hosted verification.
- Historical debt, ownership, allocation links and full automatic attribution are limited.
- Scenario projections depend on assumptions. No official statutory values or calibrated return probabilities are supplied.
- A moderate legacy Node-side dependency advisory remains tracked in the audit.

- M07A cannot establish whether separate manual aggregate assets represent the same underlying holdings; user review remains required. Runtime and large-ledger performance validation are pending.

M07A review hardening: the calculation drawer distinguishes pre-acquisition observations and ledger-derived closed-position zero, provides same-class household overlap hints without automatic deductions, and inspects unlinked positions on demand when no links are active. Runtime verification remains pending; see the M07A mission record.

## Current baseline and next step
Canonical repository: Amonaval/peersonal-wealth-managment. CI run 48589680176
on bb74c5e passed frozen install, typecheck, lint, docs, unit tests and build;
7/8 browser cases passed. The failed case expected the historical QA02 release
heading. Commit 0a3fc73 changes the assertion to stable Getting started;
rerun required, security audit previously skipped. Main merge is gated on
successful checks and review. UX02A is planned, not implemented.

Baseline CI 48645870720 passed all gates (8 browser cases and high severity audit). PR #1 merged into main at 772f076; UX02A branched from that revision. First slice intentionally leaves existing overview/navigation accessible and preview read-only; no financial records are written. Full welcome layout, explicit atomic save, novice usability and device performance remain open. New test authored; CI pending.

First preview CI 48648200631 passed. UX02A follow-up removes onboarding from Overview and unmounts workspace until exit; existing financial/archived records bypass welcome. Skip is local preference and reversible in an empty workspace. Example cannot write. Personal save uses one transaction and rechecks emptiness, records dated estimates, and labels possible incompleteness. Monthly preview remains unsaved by design. Browser cases updated to take the explicit skip path; new focused/isolated/persistence cases authored, not yet executed. No new dependencies or schema. Main unchanged. Mobile screenshots and actual cold-start measurement remain open.

UX02A CI 48650687608: install/typecheck/lint/docs/unit/build passed; Chromium 9/10. Save and reload total assertions passed before a locator matched both the FD name and class cells in one row. Narrowed regression to count matching rows; rerun pending, high-severity audit skipped in failed run. Next three iterations after UX02A closure: UX02B calm comprehensive Home + four destinations, UX02C chart switching and class drill-down, UX03 low-effort balance updates/refinement/import. Heatmap deferred unless comparable data and need exist. See CONSUMER_FIRST.md. No dashboard feature code in this planning change.

UX02B mission: [Home and navigation](missions/UX02B_CONSUMER_HOME.md). Uses canonical counted balances, one adaptive next step, combined allocation and detail, actual monthly records only, real captures only, and four primary destinations with child screens loaded on demand. No new schema/dependencies or financial engine. Existing workflow tests use normal grouped navigation; new home regressions authored. Runtime verification pending. UX02C remains next only after review.

UX02C starts from verified UX02B commit fe9f647, CI 48654260075. Direct desktop child links and mobile All pages menu avoid mandatory hub navigation, while preserving four primary groups and privacy restrictions. One allocation component offers donut, bars, treemap and a shared hierarchy of actual counted asset lines with drill-up breadcrumbs. No new engine, schema or dependency. Independent hierarchy/link/ownership tests and browser chart/menu tests authored. See [UX02C mission](missions/UX02C_VISUAL_WEALTH.md). Heatmaps remain deferred until reliable comparable data. Latest gates and screenshot inspection pending.

UX03: [mission](missions/UX03_EFFORTLESS_BALANCES.md). Active/last used menu group opens, others collapse; chevron changes visibility without navigation. Home and registry share a reviewed atomic balance editor. Assets append dated marks, debts update latest records with optimistic versions, linked assets blocked. Same-class aggregate refinement restricted to eligible quick-setup records without ownership, transactions or links; exact sum required; original id/marks retained with disclosed historical-label limitation. Excel shortcut reuses existing preview importer; broker-specific formats remain pending redacted samples. No new schema or dependencies. Latest CI pending; prior UX02C e2e 13/14, failing test reopened drawer before close, now waits for form to disappear.

UX03 initial CI 48658382389 passed install/typecheck and failed lint on an unused import; removed that import. Remaining gates not rerun by user request. User validates incremental missions locally; full quality workflow retained for main pushes, PR ready-for-review and manual dispatch instead of automatic checks on every development push. Consolidate checks at significant risk/review boundaries. This does not imply UX02C/UX03 runtime verification or release readiness.

UX04: direct Explore entry to the existing FD and prepayment tabs, familiar primary inputs, visible summary of collapsed assumptions, live results, optional detail charts and exports. Other scenario tools retained. No new formulas, persistence, dependencies or navigation destinations. Authored regression for direct routing, assumption editing, chart reveal and masking. No tests/CI manually requested per batched validation agreement. Next: [novice beta protocol](BETA_REVIEW.md), consolidated Codex review and observed blockers rather than new modules. See [UX04 mission](missions/UX04_FINANCIAL_DISCOVERY.md).

Consumer depth ideas captured in [proposed roadmap](CONSUMER_DEPTH_ROADMAP.md). D01 monthly review proposed next, followed by canonical money movement and reconciled insight. Contextual tips require verified primary sources; statement adapters require redacted format samples. Planning only; no application changes or tests requested.

D01 initial Monthly Wealth Book delivered in source: one configurable month-row category/account sheet, household and captured economic profile views, current balance + monthly total edits in one reviewed transaction, actual cash-flow totals and frozen account/profile details on new snapshots. Old captures remain category-only; no backdated wealth fabrication. Zero monthly summaries and overlap guards in engine/entry/restore. No new tables or dependencies. Detailed category entry uses existing Income & spending; arbitrary historical balance backfill, inline creation of accounts, investment-return attribution and statement imports remain deferred. Authored targeted regressions; not executed per batched verification agreement.

User D01 feedback captured: sheet-first inline editing, past-month balances/corrections, alternate orientations, linked multi-line/full-screen charts, optional skippable spotlight guidance, and contextual advanced options. Prioritize D01B then D01C then UX05 before D02. [Depth roadmap](CONSUMER_DEPTH_ROADMAP.md) records safeguards and scope. Documentation only; no application changes or checks requested.

D01B source delivered: inline draft editing, desktop double-click/pencil/touch, keyboard navigation, rectangular paste, transposed sheet, explicit multi-month review/save; historical household balances and corrections isolated in v5 monthlyObservations with backup migration and append-only revisions. Existing detailed entry and registry navigation remain fallback. No inline account creation or expense category replacement yet; planned follow-up before D02. No CI/test execution requested. D01C must use the same historicalView projection, not reconstruct history.

D01B repair + D01C: user reported inline values disappearing on confirm/save. Source inspection identified active editor buffer separate from reviewed drafts and stale post-save live-query rendering. Active cell flushes before review/view changes; failed saves preserve drafts; transaction verifies each requested cell against authoritative persisted records before commit; refreshed result displayed until new-generation query resolves. D01C adds optional multi-line trend panel, relative/absolute balances, time window, full-screen and month jump from the same sheet matrix (including draft values, no fabricated gaps). Regression authored for mixed historical/current edits with last cell not explicitly applied, save, chart, reload. Not executed; actual cause of user's prior data loss and recovery not verified. In-sheet account creation and expense refinement remain pending.

D01B/C follow-up: user reported verification failure with a few edited cells. Verification now reads authoritative tables directly inside the write transaction (historical revision tip, actual cash flow, latest manual mark or loan), rather than the nested projected balance reader. Errors identify the month and human-readable asset; failed drafts remain visibly unsaved beside the sheet. Copy month previews eligible asset/loan values from any visible month, fills missing values by default, optional replacement of saved values, protects existing drafts, excludes income/expenses and derived totals. New past month offers copy from an earlier known month where available. Targeted regressions authored, not executed. Original failure not reproduced in browser; direct-table verification is a candidate repair, not a proven root cause. Inline creation and expense detail remain pending.
