# Using Swadhan locally

Install using the Node/pnpm versions in package.json, then run pnpm install --frozen-lockfile and pnpm dev.

To practice with the Rao family, select **Try a sample household** on the
welcome screen to open the sample Home immediately, or **More → Guide &
What's new → Playground** to open the guided activities. From sample Home,
select **Playground** to follow either activity or select **Explore freely**. Sample edits survive reload. Use
**Reset example** to start over or **Exit playground** to return to your
personal workspace, or **Back to Welcome** to revisit the personal welcome with
balances hidden by default. See the [family guide](examples/FAMILY_VERIFICATION.md)
for a manual backup transfer exercise in separate browser profiles.

1. Open Assets & liabilities. Add assets with a class, liquidity, dated valuation and source. Add outstanding loans separately.
2. Edit metadata or use Valuations to record a new observation; old observations remain. Archive or restore using Show archived.
3. Use Ownership to add, edit or safely archive/restore local profiles and assign legal, economic and tax percentages. Each role must total 100%. Profiles do not restrict access. Select a profile on Overview to see its economic share; unassigned records are excluded in a profile view.
4. Overview shows current recorded balances. Missing valuations are excluded, stale ones flagged. Liquidity is user-classified; not a guarantee of cash access.
5. Wealth history: capture today's household balances manually. Only one capture per date; no retroactive history or investment-performance inference.
6. Backup & export: download JSON or a complete Excel workbook regularly. Review the restore preview before replacing local records. Keep backup files private.
7. Hide balances for casual screen viewing; this is not encryption or access control.

## SJ08 — Review my month

From household Home, choose **Review my month** to open the current review directly,
or **My Money → Monthly Wealth Book → Update this month**. Change only known
balances; existing dated balances are shown, and you can search longer lists.
Confirm an unchanged older amount only if you reviewed it today. Blank leaves a
record unchanged; zero explicitly records zero.

Choose **Income & expenses (optional)** if you know actual amounts.
Do not enter budget estimates as actuals; detailed records stay protected.
Choose **Review changes** to see only changed or explicitly confirmed balances
and actuals, then **Confirm and save**, **Edit amounts** or **Cancel**.

The existing book shows the previous consecutive month, current recorded net
worth and a comparable change when coverage permits; unavailable is not zero.
Change is not investment return. Choose **Capture today's balances** if you
want a dated record; saving changes alone does not create a snapshot.
Try in a synthetic workspace: compare ₹1.2L with ₹1.5L after two increases,
cancel one draft first, reload after saving and confirm both values persist.
See [SJ08](missions/SJ08_GUIDED_MONTHLY_REVIEW.md).

## SJ10 — Correct or safely archive investments

Open **My Money → Investments**. In Investment accounts or Instruments,
select **Edit** next to the record. Account name/provider and instrument
display name can be corrected without changing IDs, balances or history.
For unused records, owner/account type and symbol/ISIN/instrument type can
also be corrected. A registered ISIN is the instrument key if provided;
the same key cannot be reused even when archived.

If any transaction, price, statement or wealth link refers to the record,
including historical/voided/archived references and transfer destinations,
identity fields are locked and archive is refused. This also applies to
closed or zero-unit positions. Do not use a name change to substitute a
different investment. Existing transaction correction remains separate.

Select **Archive → Confirm** for an unused record, or Cancel. Use **Show
archived accounts/instruments → Restore** to reinstate the original ID.
Archived records are excluded from active selections. Complete JSON/Excel
backups preserve them. A stale edit or import review must be reopened.

Verify in the synthetic Rao family: rename Arjun demat and Demo equity,
confirm their position quantities, remaining cost and linked household
net worth are unchanged, then try archive (blocked). Add an unused
account and instrument, edit their identity, archive and reload; check
both ledger and portfolio selectors, then restore. See [SJ10](missions/SJ10_INVESTMENT_METADATA_LIFECYCLE.md).

## SJ09 — Correct or safely archive a household profile

