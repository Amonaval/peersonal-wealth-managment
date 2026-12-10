# Retirement and FIRE

[Planner and instruments screen](../../apps/web/src/screens/Retirement.tsx)
builds a RetirementInput and optionally copies selected recorded values.
Scenario JSON and in-memory drafts are independent of the Dexie schema.

[Retirement engine](../../packages/engine/src/retirement.ts) releases eligible
buckets, funds needs, assigns positive surplus to still-locked contributions,
then grows balances. The final age is exclusive. Historic shortfalls persist.
Reserves are checked before and after growth.

requiredAccessible inverts rounded annual growth and checks the candidate in
a forward projection. earliestFundedFinalStage scans all eligible ages.
sequenceStress moves the same shock to compare return ordering.
simulateRetirement uses seeded IID lognormal returns, deterministic locked
returns and inflation, and empirical percentiles. Frequencies depend on
user assumptions. Generic instrument estimates use year-end contributions.

[Retirement tests](../../packages/engine/src/retirement.test.ts) exercise 1,030
minimum-corpus boundaries. [QA02 tests](../../packages/engine/src/qa02-financial.test.ts)
compare an independent integer oracle across 512 cases. See [M06](../missions/M06_RETIREMENT.md)
and [calculations](../CALCULATION_CATALOGUE.md). Change forward/backward
timing consistently and test sufficiency, one-paise minimality and extreme
assumptions. Statutory benefits and real-world calibrated probability remain deferred.
