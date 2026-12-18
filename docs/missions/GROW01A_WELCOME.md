# GROW01A — First impression and acquisition

## Outcome
Improve the existing first-run welcome, not a separate marketing site. Three
plain-language benefits, primary personal entry, sample and question paths,
and a labelled fictional overview. Example assets ₹1,50,000, debt ₹30,000,
net worth ₹1,20,000; asset mix ₹50,000 bank and ₹1,00,000 deposits. The
static proportional bar describes assets, not performance. The preview never
writes or prefills personal data.

Responsive two-column desktop / stacked mobile, native Mantine controls,
visible focus, text equivalent to the decorative bar, browser-local and backup
disclosure. No new library, API, auth, financial engine, schema or analytics.

## Contracts and verification
Personal setup, skip, save and returning-user bypass retain the existing
first-run state and atomic persistence. Explore entry uses the existing hub
and welcome-dismissed preference; reload defaults to Home as before. The
sample link still opens the separate Rao workspace.

Added Playwright coverage for 360/1440 layout, CTA touch size/visibility,
example arithmetic and label, blank personal setup, back, question entry,
empty Home and reload; captures mobile/desktop screenshots. Existing first-value,
brand and Playground tests cover skip, save/reload and isolation.
Full frozen install, typecheck, lint, docs check, unit tests, production build
and E2E are required in Quality gates. Not executed in the connector-only
environment (no network checkout or pinned pnpm); authored tests are not
evidence of passing. Actual visual review, real-device cold start and novice
10-second comprehension are unmeasured.

Subsequent remote evidence: [Quality gates run 48870817746](https://github.com/Amonaval/peersonal-wealth-managment/actions/runs/48870817746) passed against 70bfd157, including install, typecheck, lint, docs, fixture, units, build, production E2E and high-severity audit. GROW01B later changes welcome sample entry to the existing sample Home.

## Owner review
Fresh browser: inspect welcome at narrow and wide widths; click each entry
using separate clean profiles or reopen Quick setup from empty Home. Confirm
the fictional preview is absent in the blank form and personal Home; sample
is isolated. Verify existing populated workspace bypasses welcome. See
[guide](../USER_GUIDE.md).

## Next
GROW01B (High): first useful result and sample activation. WOW01 (High):
personal clarity from canonical records. GROW02A (Medium): decision discovery.
Keep them separate unless owner approves batching. GROW01A effort: Medium.