Open **More → Family and ownership (Ownership)**. Choose **Edit** beside a
name, correct the name or relationship, then Save changes or Cancel. Your
own profile can be renamed but not archived or converted. A profile is an
ownership identity, not an independent workspace or access boundary.

Choose **Archive** and confirm. Only profiles without any active ownership
assignment (including on archived money records) or investment account
reference (including archived accounts) can be archived. No money or shares
are redistributed. A blocked archive explains which references need review.
Use **Show archived profiles → Restore** to reinstate the same identity.

Verify with the synthetic family: rename Meera, check that the same account
and ownership shares remain, then try to archive her (blocked). Add an
unreferenced profile, edit it, cancel archive, archive and reload, confirm
it is absent from the Home and investment owner selectors, then restore.
Capture history retains original names. Complete JSON/Excel backups retain
archived IDs and allow restoration. Registry worksheet edits are not an
archive/restore mechanism. Full workspace reset remains under Backup & export.
[Mission](missions/SJ09_PROFILE_LIFECYCLE.md).

## SJ01 — Your local, private welcome

First-time visitors see a clearly illustrative ₹1,20,000 example. **Understand
my money** opens a blank personal setup; **Try a sample household** opens the
isolated Rao Home; **Explore a money question** and **Skip for now** enter the
workspace without saving balances. Existing or dismissed workspaces still open Home directly.

Reopen Welcome at any time via the visible **Swadhan / Welcome** button at the top. No separate More item.
Existing records show the actual recorded household net worth, including zero
or negative values, with date and coverage caveats; missing valuations show
Not recorded. **Continue my workspace** returns to Home. Empty workspaces can
start setup again. Local records stay in this browser; no account or bank
connection is required. Back up before clearing browser data. Masking is not a
lock or encryption; encrypted export protects only the exported file.

Verify with synthetic bank ₹50,000, FD ₹1,00,000, loan ₹30,000: save, reload to
Home, reopen Welcome and compare ₹1,20,000 with Home. Hide balances before
opening Welcome; check hidden amounts, reveal, and hide again. Explore a
question and return using the brand. Try sample → Back to Welcome (hidden
by default); reveal to confirm personal totals are unchanged. Cancel leaving
an unsaved monthly sheet via the brand; the draft stays. On an empty dismissed
workspace, top Welcome → Understand my money goes directly to blank setup.

[Current mission](missions/SJ01_PROFESSIONAL_ENTRY.md) · [Original welcome](missions/GROW01A_WELCOME.md).

## GROW01B — First useful result

Start from welcome → **Understand my money**. Enter one known amount and
see the unsaved net-worth estimate. Optional assets and monthly amounts stay
in the same form; Back retains them while you remain on welcome/setup.
Unknown is blank; zero is a known balance. Monthly inputs preview
surplus/shortfall and bank-savings runway; optionally confirm them as budget estimates (SJ04). **Save my starting balances** lists the exact known records,
including zero and collapsed optional assets. **Edit amounts** cancels review
without saving; **Confirm and save** uses the existing atomic save and opens
Home. **Continue without saving** exits without posting any amounts.
Reloading or leaving discards an unsaved setup draft.

Sample welcome entry now opens Rao Home directly (fresh sample net worth
₹1,21,07,131). The **Playground** button opens ownership and monthly editing
activities; existing sample edits persist, and **Reset example** restores
the synthetic records. Exit returns to personal data without copying anything.

[Mission and verification](missions/GROW01B_ACTIVATION.md).

## SJ04 — Keep monthly amounts and start fresh

Quick setup → **How much do I save each month?** → enter take-home income,
living spending including EMIs (excluding investing and taxes), and the EMI
portion (0 if none). Review balances, opt into **Save monthly amounts as a
recurring budget**, inspect the separated amounts, then **Confirm and save**.
Blank EMI prevents saving a combined spending total; uncheck to save balances
only. Monthly estimates are not transactions. Tax not entered remains unknown.
Visit **My Money → Income & spending → Monthly budget** to edit or end the
starting totals, or archive them before adding overlapping detailed items.

