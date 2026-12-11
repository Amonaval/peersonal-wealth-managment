# QA03 consolidated product, architecture and financial integrity review

## Executive summary

Reviewed `ux02a-first-value` at `9503e63fc6a1cbd20a7382c81352b82fa6d55c43`
against the remote `main` and merge base `772f076c922acca7564c9192713586a83d829501`.
The comparison contains 17 commits and 66 changed files. All test workspaces,
browser downloads and records in this review were synthetic. The code changes
are in local commits `451471e`, `2a56664` and `769e94e`.

The branch-head browser run confirmed onboarding, grouped navigation, portfolio
replacement and saving an active sheet edit with a historical month. It also
exposed a mobile resize failure. Targeted checks identified silent draft loss
on navigation, a baseline race when another tab saves during inline entry, duplicate loan
representations during month copy, and recategorization during a past account
correction. The branch-head migration and backup tests were five assertions behind
the v5 change. QA03 extended the tests and addressed the confirmed product defects.

**Decision.** Technically ready for a reviewed merge into `main` for continued beta work. The requested functional, data and browser gates pass, and QA03 found no remaining P0 or P1 in the exercised paths. Public release remains gated on the project’s household beta, physical mobile and accessibility validation, deployment review, and the open integrity boundaries in P2-06. The original branch stays available for user review.

## Validation and evidence

The consolidated gates used Node 26.15.0 and the pinned pnpm 12.21.0. Playwright
used the app’s production preview with isolated Chromium contexts. Run from the
repository root. The browser install used a workspace-local
`PLAYWRIGHT_BROWSERS_PATH`, also supplied to Playwright at test time.

| Command | At original branch head | After QA03 |
| --- | --- | --- |
| `pnpm install --frozen-lockfile` | Passed. Initial environment pnpm 11.25.0, repeated with pinned pnpm 12.21.0 | Passed with the Node and pnpm pins |
| `pnpm typecheck` | Passed | Passed across seven workspace packages |
| `pnpm lint` | Passed | Passed after correcting test-only import annotations |
| `pnpm docs:check` | Passed, 53 Markdown files | Passed, 54 Markdown files |
| `pnpm test` | 140/145 passed across 22 files. Three v4 assertions and two legacy envelope fixtures failed | 152/152 passed across 23 files |
| `pnpm build` | Passed, with existing Zod annotation and chunk-size warnings | Passed. Existing Zod and bundle size warnings plus the shared ScenarioControls import warning |
| `pnpm exec playwright install chromium` | Installed Chromium 159.0.8154.6, Headless Shell and FFmpeg. Existing OS libraries sufficed | Available |
| `pnpm test:e2e --workers=2` | 17/19 passed on installed Chromium 156 with a temporary executable override. Monthly Book’s navigation locator matched twice. The allocation page exceeded the viewport immediately after resizing | 24/24 passed on bundled Chromium 159, including production offline, native migration and a fresh-context backup restore |
| `git diff --check` | Clean tracked tree on checkout | Passed |
| `pnpm audit --audit-level high` | Outside the original run | Passed at the high threshold. One moderate advisory remains |

