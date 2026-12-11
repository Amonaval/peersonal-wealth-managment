# Rao family sample and verification

The [synthetic Rao family backup](rao-family.synthetic.json) is a fictional
household with Arjun (husband), Meera (spouse), Tara (child), Leela (parent),
and a Rao Family HUF ownership profile. The HUF uses the existing **Other**
relationship, an HUF current account, and an HUF demat account. The sample is
for learning ownership and linked positions. It models no HUF tax or access
rules.

## Explore the sample

For guided practice in the app, choose **Try a sample household** on the
welcome screen or **Playground** in **More → Guide & What's new**. The two
activities use the normal Home and Monthly Wealth Book screens. Select
**Explore freely** to browse the rest of the sample workspace. Try the manual
steps below when you want to exercise the complete backup and restore controls.

1. Open Wealth OS in a new browser profile and skip quick setup. This keeps the
   example in a separate workspace from your own records.
2. In **More → Backup & export**, use **Restore from file** under **Complete
   backup (JSON)**. Select `rao-family.synthetic.json` and confirm replacement
   in the example workspace.
3. Open Home. The fixture's recorded net worth is **₹1,21,07,131** on
   11 December 2026. Select **Rao Family HUF** in the ownership filter to see
   **₹33,96,000**. The household totals count each asset once even when spouses
   share ownership.
4. Open **Monthly Wealth Book**. Select **Categories** or **Accounts** and compare
   household balances and captured profile views. November 2026 includes a
   corrected **₹3,00,000** cash total, actual monthly summaries, and the earlier
   revision. There is also a known zero, an unvalued asset, and an old balance
   with an unknown reporting month.
5. Open **Investments** and **Portfolio intelligence** for the linked equity,
   mutual fund and ETF, plus independent statement observations. In Financial
   planning, use December 2026 to see actual and budget entries. Retirement can
   copy selected recorded capital, budget assumptions and an EPF, PPF, NPS or
   SSY balance.

The fixture covers all 24 built-in asset classes, one custom class, every
liability kind, actual and planned flows, every policy kind, and all 18 saved
tables. Asset values, market prices, rates and policies are invented. The
sample has historical records anchored to 2026 so the results stay reproducible.
Today's view on a later date may show stale dates or a different reporting month.

## Quick manual transfer check

1. In the sample workspace, change November 2026 **Cash & bank** from
   ₹3,00,000 to ₹3,01,234.56. Click **Review & save** while the last cell is
   still open, confirm, reload and check the corrected value.
2. Under **More → Backup & export**, download a new Excel file. In a second
   clean browser profile, skip setup and replace the local workspace with that
   file. Reload. Check the corrected November amount, Home total and HUF
   ownership view against the source. The November correction is historical,
   so the current Home balance should match the source.
3. Export Excel again from the second profile. Spot-check the changed month
   and account in the workbook. The automated tests compare the complete
   records and checksum, including data outside the visible summaries.

## Encrypted recovery rehearsal

1. Restore the synthetic Rao JSON in a separate browser profile using the steps above. Open **More → Backup & export → Download encrypted backup**, enter and repeat a synthetic passphrase, and choose **Encrypt and download**.
2. Open a second clean browser profile, skip setup, and choose **More → Backup & export → Restore encrypted backup**. Select the `.swadhan` file and unlock with a wrong passphrase. The dialog reports a failure. Unlock with the correct passphrase and decline replacement. Home should still show **Not recorded**.
3. Select the file again and confirm replacement with the correct passphrase. Reload and check the household total and the November history. Download an ordinary JSON backup from the destination for comparison. The automated encrypted family case compares all 18 saved tables and the checksum and exercises recovery with an independently encrypted file in an emulated 390px browser context.

## Watch the automated journeys