Try bank ₹50,000, loan ₹30,000, income ₹45,000, spending ₹35,000, EMI ₹5,000.
Expected Home: ₹20,000 net worth, around 1.4 months of recorded outgo coverage.
Budget: ₹45,000 income, ₹30,000 living expenses, ₹5,000 EMI; reload persists.
Actual transactions remain empty. Backup/restore includes the budget.

To reset test data: top **Welcome → Backup or reset workspace** (unhide
balances first), or More → Backup & export. Download a backup first.
Under **Start fresh → Reset personal workspace**, type RESET only if you intend
to permanently remove every personal financial record and household profile.
Cancel preserves all records. Successful reset returns to fresh Welcome with
default categories and Me; sample records and downloaded files are unaffected.
To recover, Skip for now → More → Backup & export → Restore from file.
Appearance and other presentation preferences are retained.

[Mission and verification](missions/SJ04_MONTHLY_SETUP_CONTINUITY.md).

## SJ03 — A useful Home and direct next action

Home keeps recorded net worth first, then shows one useful next step based on
saved records: review incomplete balances, update older editable household
balances, review cash records, review the monthly budget, or explore a decision.
Opening or cancelling a task does not complete it. The action updates after
a confirmed change. **Update balances**, **Open monthly wealth book** and
record review remain nearby when applicable; the existing allocation and history
remain below the monthly picture. A profile view uses only its economic share;
household budget insights are withheld. Hide balances removes these insights.

Cash & bank coverage uses nonnegative counted cash/bank lines marked liquid
and positive recorded planned outgo (living expenses, recorded tax and loan
payments). It is not guaranteed accessible or a complete emergency assessment.
Stale/incomplete balances, missing expenses, invalid budgets or known debt
without planned payments withhold coverage. Actual spending does not substitute
for a plan. The operating-surplus insight requires all four entry kinds (income,
expense, tax, debt payment). On the monthly card, cash movement requires
recorded income and outgo; missing figures stay unknown. The card distinguishes
actual transactions from budget assumptions and opens the corresponding view.

Verify in a separate clean browser profile:
1. Skip Welcome: net worth Not recorded; Quick setup available.
2. Save bank ₹3,00,000, FD ₹5,00,000, loan ₹1,00,000. Home shows ₹7,00,000
   net worth, ₹3,00,000 marked liquid. **Review monthly budget** opens Monthly
   budget directly. Open Add budget item, cancel, and return to Home: the action stays.
3. Add Expense ₹40,000. Home requests planned loan payments. Add Debt payment
   ₹10,000; Home shows 6.0 months against recorded planned outgo ₹50,000, and
   **Explore a decision**. Reload, hide/show balances, open the monthly book.
   Archive the debt-payment item; the budget action returns.
4. With a manual balance dated more than 90 days ago, check Home suggests
   **Update balances**. Cancel leaves it unchanged; review and confirm a
   changed amount, or confirm an unchanged older balance via monthly wealth book.
5. On the Rao sample, switch Economic ownership to an individual or HUF;
   check household budget is absent, then restore household scope.
6. Save only a monthly income estimate from setup: income is shown; missing
   outgo and planned cash movement remain Not recorded.

[Mission and verification](missions/SJ03_ADAPTIVE_HOME.md) · [Original insight calculations](missions/WOW01_HOME_INSIGHTS.md).

## SJ06 — Correct or remove monthly records

Open **My Money → Income & spending**. A fresh visit opens Monthly budget if
there are saved budget records but no current-month actual transactions; otherwise
it opens Actual transactions. Switching views or reporting month is retained
while navigating around the workspace. Home opens the exact view and current
month its action refers to; Monthly Wealth Book detailed flows open actuals for
the selected month. Select **Monthly budget** for recurring planned amounts, or
**Actual transactions** for recorded payments/receipts. A page reload starts a
fresh context based on saved records; no financial data changes.
The register is above the charts. On mobile, each record shows amount, details
and visible Edit/Archive actions without needing to swipe the table sideways.

- **Edit** changes the existing record; Save cash flow confirms, closing the
  drawer without saving leaves it unchanged.
