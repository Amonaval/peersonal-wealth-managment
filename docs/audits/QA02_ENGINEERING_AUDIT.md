# QA02 independent engineering audit

## Executive assessment

Wealth OS has a sound local-first architecture and a meaningful set of cash-flow,
ledger and planning capabilities. The baseline could not pass CI's frozen
install and had a defective migration test. QA02 restores the reproducible
dependency graph, closes material correctness and integrity defects, and adds
independent financial and real-browser evidence. The resulting baseline is
suitable for continued engineering and synthetic/local evaluation. Public
release readiness remains limited by device/browser coverage, security
deployment work, large-dataset performance evidence and product claims review.

Audited remote default branch main at
5a79bb4fde3572268961e315fcecdeb3a876b5e9. The Cloud checkout began clean.
Node v26.15.0, pnpm v12.21.0 and bundled Chromium 159 were used locally.
[GitHub Actions baseline run](https://github.com/Amonaval/peersonal-wealth-managment/actions/runs/48557443999)
failed at frozen install. The log identified the missing Mantine, ECharts and
Lucide app specifiers. QA02 regenerated the complete graph and independently
reran the local gates.

## Findings and corrections

| Priority | Finding and evidence | Correction or disposition |
| --- | --- | --- |
| P0 | Frozen install returned ERR_PNPM_OUTDATED_LOCKFILE. The baseline executable unit run then had 110 passes and one failed migration test. That test opened current v4 through WealthDb before trying v2. | Committed the pinned lockfile. Replaced the misleading test with direct v1, v2 and v3 stores upgraded through production v4. |
| P0 | Checksums establish file consistency but native registry JSON was accepted with only base metadata. Wrong amounts, orphan references and inconsistent snapshots could replace a populated database. | Validate all table shapes and references, migrations, ownership and snapshot sums before transactional restore. Browser restore also checks the state observed at review. |
| P0 | Registry preview compared numeric-looking names as numbers and reconstructed missing optional cells as empty. A restore could reuse a version and admit an outdated preview. | Preserve omitted fields, compare money in paise and text as text, and recheck both version and saved record state transactionally. |
| P1 | Float-to-paise ties could round down. Ownership scaled with floats and allocations inferred class hierarchy from punctuation. | Decimal rounding independent of binary tie errors, exact bps arithmetic, explicit parent ancestry with invalid classes reported, and debt freshness shown. |
| P1 | Portfolio converted paise to rupees before daily netting. The XIRR solver could treat such residuals as sign changes and exposed a root in ambiguous cases. | Net paise before conversion, aggregate dates, withhold ambiguous series and use bounded log-space bisection for long dated histories. |
| P1 | Underwater existing properties were rejected before equal-resource modeling. Loan totals could exceed safe paise. Extreme FIRE assumptions could produce a backward capital target with no representable forward path. | Allow underwater existing property, enforce safe loan totals and require a supported forward FIRE projection. |
| P1 | The XLSX fallback bounded some XML after inflation and the native parser ran before expansion checks. Sparse/duplicate headers, formulas and blank-row numbering needed coverage. | Stream-check ZIP entry and accumulated expanded sizes before native or fallback parser, reject malformed structures/formulas, preserve row numbers, tests and independent OpenPyXL fixture. |
| P1 | Chart allocation percentages, names and history remained available in masking. Some visually disabled buttons exposed an enabled state to assistive technology. | Hide underlying rendered breakdowns and history. Expose disabled navigation semantically and keep the arithmetic out of masked results. |
| P1 | Initial npm audit reported two critical, two high and nine moderate findings. | Upgrade Vitest, ECharts and Zod, and use targeted unzipper, uuid and Workbox glob overrides. Full audit retains one moderate legacy Node archiver dependency. |
| P2 | Slider thumb lacked an accessible name. Backup file actions were pointer-oriented. Mobile navigation could run below the viewport. | Named Mantine slider thumbs, keyboard regression, file buttons/status feedback and scrollable AppShell navigation. |
| P2 | Workbox auto-updates could reload unsaved in-memory plans. Canvas widgets were recreated on each input edit. | User-triggered update with visible action. Lazy-load chart renderer and update mounted instances. Remove duplicate registry reads and repeated per-position price scans. |
| P2 | Living docs mixed historical delivery with current status and advertised unavailable features. | Canonical CODEBASE plus ten area guides, reconciled living docs, mission QA follow-ups, validation examples and CI link checks. |

## Financial audit

| Area | Independent evidence | Important limits |
| --- | --- | --- |
| Core wealth | Paise conversion ties, joint shares, dated/stale valuations, class hierarchy, archive/restore, completeness and immutable snapshot outputs. Browser captured ₹1,00,000 before a later mark of ₹1,25,000. | Liability values are current dated observations. Captures preserve totals but do not reconstruct historical debt, ownership or links. |
| Investment | FIFO lots and partial sales, exact remainder basis, full disposal, internal transfers, splits, bonuses, voids, same-day sequence, statement quantities, stale/missing marks. Direct one-year 20% return and the two-root 10%/20% polynomial case. Browser replaced a ₹900 manual valuation with ₹1,200 linked value. | Opening lots and ambiguous/stale/missing return inputs suppress XIRR. Ledger closing trades do not create a tracked cash account. Statutory gains, cash reconciliation and corporate action breadth remain open. |
| Real estate and financing | Independent zero-rate ties, upfront and recurring resource equality, rent/vacancy/upkeep/tax, arm's-length property liquidation and debt, loan principal/payment identities, prepayment and underwater terminal tie. | Simplified tax and basis, monthly timing, nominal fixed debt, no floating resets or jurisdiction-specific costs. |
| Metals and fixed income | Same-budget markup, exit/drag/coupons and break-even. Quarterly ₹1 lakh deposit at 8%/25% assumed tax gives about ₹1,06,136.36 cumulative. Five-month payout gives ₹1,02,500. | Simplified assumed gains and coupon tax, no official deposit/SGB terms, no issuer credit or real quote. |
| Cash flow and protection | Independent ₹45,000 operating surplus/₹30,000 cash surplus case, inclusive plan boundaries, user-defined tax bands with ₹2,05,920 estimated tax, life/reserve gaps and policy boundaries. | No automatic balance postings, statutory tax, insurer coverage overlap or claims evaluation. |
| Retirement and phased FIRE | Existing repository's 15 retirement test cases include 1,030 forward/backward boundary combinations. A separate exhaustive search with a BigInt forward oracle verifies **512 additional** phase, release, contribution and reserve combinations. Zero-volatility agreement and seeded repeatability tested. | Annual deterministic surrounding inputs, IID lognormal accessible returns and modeled trial frequencies. No calibrated probability, mortality, statutory benefit or withdrawal-order optimization. |

For FIRE the lower boundary requires no modeled shortfalls, and optionally that
the two reserve checkpoints per year pass. Tests of the reported capital and
one paise below verify sufficiency and minimality wherever a positive target is
returned in the original boundary suite. Later locked releases never erase
an earlier deficit. The independent oracle enumerates candidate capital from
zero with separate rational growth arithmetic. Extreme input overflow is an
explicit unavailable result. Funding, reserve and terminal corpus have
different meanings and need to remain visible. These are modeled outputs
with no investment forecast attached. [Golden examples](../examples/qa02-validation.md)

## Architecture and persistence

The workspace graph is acyclic at the package level. Domain/engine remain
pure, data keeps Dexie and the ledger write transaction, IO validates file
formats and calls pure validation, and web composes read models. The append
validator is provided by the caller, preserving engine/data direction.
Reference seeds remain unverified placeholders. Core invariant reuse
increased through shared registry validation. Large analytical components
still own draft state, chart configuration and assumption mapping. More
runtime profiling is needed before a worker or a state-management rewrite.

Verified fake-indexeddb upgrades from v1, v2 and v3 preserve rows and indexes.
Backup tests exercise v1–v4, corruption, stale review, replay and restored
state equality. Optimistic concurrency protects regular record updates and
stale import apply. Relationship checks keep tombstones for historical
references. Snapshot and backup reads use transactions. A valid older
workbook remains a convenience import. JSON is the complete format.

QA01 compatibility was reproduced with root-declared namespace prefixes on
workbook, sheet, styles and shared strings. A separate OpenPyXL 3.1.5 registry
workbook was independently generated and imported through the browser.
Malformed data, missing/duplicate headers, ISO/date cells, blank rows,
formula-like text, actual formula rejection, conflicting data, stale preview
and oversized expanded parts are covered by tests. The original two user
workbooks were unavailable. Parser compatibility is bounded to tested
producer/namespace forms. [IO guide](../codebase/04_IMPORT_EXPORT.md)

## Security and privacy

Production browser smoke checks observe local network activity and masking
behavior. No external financial requests, telemetry or runtime remote scripts
were identified in the audited paths. Files are parsed locally. XLSX text is
serialized as text. Current generic CSV export contains a fixed synthetic
investment template. Extending CSV export to arbitrary personal fields needs
dedicated spreadsheet formula protection. The streamed pre-parser limits
bound supported XLSX expansion sizes. They are not a full parser fuzzer.

The final full npm report retains one moderate glob@7.2.3 advisory
[GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g)
under the Node ExcelJS archiver. The browser bundle uses the browser
ExcelJS path. Replacing glob 7 with glob 14 would cross the legacy callable
API. High audit threshold passes and the advisory remains visible. No
credential or actual financial records entered the checkout.

Data and exports remain readable in the originating OS/browser profile.
Balance masking is an interface control. Deployment CSP/security headers,
browser-origin trust, encryption and legal/compliance review remain open.
No cloud sync or market integration was introduced. [Security boundary](../SECURITY_PRIVACY_COMPLIANCE.md)

## Browser assessment

Chromium production validation used seeded data, a 1440×960 desktop, a
390×844 narrow layout, light and dark appearance, and simulated offline mode. An isolated production server served two worker revisions. The waiting worker left an open draft intact and the explicit reload activated the new worker.
All major screens were visited. The dashboard has a consistent first-level
hierarchy and allocation chart. The retirement summary remains accessible at
the top, and less common per-stage inputs are disclosed on demand. Chart
and table summaries still have uneven visual detail across the app. Mobile
tables use independent scroll containers. Dense investment/portfolio
entry forms and the length of analytical pages remain the largest experience
constraints. Dark mode mixes navy shell tokens and neutral Mantine surfaces. Comprehensive assistive-technology, native mobile install and
cross-browser review remain open.

Screenshot captures are shared with the QA02 handoff outside Git and use
synthetic records. Build retained the expected Rollup large-chunk warnings
and two Zod comment-annotation warnings. The startup JS chunk is about 736 kB
minified, ECharts about 560 kB and lazy IO about 1.16 MB. Workbox precaches
roughly 2.56 MiB. Baseline startup JS before chart splitting was 1.25 MB.
The reductions describe bundle size only. No low-end-device timing or
full-capacity dataset claims are made.

## Executed gates

| Command | Evidence |
| --- | --- |
| pnpm install --frozen-lockfile | Baseline failed. Patched installation and final repeat passed |
| pnpm install --no-frozen-lockfile | Regenerated after baseline failure and after explicit vulnerability patches |
| pnpm typecheck | All seven workspace package checks passed |
| pnpm lint | Passed |
| pnpm test | 126 tests across 17 files |
| pnpm build | Passed with production Workbox worker |
| pnpm exec playwright install chromium | Bundled Chromium and headless shell installed |
| pnpm test:e2e | 8 passed using the default synthetic UI setup |
| pnpm test:e2e --workers=2 | 8 passed with an independently generated OpenPyXL workbook and browser restore |
| pnpm audit --json | Final report contains one moderate and zero high/critical advisories |
| pnpm audit --audit-level high | Passed |
| pnpm docs:check and git diff --check | Local document paths and patch whitespace |

Canonical references are [CODEBASE](../../CODEBASE.md), the
[subsystem guides](../codebase), [mission closure](../missions/QA02_COMPREHENSIVE_AUDIT.md)
and [status](../PROJECT_STATUS.md). GitHub CI on the QA02 commit requires the
commit to be published. Tests omitted from the matrix include the original XLSX
files, full browser/device coverage, power-loss recovery, hostile-file fuzzing,
multi-browser rollout, statutory tax and market modeling.
Browser request observation covers the exercised flows and is not a traffic
capture across all environments.

## Independent ratings

| Dimension | /10 | Evidence and limiting factor |
| --- | ---: | --- |
| Financial calculation accuracy | 8.0 | Golden values across the suite and 1,542 M06 corpus cases. Market forecasts, statutory rules and additional product-specific assumptions remain outside the validated model. |
| Data integrity | 8.0 | Real historical schemas, atomic restore/apply, checksum and same-version stale previews. Browser data eviction and longitudinal ownership/debt history remain concerns. |
| Architecture | 8.0 | Clear workspace direction, pure engine and transaction ownership. Analytical screens still assemble complex state. |
| Maintainability | 7.0 | Shared registry validation and canonical docs. Long TSX screens and repeated assumptions require care. |
| Test quality | 8.0 | Independent numeric oracle, integration and Chromium flows. More cross-browser, scale and lifecycle testing is needed. |
| Security and privacy | 7.0 | Local runtime, archive guards, corrected masking and clean high threshold. Plaintext storage and deploy protections remain. |
| UI/UX | 7.0 | Coherent Mantine shell, actual responsive/theme checks and working numeric modes. Analytical flows remain dense and assistive technology coverage is limited. |
| Performance | 6.5 | On-demand ECharts, less duplicate work. Large precache and no low-end-device or larger-ledger timings. |
| Documentation and LLM readiness | 9.0 | Canonical entry point, focused area guides and CI path checks with clear evidence scope. |
| Overall release readiness | 7.0 | Reproducible engineering baseline. Public launch still needs stronger device, security and product claim validation. |

## Priorities for M07 onward

1. Establish shared financial provenance and reconciliation for cash,
   liabilities, portfolio links and scenario copies before adding broad analytics.
2. Define persistent goal allocations and household overlap constraints, with
   independently derived no-double-counting fixtures.
3. Improve dense analytical navigation and investor-facing assumptions
   while keeping core results visible. Expand AT, mobile and cross-browser tests.
4. Pair each new connected data or regulated scope with verified sources,
   consent, deployment headers and a reviewed privacy/licensing boundary.