From the repository root, install dependencies and Playwright Chromium once.

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
```

Run the family cases in a visible window with a 500 ms pause between Playwright
operations. Set `PW_SLOW_MO_MS` to any nonnegative whole number such as 1000 to
watch more slowly. Use one worker to follow one window at a time. The tests use
temporary browser contexts and the local production preview.

```sh
PW_HEADED=1 PW_SLOW_MO_MS=500 pnpm test:e2e:family --workers=1
```

Use the installed Google Chrome with `PW_CHANNEL=chrome`. Bundled Chromium is
the default. A headed run needs a graphical desktop. To inspect individual
steps manually, use Playwright interactive UI with `pnpm test:e2e:family --ui`.

```sh
PW_CHANNEL=chrome PW_HEADED=1 PW_SLOW_MO_MS=500 pnpm test:e2e:family --workers=1
```

PowerShell equivalents for a visible Chrome run:

```powershell
$env:PW_CHANNEL = "chrome"
$env:PW_HEADED = "1"
$env:PW_SLOW_MO_MS = "500"
pnpm test:e2e:family --workers=1
Remove-Item Env:PW_CHANNEL, Env:PW_HEADED, Env:PW_SLOW_MO_MS
```

Clear those environment variables before a normal headless run. To watch only
the complete export and restore, append `--grep "family transfer"`. Temporary
synthetic exports are saved under the transfer test's directory in
`test-results/`.

## Browser coverage

| Area | Family verification | Complementary coverage |
| --- | --- | --- |
| Registry and ownership | Create a category and profile. Add, edit, value, archive and restore an asset and a loan. Reject an invalid ownership split, then verify the saved economic share and unchanged household aggregation. | [Wealth](../../apps/web/e2e/wealth.spec.ts), [batch updates and exact splits](../../apps/web/e2e/quick-balances.spec.ts) |
| Investment ledger and valuation | Record all manual ledger event kinds, reject an oversell and cross-owner transfer, append a void, and retry a CSV with a duplicate ID. Update quotes, flag a statement discrepancy, unlink and relink, and verify the net-worth effect. | [Portfolio](../../apps/web/e2e/portfolio.spec.ts), [sold position](../../apps/web/e2e/investments.spec.ts) |
| Cash flow and protection | Add, edit, archive and restore each actual flow kind, a recurring budget item and a policy. Reject a detailed actual that overlaps a monthly summary. Verify actual and planned records never increase net worth. | [Financial planning](../../apps/web/e2e/financial-planning.spec.ts), [Monthly Wealth Book](../../apps/web/e2e/monthly-book.spec.ts) |
| History and transfer | Correct a historical balance and actual summary, archive a debt, capture a snapshot, then export XLSX and JSON. Open separate browser contexts with zero cookies or origins before each restore. After reload verify visible totals, changed history, profiles and HUF account. Re-export both formats and compare every saved record and the workspace checksum. | [Sheet edits and restore](../../apps/web/e2e/qa03-sheet.spec.ts), [v4 migration](../../apps/web/e2e/qa03-migration.spec.ts), [Excel transfer over an existing registry](../../apps/web/e2e/excel-export.spec.ts) |
| Explore and retirement | Run each major financial scenario on example data, copy eligible records, exercise tax band and retirement scenario edits and removals, export and import a retirement scenario, and verify stored wealth remains unchanged. | [Explore](../../apps/web/e2e/asset-intelligence.spec.ts), [FIRE](../../apps/web/e2e/retirement.spec.ts) |
| First run and device behavior | The family restores start with onboarding skip in a clean context and reload after restoration. | [First run](../../apps/web/e2e/first-value.spec.ts), [mobile and masking](../../apps/web/e2e/visual-wealth.spec.ts), [offline](../../apps/web/e2e/offline.spec.ts), [appearance and navigation](../../apps/web/e2e/qa02-workspace.spec.ts) |

The registry and ownership, cash-flow and protection, and investment tests also
transfer their edited workspaces through Excel and compare the saved records
after restoring, reloading and exporting again in an empty browser context.

## Gate for a verification round

1. Identify the changed journeys and what an observable result looks like.
   Add or extend Playwright coverage for each changed user-facing flow. Include
   meaningful errors, cancel or undo, and data persistence where applicable.
2. For changes to financial records or file formats, compare saved values before
   and after reload, and use a separate context to restore and re-export the
   affected records. Check atomicity and the relevant financial invariants in
   the integration or unit tests.
3. Run the gates below before handing off a user-facing round. Record
   failures, fixes, counts and scenarios still outside the run. Use headed
   review for the UI changes you want to see in detail.

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm lint
pnpm docs:check
node scripts/generate-family-demo.mjs --check
pnpm test
pnpm build
pnpm test:e2e --workers=2
```

Playwright builds and serves the production app. Regenerate the sample with
`node scripts/generate-family-demo.mjs` when its recipe changes. The rule lives
in [AGENTS.md](../../AGENTS.md) and the sample check runs in
[CI](../../.github/workflows/quality.yml).

The cases exercise scenario families and available UI actions. Ownership
profiles, investment accounts and instruments currently have add flows.
Ledger corrections use append-only voids. The suite does not claim coverage of
every numeric permutation, every external bank or broker format, or physical
devices. Device-local appearance and unsaved scenario edits have their own
lifecycle outside a complete financial backup.

## Prompt for a separate planning chat

> I’m working on Wealth OS in Amonaval/peersonal-wealth-managment. Development is
> on `ux02a-first-value`, with `main` as the baseline. Help me think through
> [area or user problem]. Ask for the relevant repo excerpts if you cannot see
> them. Start with the current user journey, the smallest useful improvement,
> acceptance criteria and any saved-data or backup impact. Keep the proposal
> India-first, local-first and focused on ordinary households. Use synthetic data.
> Record the Playwright cases we should add or update, but treat this chat as
> planning. I’ll continue implementation and verification in the Codex workspace.