- **Archive** opens a confirmation. Cancel keeps the entry. **Archive entry**
  removes it from active totals across its recorded period, not just the
  reporting month. **Show archived → Restore** lets you recover it, subject to
  the existing overlap checks.
- To stop a recurring expense rather than correct a mistakenly entered item,
  edit its **End date**: the last month it applies to is inclusive. For example,
  a November 30 end date keeps November in the budget but excludes December.
- Record applicable EMI as **Debt payment**, separate from Expense, so it is
  not double-counted. Home's coverage prompt is conditional on adequate
  recorded balances and a monthly budget; if debt is recorded but payments
  are missing, it directs you to Monthly budget and the Debt payment type.
  Do not invent payments for a loan that has none.

Verify using the SJ03 synthetic ₹3L bank / ₹5L FD / ₹1L loan. Add Expense
₹40,000, edit to ₹35,000, reload and open Income & spending directly; Monthly
budget opens and the changed amount persists. From Home open Review monthly
budget, return Home and reopen Income & spending through My Money: the same
records and amounts appear. Switch to Actual transactions and a different
reporting month; navigate away and back through My Money to confirm both are
retained. Home's budget action still opens the current month's budget. Cancel Archive then confirm Archive entry, show archived and restore.
Edit back to ₹40,000 and add ₹10,000 Debt payment; Home shows 6.0 months of
recorded planned outgo coverage. Archive the payment; the missing-payment
prompt returns when other coverage gates pass. For a separate synthetic plan
starting November, edit an end date of November 30; November retains the
amount and December excludes it. No Actual transaction is created.

[Mission and management audit](missions/SJ06_CONTEXTUAL_ASSISTANCE.md).
Other record-management gaps remain separately scoped.

## Synthetic validation walkthrough
In a clean browser profile, add a cash asset of ₹100,000 and a property of ₹500,000 (illiquid), plus ₹200,000 outstanding loan. Expected household net worth ₹400,000; assets ₹600,000, liabilities ₹200,000, liquid ₹100,000. Capture a snapshot; change property valuation to ₹550,000 and confirm the snapshot stays ₹400,000. Archive/restore the property and export/restore JSON. Use a separate test browser profile rather than mixing example balances with your own.

## Investment ledger (M02)
Create an account with owner, register an instrument, select both and record events. Opening lots require original acquisition date and actual cost. Enter positive gross and charges in rupees; sequence distinguishes events on the same date. Split uses new:old ratio; bonus uses additional:existing ratio. Transfer between accounts of the same owner preserves cost and date. Void an incorrect event then add the replacement; dependent events can prevent voiding. Import CSV/XLSX first sheet with mapped externalId,date,kind,quantity,gross,charges,sequence. One account/instrument per file. Preview before apply. Download the synthetic example on the Investments screen. Expected example remaining 8 units, ₹804 book cost, ₹38 realised gain. Ledger is separate from manual wealth; never sum them. Both complete backups include the ledger.

## Portfolio intelligence (M03)
Choose instrument and enter observed price per unit with date/source. Select analysis date for position values, gains and household XIRR. Record closing statement units for reconciliation on their own date. Link a matching manual asset to a selected account/instrument only if it represents exactly those holdings; remove overlap manually. Dashboard substitutes ledger valuation, never adds the position a second time. Unlink to restore manual valuations. For synthetic walkthrough see docs/examples/portfolio-validation.md.

## M04 — Asset intelligence
Open **Explore → Home, loans & deposits (Asset intelligence) → Real estate**. Choose one of the three everyday
property questions. Enter the price, down payment (or outstanding home loan),
comparable rent and years to compare. The example is illustrative. Loan amount
is purchase price minus down payment; choose Pay the full price in cash to hide
loan rate/term. The property sliders reach ₹20Cr; exact rupee entry also works
above that range. Fractional years round to the nearest month.
Open **Change loan & monthly costs** and **Change growth, selling costs & taxes**
to review all assumptions. When records exist, **Use my recorded property or loan
→ Copy selected values** copies available dated values once, not a loan
association. Confirm acquisition basis, rate and remaining term yourself.
Compare matched budgets, monthly costs, estimated net wealth, remaining loan
and net sale proceeds. The sensitivity rows show how changing property price
growth affects the comparison, not a recommendation. **See full cost breakdown
& family preferences** opens details; **Export scenario** saves assumptions
and results as JSON. Scenario state is temporary and never changes actual
wealth or goes into financial backups. See the [RE01 mission](missions/RE01_PROPERTY_DECISION_EXPERIENCE.md).

