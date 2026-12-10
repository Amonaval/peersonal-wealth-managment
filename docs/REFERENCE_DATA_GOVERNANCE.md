# Reference Data Governance

## Principle
No statutory number lives in code. Tax slabs, capital-gains rates/thresholds, scheme rates and limits, classifications — all are **data** with provenance and effective dates, and calculations resolve them **as of the event date**.

## Rule record (`packages/reference-data/src/schema.ts`)
`ruleId` (stable) · `title` · `provenance` (official | licensed | user | estimate) · `status` (verified | unverified) · `sourceUrl` · `financialYear` · `effectiveFrom` · `effectiveUntil` (exclusive) · `lastVerified` · `schemaVersion` · `supersededBy` · `value` (family-specific schema) · `notes`.

## Behaviour (implemented + tested)
- `resolveRule(set, id, onDate, {today})` returns the rule whose period contains `onDate`; `effectiveUntil` is exclusive; no match → `no_rule | not_yet_effective | expired`.
- Warnings: `unverified`, `never_verified`, `stale` (verified but `lastVerified` older than 400 days by default). UI must show these next to any figure that depends on the rule.
- `validateDataset`: schema check; overlapping periods for a ruleId; `effectiveUntil ≤ effectiveFrom`; `verified` requires `sourceUrl` and `lastVerified`.
- `financialYearOf(date)` — Indian FY (Apr–Mar).
- Historical and current rules are never mixed: a 2023 sale resolves the rule in force in 2023.

## Current state (honest)
The M00 seed contains **only unverified placeholders with no values**. No official tax rate, limit or scheme rate has been populated. M04–M06 examples and M05 marginal bands are illustrative or user-authored and do not resolve from the reference-data store. Populating values is a separate sourced task.

## Verification workflow (to be followed per rule)
1. Identify the official source (Income Tax Dept, CBDT notifications / Finance Act text, Ministry of Finance / National Savings notifications, EPFO, PFRDA, SEBI/AMFI circulars).
2. Record `sourceUrl`, the notification/section reference, FY, effective dates.
3. A second person (or a second pass) re-reads the source against the entry; set `status=verified`, `lastVerified`.
4. Add golden tests that use the rule via the resolver for dates before and after each change.
5. Calendar reviews: after each Union Budget / notification, and at least annually for scheme rates (quarterly-reset rates need quarterly checks).
6. If the source cannot be accessed or is ambiguous → leave `unverified`; the UI discloses it.

## Data classes and licensing
| Class | Examples | Rule |
|---|---|---|
| Official public rules | tax law, scheme rates | Cite source; check reuse terms; keep our own structured copy |
| Licensed third-party | exchange prices, fundamentals, indices | **Do not integrate until licence/redistribution/commercial-use terms are reviewed.** Public availability ≠ permission |
| User-supplied | valuations, uploaded files | Stored locally; provenance `user` |
| Estimates | assumptions (returns, inflation) | Labelled `estimate`; editable; never shown as fact |

Market-data candidates (AMFI, exchanges and index providers) need a documented terms review before use. Current portfolio marks are manually recorded. Brokerage imports carry user-supplied trade history.

## Display rules
Every figure that depends on reference data shows: rule title, FY/effective date, source link, last verified, and any warning. Estimates are visually distinct from official data.