The original missing-month reproduction ran the regression from `9503e63`
against pre-fix commit `8641d3c` with `pnpm exec vitest run
apps/web/src/sheetModel.test.ts -t 'persists historical category month'`.
It failed with `Could not verify 2026-11 · Cash & bank. No changes committed.`
The writer omitted the indexed `month` field. Readback filtered on that field
and rolled the transaction back. The fixed path checks the stored field,
paise amounts and revision successor, and the browser test checks the exported
month and restored sheet. Malformed backup rows with a missing month are rejected
before writes. The failure is historical and the targeted test passes on the reviewed branch. [Original fix](https://github.com/Amonaval/peersonal-wealth-managment/commit/9503e63fc6a1cbd20a7382c81352b82fa6d55c43)

The updated inline and copy assertions also ran on the preserved branch-head
build. Copy offered three values for a two-eligible-value case, the historical
FD subtotal displayed a dash instead of ₹9,300.20, and global navigation produced
no draft warning. The exact responsive fixture reported document width 438 px in
a 390 px viewport immediately after resizing and 390 px after 750 ms. A targeted
intermediate run additionally exposed inaccessible masked menu semantics and
two stale test locators. An early build overlapped the Playwright build and reported an incomplete precache manifest. The standalone rerun reported 24 entries, and production offline browser checks passed.
[Browser regressions](../../apps/web/e2e/qa03-sheet.spec.ts)
[Allocation browser test](../../apps/web/e2e/visual-wealth.spec.ts)

## Findings by severity

### P0

No catastrophic or irreversible data-loss defect was reproduced. Rollback and
corruption evidence applies to the fixtures and transaction paths listed below.

### P1

| ID and status | Evidence and reproduction | Root cause and correction |
| --- | --- | --- |
| P1-01 Fixed | Start an inline edit, change the same balance in a second tab, then review from the first. Also stage a value, select Home, and dismiss the warning. The regression requires the peer’s saved amount, the first tab’s retained draft, and no silent navigation away. [Browser case](../../apps/web/e2e/qa03-sheet.spec.ts) | The screen captured its baseline when staging the value and guarded only some navigation routes. Freeze the baseline when editing starts. Guard app navigation, masking and reload while drafts exist, and keep transactional stale checks. [Sheet](../../apps/web/src/screens/MonthlyBook.tsx) [Grid](../../apps/web/src/components/SheetGrid.tsx) [App](../../apps/web/src/App.tsx) |
| P1-02 Fixed | Capture an account under FD, reclassify it to cash in the live registry, then revise its earlier balance twice. Before QA03 the historical FD subtotal became unknown. After the correction the historical FD subtotal is ₹9,300.20, the frozen profile remains ₹9,100, and live bank savings stay ₹50,000. A subsequent explicit zero override suppresses account sums and retains both historical revisions. [Browser case](../../apps/web/e2e/qa03-sheet.spec.ts) | A missing monthly revision fell back to the global column catalogue, which contains current registry metadata. Use the target month’s capture/revision for classification in both the draft projection and write. [Projection](../../apps/web/src/screens/MonthlyBook.tsx) [Writer](../../apps/web/src/sheetModel.ts) |
| P1-03 Fixed | In Accounts, copy a populated month with a loan into an unknown month after staging a different bank balance. The original preview included both the individual loan and its total, which would fail the overlap guard. QA03 saves the individual loan, derives the total and preserves the bank draft. [Browser case](../../apps/web/e2e/qa03-sheet.spec.ts) | Aggregate and individual loan cells were independently eligible. In Accounts exclude the loan subtotal. In Categories protect an existing component draft in the target month from a copied category or debt override. Keep the write-time overlap guard. [Copy wiring](../../apps/web/src/screens/MonthlyBook.tsx) [Validation](../../apps/web/src/sheetModel.ts) |
| P1-04 Fixed in reviewed balance updates | Enter the largest supported amount, ₹9,00,71,99,25,47,409.91, alongside another asset worth one paise and a loan change. The reviewed transaction must reject the aggregate and retain both tables. Reopening or copying a maximum-sized balance must preserve .91. [Transaction test](../../apps/web/src/balanceUpdates.test.ts) [Exact decimal tests](../../packages/domain/src/domain.test.ts) | Division by 100 followed by string conversion lost paise at the safe integer boundary. The write checked individual values while the canonical dashboard checked the household aggregate later. Use exact text for inputs and copy, keep paise in chart points, and check the canonical current projection before committing a reviewed balance batch. [Money](../../packages/domain/src/money.ts) [Write guard](../../apps/web/src/balanceUpdates.ts) [Trend](../../apps/web/src/components/SheetTrends.tsx) |
| P1-05 Fixed | In the registry open Valuations for a linked equity asset. The former manual form could append a mark while the dashboard and sheet continued to use the linked price. The replacement test preserves the previous ₹900 mark and counts ₹1,200 only while linked. [Browser case](../../apps/web/e2e/portfolio.spec.ts) | The legacy history form bypassed the linked guard used by quick updates. Direct price changes to the portfolio and recheck the link in the valuation transaction. [Registry](../../apps/web/src/screens/Registry.tsx) |
| P1-06 Fixed release-gate coverage | The original suite asserted v4 and constructed v1/v3 envelopes that still included the new table. Those five failures did not reproduce data loss. QA03 opens historical Dexie schemas, exercises a native browser v4 fixture, restores v1–v4, and tests v5 lossless restore, chain rejection and late transaction rollback. [Dexie tests](../../packages/data/src/data.test.ts) [Native migration](../../apps/web/e2e/qa03-migration.spec.ts) [Restore tests](../../packages/io/src/qa03-backup.test.ts) | Schema and backup changes landed ahead of fixture updates. Exercise actual old manifests and retain exact before/after comparisons. Validate historical revision graphs in linear time by walking each root and detecting orphaned cycles. [Backup validator](../../packages/io/src/backup.ts) |

### P2

| ID and status | Evidence and reproduction | Root cause and proposed correction |
| --- | --- | --- |
| P2-01 Fixed | Drill into Real estate in treemap mode and resize desktop to 390 px. The overflow probe reproduced 48 px of extra width during the mobile transition. After reaching masking in the browser, the Income & spending nav button exposed only `data-disabled`, although activation was already guarded. [Browser test](../../apps/web/e2e/visual-wealth.spec.ts) | Remove the layout transition when the shell changes widths, allow the chart grid to shrink, and expose the semantic disabled state. [App](../../apps/web/src/App.tsx) [Styles](../../apps/web/src/workspace.css) |
| P2-02 Open | Browser checks verified both orientations in the same visit. A separate reload probe returned to Months as rows, Categories and the default visible columns. The copy dialog has no individual selection, protected or otherwise, and its preview truncates after eight. Escape cancels the active editor and Discard clears all staged values. Prior draft states cannot be restored. [Sheet controls](../../apps/web/src/screens/MonthlyBook.tsx) [Grid keyboard](../../apps/web/src/components/SheetGrid.tsx) | Session-only state and bulk copy. Save a small set of local sheet display preferences, let the copy preview deselect individual values, and provide one-step undo for draft batches. |
| P2-03 Open | A novice sees the recorded surplus as a dash until income, expenses, tax and loan payments are all known. Tax and loan columns default to hidden. Home may show recorded cash movement with fewer inputs and includes contributions and withdrawals. History and Home show captures, while the sheet adds reported revisions. [Sheet](../../apps/web/src/screens/MonthlyBook.tsx) [Home](../../apps/web/src/screens/Overview.tsx) [History](../../apps/web/src/screens/History.tsx) | Legitimately different measures share weak labels. Explain which ingredients are absent next to surplus, name the cash-flow boundary and distinguish original captures from corrected monthly trends where links lead between views. |
| P2-04 Open | The sheet renders all rows and cells, editable values have two tab stops, and toolbar actions push the first money row below the fold in the populated 390 px screenshot. Charts use canvas with a month selector, with no keyboard equivalent for inspecting a plotted point between series. Browser execution covered keyboard and touch basics. [Grid](../../apps/web/src/components/SheetGrid.tsx) [Trends](../../apps/web/src/components/SheetTrends.tsx) [Styles](../../apps/web/src/workspace.css) | Use one focus target per editable cell and a clearer active-editor label, bring core sheet actions closer to the data, and provide a textual value/month equivalent for chart interaction. Measure row × column cost before adopting virtualization. |
| P2-05 Open | An asset aggregate entered at first run can later overlap separate manual registry records or an independently represented ledger position. Registry never guesses matching accounts. Provenance suggests class overlap and explicit links replace one manual record. [First-run save](../../apps/web/src/firstRun.ts) [Quick balances](../../apps/web/src/balanceUpdates.ts) [Links](../../packages/engine/src/wealth-links.ts) | The same money may be independently represented under distinct IDs. Put the existing aggregate split or replace path where users add detailed records. Keep explicit confirmation and avoid inferred deduplication. |
| P2-06 Open | Registry and import can accept individually valid near-limit values without checking the total household range. Checksummed historical rows with individually valid values can likewise exceed the combined month’s asset range. History projection fails closed when an unsupported aggregate is read. Legacy archive and restore actions outside the QA03 cash-flow change do not all compare the reviewed record. [Registry](../../apps/web/src/screens/Registry.tsx) [Import](../../packages/io/src/pipeline.ts) [Restore](../../packages/io/src/backup.ts) [Historical projection](../../apps/web/src/sheetModel.ts) | The supported combined range and stale checks are enforced at different entry points. Apply the canonical range and optimistic-state checks consistently at the remaining writers, with dedicated high-limit and stale archive tests. The further entry points were source-inspected. |
| P2-07 Open | Sheet dates identify live, saved and reported months. Consecutive-month change can still compare a complete month with a partly recorded month. A relative trend requires its first recorded point in range to be positive. No period-comparability badge or correction-history view exists. [Sheet](../../apps/web/src/screens/MonthlyBook.tsx) [Trend](../../apps/web/src/components/SheetTrends.tsx) | Amount completeness and capture comparability are separate from period presence. Make record coverage and revision dates visible and explain where a comparison is unavailable or incomplete. |
| P2-08 Open | The workbook and chart modules remain lazy, while the production service worker precaches the entire graph. Total precache increased. The synthetic timing probe is below. Reference-device and high-volume stress results remain open. [Vite configuration](../../apps/web/vite.config.ts) [Chart loading](../../apps/web/src/components/Charts.tsx) | New routes and ECharts treemap increase cold precache bytes despite a smaller startup JavaScript entry. Establish a synthetic mobile/offline timing baseline before further splitting or changing the cache contract. |

### P3

| ID and status | Evidence and reproduction | Root cause and proposed correction |
| --- | --- | --- |
| P3-01 Fixed | The initial Monthly Book browser test matched both Home and the sidebar, then used amount-derived table cell names that are no longer the accessible names. [Spec](../../apps/web/e2e/monthly-book.spec.ts) | Scope navigation exactly and assert each named value independently. Preserve the ₹1,40,000 net, ₹30,000 debt and ₹30,000 surplus checks. |
| P3-02 Open | The sheet combines inline controls, fallback form, copy and full-screen chart. Large JSX blocks contain repeated string keys and narrow casts such as `as MonthlyKind`. The migration manifest uses indexed table counts and the legacy scope docs previously said v4. [Sheet](../../apps/web/src/screens/MonthlyBook.tsx) [Backup](../../packages/io/src/backup.ts) | Keep a single typed discriminator for sheet fields when touching those areas. Extend version-specific migration guarantees with the next schema change. No new dependency is required. |
| P3-03 Open | The build retains warnings from upstream Zod annotations and chunks over 500 kB. `CanvasChart` re-applies a whole option and re-registers the click handler as parents re-render. [Canvas](../../apps/web/src/components/CanvasChart.tsx) | Measure chart resize and draft update work with a representative sheet before optimizing. Existing responsive and offline contracts should remain covered. |

## Financial invariants and cross-module wiring

| Flow | Verified or inspected result |
| --- | --- |
| INR entry, validation and storage | **Executed.** Decimal strings map to integer paise. Property tests cover signed safe integers and the upper bound. UI balance entries accept zero and reject negative magnitudes, while liabilities can make net worth negative. Blank leaves a draft unchanged or a value unknown. Rounding policy is half away from zero at conversion. Display and JSON export preserve exact paise throughout the covered paths. |
| Onboarding → registry → dashboard | **Executed.** Example and skip leave real financial tables alone. Confirmed personal setup writes estimated marks and liabilities once and checks workspace emptiness inside one transaction. The representative ₹50,000 bank + ₹1,00,000 FD − ₹30,000 loan equals ₹1,20,000 after reload. Setup’s optional monthly fields are preview-only. [Entry](../../apps/web/e2e/first-value.spec.ts) [Home](../../apps/web/e2e/consumer-home.spec.ts) |
| Registry / ledger → portfolio links → wealth | **Executed.** The synthetic 10 units × ₹120 position replaces the ₹900 registry mark, producing ₹1,200. Unlinked positions stay outside wealth and unlinking returns to ₹900. Cash-flow records, ledger events and insurance cover create no extra asset balance. Ownership scales by subject type, its ID and the economic share. Household counts one included record per subject. Per-item half-away ownership means separately rounded shares can differ by a paise from recombining a household total. [Portfolio browser case](../../apps/web/e2e/portfolio.spec.ts) [Net-worth engine](../../packages/engine/src/networth.ts) |
| Registry and owner shares → snapshot / historical sheet | **Executed.** Captures retain their values, names, class keys and per-profile scopes. Correction rows are append-only with month and subject identity. Household overrides replace category/loan component sums. Corrections did not mutate the latest manual marks, loan outstanding, original snapshot or captured profile shares in tested paths. [Capture](../../apps/web/src/wealth.ts) [Historical browser case](../../apps/web/e2e/qa03-sheet.spec.ts) |
| Actual cash flow → sheet / Home / planning / retirement | **Executed and inspected.** The sheet shows income ₹1,00,000 − living expenses ₹60,000 − additional tax ₹0 − loan payments ₹10,000 = ₹30,000. A loan outstanding of ₹30,000 is separate. Actual records and budget modes stay distinct. Future-dated actuals are withheld from current displayed totals. Transactions reject overlapping summary and detailed entries. Transfers contribute no net flow. Planning’s cash movement includes investing and withdrawals. Retirement copies selected eligible current assets or an explicit monthly budget into editable assumptions. The onboarding preview and monthly actuals do not silently populate retirement. [Book test](../../apps/web/e2e/monthly-book.spec.ts) [Planning engine](../../packages/engine/src/planning.ts) [Retirement](../../apps/web/src/screens/Retirement.tsx) |
| Multi-month draft and concurrency | **Executed.** Desktop double-click, F2/Enter/Tab/Escape, coarse touch, staged past/current edits, rectangular Excel-style tab/newline paste through a browser clipboard event, rejected irregular paste, both orientations, column visibility, full discard, copy protection, active-cell flush, reload and a two-tab conflict. A late cash-flow conflict leaves earlier historical writes rolled back. [Browser cases](../../apps/web/e2e/qa03-sheet.spec.ts) [IndexedDB rollback](../../apps/web/src/sheetModel.test.ts) |
| Charts, history and privacy | **Executed and inspected.** Chart switches and hierarchy reconciled with counted lines. The monthly chart mounted from draft-only history. Browser checks exercised relative mode and full-screen mode. Selecting a month in the full-screen chart returned focus to its sheet cell. A missing intervening sheet month withheld the change value. Source inspection confirmed null chart slots and `connectNulls: false`. Canvas tooltip values and all keyboard chart-point interactions were not exhaustively measured. Masking removed sensitive content and prevented navigation to protected modules. [Allocation](../../apps/web/e2e/visual-wealth.spec.ts) [Trend](../../apps/web/src/components/SheetTrends.tsx) [Reload case](../../apps/web/e2e/sheet-persistence.spec.ts) |
| Export / restore / Excel | **Executed.** The v5 browser run compares all 18 financial tables and checksums across fresh contexts, including zero cash flow, revision IDs, a category override and frozen profiles. Unit fixtures verify declared v1–v4 compatibility, valid v5 graph order, malformed JSON, invalid checksum, incomplete table, missing/invalid month, duplicate IDs/roots, fork, cycle, invalid value and missing/cross-month parent. Stale and late failing restores preserve the previously committed workspace. Existing import tests exercise preview, stale updates, repeated files and ledger replay without partial writes. Excel exports registry records only. [Restore tests](../../packages/io/src/qa03-backup.test.ts) [Prior integrity tests](../../packages/io/src/qa02-integrity.test.ts) |

## Mission status

| Mission | Implementation and evidence | Remaining scope |
| --- | --- | --- |
| UX02A | Focused welcome, example, personal estimate and atomic balance save verified in Chromium. | No direct question from welcome, saved monthly setup, or novice time-to-value results. |
| UX02B | Consumer Home, actual/budget differentiation, missing and zero amounts, negative net worth, profile filtering and four primary groups exercised. | User comprehension of recorded wealth versus accessible cash remains unmeasured. Historical-only Home discoverability needs attention. |
| UX02C | Donut, bars, treemap, drill-down/back, linked replacement, masking, desktop/sidebar and mobile drawer verified in the covered fixtures. | Heatmaps intentionally deferred. Physical mobile timing and assistive-technology testing remain open. |
| UX03 | Reviewed batch and single updates, stale and newly linked protection, exact aggregate split and Excel entry smoke tested. | Broker-specific importer still depends on representative redacted samples. The rename in an aggregate split retains older marks under the same ID, with the limitation disclosed. |
| UX04 | FD and loan prepayment question routes, shared calculator inputs, private scenario boundary and progressive details exercised. | No observed household demand or uncoached comprehension results. |
| D01 | Current wealth and actual monthly income/outgo, captures and household/profile views tested. | Missing-versus-partial flow coverage still needs more conspicuous UX. |
| D01B | Inline drafts, touch/keyboard, paste, transaction, v5 migration and historical corrections exercised. | In-sheet account creation, categorized expense reconciliation, preference retention and per-batch undo remain incomplete. |
| D01C | Optional linked trends, relative mode, full screen and chart mounting from draft values exercised. | Header-driven series selection and exhaustive canvas-point, tooltip and screen-reader verification remain open. |
| D01D / sheet follow-up | Repository history and docs describe copy/month reuse and the save repair as follow-ups. QA03 verified those in the existing D01B/C flow. | No separate D01D mission document found. Per-balance copy selection and a one-action confirmation for unchanged balances are absent. |

## Consumer UX priorities by user value

For a household new to finance, the welcome preview reaches a concrete answer
with three familiar fields. The maintenance path is harder to discover. The
category sheet opens with current asset totals read-only, editing an existing
account requires switching to Accounts, and a hidden tax or loan field can
leave surplus blank. The ranked changes preserve the short onboarding and
reduce the decisions needed for a repeat update.

For an experienced spreadsheet user, exact numeric entry, rectangle paste,
transposition, and explicit review are functional. Reopening resets column
choices, the copy preview treats eligible balances as a batch, and Escape only
undoes the active input. A repeat user pays those interaction costs every
month. These are reviewer observations in synthetic workspaces. The project
beta protocol calls for uncoached household sessions. [Beta protocol](../BETA_REVIEW.md)

1. Make it obvious what will save and what is still missing. Put draft state and
   review next to the sheet data, use readable month/account labels in errors,
   and indicate how to complete a meaningful surplus without requiring detailed
   transactions.
2. Reduce repeated entry for returning users. Retain view settings, let people
   select balances from the existing copy preview, and offer draft undo for a
   mistaken paste or copy.
3. Bring common actions above the fold on mobile. Make the inline edit target
   easier to reach and consolidate the full balance form and secondary controls
   behind a clear fallback. Leave review visible when work is pending.
4. Prevent manual overlap at the moment users add detail. Surface the existing
   replace/split capability and keep its provenance visible after the update.
5. Distinguish original captures, user-reported corrections, and partial-month
   changes. Use the existing table as the accessible counterpart of the chart.

## Performance and limits of verification

On the pinned toolchain, `main` built a 745.77 kB entry (228.89 kB gzip),
560.47 kB chart module (192.40 kB gzip), and 2,624.76 KiB Workbox precache.
The reviewed branch entry was 650.05 kB (204.04 kB gzip, down 24.85 kB gzip), the chart 601.24 kB (206.35 kB gzip, up 13.95 kB gzip), and precache 2,765.14 KiB (up 140.38 KiB across all 24 entries).
Three fresh Chromium contexts per build used a 390 px viewport, 4× CPU
throttling, 40 ms latency and a 2 MB/s download cap. Median entry heading
visibility was 2.13 s on main and 1.17 s on the branch. Median service worker
activation was 2.14 s and 1.58 s respectively. The main entry heading is Wealth
overview and the branch heading is the welcome screen, so the comparison
measures each build’s first available experience. It does not measure equivalent
dashboard workload or human time to first value.

A populated desktop probe used 24 synthetic accounts, 60 historical months and
1,440 reported observations. In a single unthrottled run, the sheet opened in
671 ms, Accounts appeared in 643 ms, and transposing took 676 ms. After
transposing there were 1,891 rendered data buttons. These timings include
Playwright actions and locator waits. The mobile allocation and sheet
screenshots were inspected at a 390 px CSS viewport.

Physical devices, other browser engines, assistive technology, production
hosting, uncoached household beta, actual user backups and high-volume workloads
remain unverified.