Verify: ₹1Cr home, ₹20L down, ₹80L loan at 8% for 20 years, ₹7L purchase costs,
₹30k rent and ₹5k owner costs; compare 10 years, property rise 6%, rent and
owner-cost rise 5%, net investment return 8%, exit fee 2%, sale tax excluded.
EMI ₹66,915.21; buyer net wealth ₹1,20,35,057.93 vs renter ₹1,22,67,199.66
(₹2,32,141.73 difference). Try 4% and 8% property growth; the direction can
flip. Change the property slider to ₹20Cr, enter a value above it, choose
cash purchase, then restore example assumptions. Test other modes and return
Home; actual data is unchanged. Rent deposits, under-construction payment
schedules, variable rates, inflation-adjusted values, major future costs
and owner-use tax relief are not modeled.

Prepayment, Gold & silver and Fixed income keep their existing workflows.
For deterministic engine examples see [M04 validation](examples/m04-validation.md).

## M05 — Financial planning and preferences
Settings → Scenario value controls: Both (default), Sliders or Numbers. The preference persists on this device and is shared by M04/M05 scenarios; slider-only mode has an exact-entry option. Financial planning → Cash flow: choose reporting month and Actual transactions or Monthly budget, add/edit/archive rows; monthly plans are not posted as transactions. Use consistent net/gross salary treatment. Tax estimator: enter a verified schedule with the year/source; defaults are fictional. Protection: record policies, review expiry, manually enter applicable coverage and earmarked assets. Copy household debt if helpful; the separate cushion scenario can copy essential outgo. Complete JSON and Excel backups include the planning registers. The Excel report tabs display actual cash flow. Tax and needs scenarios are temporary; coverage never increases net worth.

## M06 — Retirement & FIRE
Open Retirement & FIRE. Use the synthetic example or explicitly select eligible recorded assets to copy accessible capital, copy monthly budget into first stage, or copy a recorded retirement balance into a locked bucket. Verify net income, expenses, debt, release dates and overlap. Adjust ages, inflation and return; the live summary updates. Add stages and obligations; end age is exclusive. Review detailed yearly cash flow, first shortfall, reserve breach and required capital. Pin a plan to compare changes or find the earliest funded final-stage age. Set shock age and rate; run seeded Monte Carlo explicitly after assumptions change. Use Retirement instruments for a separate generic accumulation projection. Export scenario JSON to retain assumptions; import it to restore the model (not portfolio data). Scenario state is temporary, files contain financial data, not included in wealth backup. No statutory or live rates.

## Transfer a workspace to another device

1. On the original device, save open edits. Go to **Backup & export** and choose
   **Export to Excel** or **Download backup** for JSON.
2. On the destination, open **Backup & export**. Choose **Import from Excel** or
   **Restore from file** for JSON. Review the export date and counts before confirming.
3. For Excel, select **Replace local workspace**. Your destination now has the
   saved financial records, wealth profiles and history from the original device.

Both formats preserve all saved financial records. Keep these files private.
The Excel report tabs show saved values for reading. To apply spreadsheet edits
to the registry, choose **Preview registry edits**. Older Excel exports have
registry import only. Return to the original workspace for a complete export.
Appearance and other device preferences, unsaved edits, and separate scenario
files have their own lifecycle.
If the workbook has a **Rows to review** tab, it lists saved entries with missing
or invalid reporting details. An early sheet version could save a balance
without its month. Use the stored amount to re-enter the balance when you can
confirm the reporting month.

