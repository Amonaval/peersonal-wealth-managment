# M05 — Financial planning + scenario UX
Status: source delivered, runtime verification pending. Single mission commit.

## Delivered
- Reusable Mantine ScenarioValue, exact numeric input and interactive slider, device preference in Settings and analytical screens, default Both. Practical ranges, keyboard controls, exact entry available outside the range. Applied to primary M04 and M05 scenario assumptions. Dense table inputs/record entry remain precise.
- Cash flow register: actual dated transactions and monthly recurring budget items with optional inclusive end month. Income, expense, tax, debt payment, investment, withdrawal and transfer; category, essential marker and source. Create/edit/archive/restore, search, selected month, budget-vs-actual, six-month trend, expense breakdown. No automatic transactions or change to asset/liability balances.
- User-authored ordinary-income marginal tax estimator, editable bands, deductions, surcharge, cess, prepaid tax and explicit year/source. Fictional defaults; not tax-law calculator.
- Protection policy register with cover, premium, insured person/family, validity and status. Separate life support, health and emergency reserve gap estimates; copy debt and planned essential outgo, no automatic summing of cover or earmarking.
- Additive Dexie v4 and v3 backup migration, validation, full JSON backup including tombstones. Existing Excel schema unchanged; new records not imported/exported through Excel.
- Engine cases, backup migration/round trip and Playwright preference/cash-flow regression authored.

## Synthetic verification
Income ₹1 lakh, expense ₹30k, tax ₹10k, EMI ₹15k, invest ₹20k, withdrawal ₹5k, internal transfer ₹10 lakh: operating surplus ₹45k, cash surplus ₹30k, essential outgo ₹45k if expense marked essential. Plan records never count in actual. Tax fictional bands 0% to ₹3L, 10% to ₹7L, 20% thereafter: income ₹15L less ₹1L deduction yields base tax ₹1.8L; hypothetical surcharge 10% and cess 4% yield total ₹2,05,920, balance ₹1,05,920 after ₹1L prepaid. Protection: ₹6L yearly support for 10 years + ₹10L debt + ₹5L goals − ₹15L assets = ₹60L target, gap ₹40L with ₹20L cover. ₹50k monthly essential outgo, 6-month reserve and ₹1L earmarked cash → ₹2L reserve gap.

## Validation
Main M04 workflow 48549712924 failed; prior lockfile issue remains. No new dependencies. Local install --no-frozen-lockfile, typecheck, lint, tests, build and E2E still required. Validate backup before/after upgrade, both input modes with reload, cash-flow persistence, actual/plan separation, no wealth mutation, tax labels and responsive charts. No screenshot or executed test claims.

## Deferred
Verified versioned Indian tax regimes and special gains, automated bank/ledger reconciliation, recurring posting, cash account balance reconciliation, financial-year reporting, tax return computation, protection policy clauses and overlap analysis, policy premium scheduling, persisted scenarios, Excel extension, full accessibility/independent financial audit. M06 uses explicit cash-flow assumptions, not inferred income from incomplete records.


## QA02 follow-up

QA02 ran the planning and schema-v4 tests and exercised the cash-flow screen and input modes in Chromium. Tax schedules remain user-authored. [Evidence](../audits/QA02_ENGINEERING_AUDIT.md).
