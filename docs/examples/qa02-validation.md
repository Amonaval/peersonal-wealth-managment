# QA02 synthetic validation examples

## FIRE corpus

A three-year path starts at age 40 and ends before 43. Accessible cash starts at
₹300, each year's expense is ₹100, and all returns and inflation are zero.
The year ends at ₹200, ₹100 and ₹0. ₹299.99 leaves an unmet paise. A ₹20 reserve
raises the minimum to ₹320.

A locked ₹300 bucket releases at age 41 with the same outgo. At zero accessible
capital the first year is unfunded even if the rest of the plan recovers.
₹100 of accessible starting cash covers that bridge year.

The [independent oracle](../../packages/engine/src/qa02-financial.test.ts) uses
integer exhaustive search across 512 phased combinations. The
[repository boundary checks](../../packages/engine/src/retirement.test.ts)
verify the reported corpus and one paise less whenever the requirement is positive.

## Workbook and JSON

OpenPyXL can create a valid registry workbook with two sheets named Assets and
Valuations plus README with templateVersion 1. Use explicit synthetic IDs in
Assets and the matching assetId in Valuations. Three entries valued at ₹5,00,000,
₹3,00,000 and ₹25,00,000 produce ₹33,00,000 total before debt.

A checksummed backup containing an invalid date, negative valuation, orphan
reference or inconsistent snapshot fails pre-restore validation. Use a second
synthetic browser profile to verify preserved records. The automated
[IO cases](../../packages/io/src/qa02-integrity.test.ts) check integrity,
atomicity and same-version changes across restore.