Use **Hide balances** to hide named records, allocation figures, charts and
snapshot history. Shared device access is controlled by the OS/browser profile.
Settings offers **Both**, **Sliders** and **Numbers**. In Sliders, use **Enter exact
value** when needed. Arrow keys adjust a focused slider. Numeric entries outside
its practical bounds remain editable. Save in-progress work or export scenarios
before choosing **Reload to update**.

## M07A — View calculation
On Overview, choose View calculation beneath Net worth. Included shows effective recorded balances, dates, sources, ownership and contributions; Excluded shows why a subject did not enter the total. Portfolio reconciliation shows replaced manual observations and unlinked positions (whole-position amounts, not profile shares). Review portfolio links opens the existing mapping screen. Do not add a manual aggregate that already represents these holdings. Hide balances removes the detail view. See [synthetic walkthrough](examples/m07a-validation.md).

M07A review hardening: the calculation drawer distinguishes pre-acquisition observations and ledger-derived closed-position zero, provides same-class household overlap hints without automatic deductions, and inspects unlinked positions on demand when no links are active. Runtime verification remains pending; see the M07A mission record.

## UX03 — Update money with less effort
From Home or Assets & liabilities choose Update balances. Enter only changed
amounts, leaving other fields blank. Review before/after amounts and confirm.
Use the per-record Update balance action for a single asset or loan. Asset
observations append to history; loans use latest-state balances. If another
edit occurred since opening, reopen and review. Linked investments must be
updated through portfolio prices. For eligible starting aggregates choose Split
starting balance; names and positive amounts must add up exactly to the old
total. First part retains original record/history (older marks describe the old
aggregate). Other parts start today. No trades or cost basis are inferred.
Import Excel from registry opens the existing preview workflow. Use the sidebar
chevrons to show one menu group without leaving your screen.

## UX04 — Explore a financial question
Open Explore and select Explore my deposit or Compare my options. Enter the
basic amounts and rates; the summary changes immediately. Change additional
assumptions reveals tax/inflation/interest handling or the alternative return
and horizon. All default values are illustrative. Reveal the growth or comparison
chart for more detail. Export scenario to retain assumptions and results; the
scenario does not change actual financial records. All original scenario tabs
remain available. Scenario drafts are temporary within a lab visit.

### Reuse a month
In Monthly Wealth Book, choose Copy month, select source and destination, review the eligible balances, then Copy to sheet. Missing cells fill by default. You can explicitly replace saved editable balances; pending edits are protected. Adjust changed amounts and review/save. Income and expenses are not copied. Use Accounts view for current individual balances. Highlighted drafts and Review & save mean the changes have not yet been committed.

## BRAND01 — Swadhan identity

Open the welcome screen or Home and check the Swadhan name, app icon and browser title. Open **More → Guide & What's new → About Swadhan** for the alpha version and browser-local storage limitations. Try the Playground, then exit to your personal workspace. Rebranding does not migrate the database; use the same website origin and browser profile to retain records. Existing installed PWA identity may update on a later browser/manifest refresh. See [BRAND01 mission](missions/BRAND01_SWADHAN.md).

## SEC01A — Financial integrity and rejected saves

Normal entry and review are unchanged. If a save would overflow the supported household total or the reviewed record is stale, the app rejects it rather than partially saving. Reopen stale forms, review the newer values and retry. For testing only, use a clean synthetic browser profile: add a cash asset worth ₹90071992547409.91, then try another asset worth ₹0.01. Expect a combined-balance error; close the form and reload, then confirm only the first asset exists. Never enter these amounts in real records. Check ordinary asset/loan updates and archive/restore in the Playground. See [SEC01A mission](missions/SEC01A_FINANCIAL_INTEGRITY.md).

## SEC01B — Review overlap and monthly comparisons

In a clean synthetic workspace, use quick setup with ₹50,000 Bank savings. Open **My Money → Assets & liabilities → Add asset**, select Cash & bank and enter ₹1,000. The form warns that the starting balance may already include it. Save without confirmation should be rejected. If the new money is truly separate, check the acknowledgement and save; after reload Home should show ₹51,000. If the amount was already included, close the form and use **Update balances → Split starting balance** when eligible instead of adding it twice.

Open **My Money → Monthly Wealth Book**. Change is blank when consecutive periods cannot demonstrate matching recorded account coverage. The row note explains unavailable change and lists missing income/expense/tax/loan inputs when surplus cannot be calculated. Record known zero explicitly. The chart still shows recorded balances, not a comparable performance series. See [SEC01B mission](missions/SEC01B_FINANCIAL_CLARITY.md).

## SEC01B follow-up — Recorded coverage, aggregate tags and stale review

In Assets & liabilities, add the tag `aggregate-balance` to a manually maintained combined balance. Subsequent additions in its root category require acknowledgement that they are separate money. Quick-setup totals behave the same. When linking an investment in Portfolio intelligence, the confirmation names the selected asset and other unlinked manual records of the same class; cancel if they may represent the same holdings. Nothing is deducted automatically.

Monthly Wealth Book Change compares consecutive recorded account identities, including explicit account-level corrections/drafts; it remains unavailable for mismatched coverage, category overrides, incomplete/stale live records and historical profiles. This is not investment performance or proof of full household coverage. Open Reporting coverage by month under the grid for missing surplus inputs in either orientation. The sticky month column is narrower on phones.

If a record changed since review, reopen the form and review it; updates, archive and restore compare the reviewed record contents as well as its version. Try normal save and cancel paths with sample data. See [follow-up mission](missions/SEC01B2_REVIEW_AND_COVERAGE.md).

## D01D — Remember your sheet, copy selected balances and undo

Open **My Money → Monthly Wealth Book**. Choose Accounts or Categories, Months as rows or Assets as rows, and use Columns to choose visible records. Each detail view remembers its own column choices; the orientation and extra cash-flow columns also survive reload. Personal and Playground preferences are separate on this browser. Individual profile selection is temporary. Choose Columns → Reset sheet layout for the original defaults.

To reuse balances, add a past month if necessary, select Copy month, choose the source and target, optionally allow replacing saved balances, and review every eligible before/after value. Select all, Deselect all or tick individual records. Existing drafts in the destination stay protected; hidden, equal, read-only and cash-flow cells are excluded. Source values reflect displayed drafts. Copy to sheet stages selected changes only. Cancel copy makes no draft change.

Use Undo last draft change to reverse the most recent applied edit, paste or copy as one operation; earlier drafts remain. Apply or cancel an active editor first. This is one-step draft undo, not reversal of saved financial records. Review & save remains required; Discard removes all drafts. Verify a synthetic month with ₹45,000 bank draft and a copied ₹1,00,000 FD: undo removes the FD copy but keeps the bank draft; save and reload to confirm persistence. See [D01D mission](missions/D01D_SHEET_CONVENIENCE.md).

## DEP01 + REL01 — App version and safe updates

Open **More → Guide & What's new → About Swadhan** to see product version, build revision and build time. What's new summarizes the recent sheet and integrity changes. Build dev means a development session; unidentified means Git metadata was unavailable at build time.

If Swadhan offers an update, save all financial drafts and export unsaved scenarios first, including work in other tabs. Choose Later to continue the current version or Reload to update and confirm. Monthly Book asks before discarding unsaved work. Cancelling either confirmation leaves the update waiting. After updating on the same website and browser profile, verify the new build identity and your saved balances. Keep the browser's site data. See [deployment runbook](DEPLOYMENT.md) and [mission record](missions/DEP01_REL01_RELEASE_READINESS.md).

## D01E + UX05 — Review current balances and expenses
Open **My Money → Monthly Wealth Book → Update this month**. Older known eligible balances show their observation dates. Enter changed amounts, or explicitly tick Confirm unchanged (or confirm all eligible unchanged balances) after reviewing actual values. Same-day, missing, blocked and ledger-controlled balances are not confirmed automatically. Review and save appends dated evidence; it creates no cash movement. An estimated mark remains estimated. Clear confirmations to skip them.
Use **Living expense categories (optional)** to enter up to 20 distinct categories with positive amounts. Record a known zero in **Living expenses total (₹)**. To verify with synthetic data, save a ₹3,000 total, then reopen **Update this month** and break it into ₹2,000 for Food and ₹1,000 for Travel. The breakdown replaces the single monthly total. After reload both categories should be visible, the total should still be ₹3,000, and the sheet should direct further edits to **Income & spending**. A mismatched amount is rejected during review.
Use **Add asset or loan** from a clean sheet to open the existing validated registry form without leaving. After the save, **Update this month** includes the new record. Choose Accounts or Columns to find it in the sheet. To verify cancellation, start a synthetic loan and close the form. Its name and amount should stay out of the sheet after reload. Use the full registry for advanced changes. See [mission](missions/D01E_UX05_MONTHLY_REVIEW.md).

## SEC02 — Encrypted backup and recovery

Go to **More → Backup & export → Download encrypted backup**. Choose a unique passphrase of at least 12 characters, repeat it, then **Encrypt and download**. Keep the `.swadhan` file and passphrase separately and enter the passphrase exactly, including any spaces. Recovery requires that passphrase. In a clean browser, open **Restore encrypted backup**, select the file, choose **Unlock and review**, then confirm the replacement. A wrong passphrase, damaged file or cancellation leaves saved records unchanged. Try the [synthetic Rao family recovery](examples/FAMILY_VERIFICATION.md) before using your own records.

Encryption protects the exported file, not the live browser database. Ordinary JSON and Excel files are still unencrypted. Passphrases are not stored or sent to a server. [Mission](missions/SEC02_ENCRYPTED_BACKUP.md).

Desktop and emulated mobile verification results are recorded in the [independent branch review](reviews/SWADHAN_INTEGRITY_VERIFICATION.md).

## D02A — Future money movements (design only)
No new transfer button yet. Continue to use Update balances and existing investment/cash-flow screens. The proposed workflow is to select two known balances, enter amount, review both before/after, then commit once; internal transfers do not increase net worth. The design deliberately excludes backdated transactions and automatic bank/broker execution. [Architecture and examples](missions/D02A_MONEY_MOVEMENT_ARCHITECTURE.md).

### FIN03 — Explore my financial cushion (optional)

Enable Financial planning scenarios → Financial cushion and spending coverage in Settings first. Home → **Explore my financial cushion**, or My Money → Income & spending → Protection. This uses the household view (not an individual's allocation). Read the recorded cash/bank and other liquid-marked values and dates; copy eligible cash or type the amount you can really use after excluding restricted or earmarked money. Copy recorded essential expenses and planned loan payments if available, then check all commitments. No record is changed. Blank is unknown; zero is an explicit assumption.

Try ₹1,80,000 usable and ₹40,000 monthly spending: 4.5 months. Expand the stress assumptions, enter ₹10,000 remaining monthly income and ₹20,000 one-off expense, and test 6 months: 5.3 months of reserve coverage; ₹20,000 additional money needed. If the spending is covered by remaining income, no ongoing reserve draw is shown; any immediate expense shortfall is still visible. Clear scenario to start over; leaving the screen or reloading discards the unsaved inputs. Hide balances returns to masked Home. Existing policy register and life/health assumptions remain below the cushion. No returns, predictions or guaranteed access.

### SIM01 — Keep Swadhan simple

Home, My Money and More are available by default, including recorded assets and loans, investment records, monthly book, income/spending, policies, ownership and backup. To use optional calculators, choose More → Settings → **Show advanced financial tools**. Turn sections on/off and select individual tools underneath. For example switch off Real estate comparisons but keep Fixed deposits and income: the Explore deposit question remains, while the Real estate tab disappears. Switching off Financial planning scenarios hides tax, cushion and insurance estimates, not the protection policy register. Switching off the master hides all optional tools and remembers your choices; reload to verify. Preferences are browser-local and separate in the Playground, not part of your financial backup. Older guide sections about calculators assume the tool has been enabled.
