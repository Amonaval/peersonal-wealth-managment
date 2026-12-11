# D02A — Unified money movement architecture

Status: design proposal, no runtime, schema or backup migration. Review and
approve this contract before D02B. The product remains usable without a ledger.

## 1. Problem and product outcome
Record one movement between two tracked balances instead of editing both
manually; explain what happened without treating saving or investing as
consumption. The user enters source, destination, date and exact rupees,
reviews before/after, confirms once, and sees both values change or neither.
No bank or broker instruction is sent. Do not require a movement for every
monthly update. Target: one ordinary transfer in under 30 seconds after setup
(measure in beta, not an achieved result).

## 2. Existing authority audit
| Existing record | Authority | D02 treatment |
|---|---|---|
| Asset + Valuation | Latest eligible dated mark; not reconstructed from legacy transactions | Continue manual balance authority, append evidence on committed movement |
| Liability | Latest outstanding principal observation, not amortization or history replay | D02B excludes; D02C explicit principal/interest/charges |
| InvestmentEvent (v2) | Actual units, FIFO basis, event identity, external ID and void history | Keep one investment ledger; later orchestrate existing appendInvestmentEvents |
| PortfolioLink (v3) | Replaces one manual mark with a ledger position; unlinked holdings excluded | No manual movement into linked positions in D02B |
| CashFlowRecord (v4) | Actual/planned income, expenses, tax, investment, withdrawal, debt payment, transfer | Internal transfers must not add income or expenses; later explicit linked projections with no duplicate cash flow |
| Snapshot and MonthlyObservation (v5) | Frozen capture and user-reported historical correction | Do not mutate or replay past captures; not transaction opening balances |
| Legacy Transaction | Preserved historical table, not active investment authority | Do not repurpose or migrate as inferred movement |
| Ownership | Legal/economic/tax shares now; no dated complete ownership history | D02B restrict endpoints to same reviewed effective ownership; never infer personal share history |

Source code: [domain entities](../../packages/domain/src/entities.ts),
[investment types](../../packages/domain/src/investment.ts),
[existing ledger writer](../../packages/data/src/investment.ts),
[balance writer](../../apps/web/src/balanceUpdates.ts),
[database](../../packages/data/src/db.ts),
[backup validator](../../packages/io/src/backup.ts).

## 3. Decision: event orchestration with observed-balance authority
Do NOT introduce an independent shadow balance ledger or double-count its
postings as wealth. A committed movement records an immutable explanation and
references the two actual dated valuation records created in the same write
transaction. The existing canonical net worth still reads valuations and
portfolio links. Record provenance, prior marks, exact deltas and resulting
marks; the event is not added to the assets.

This is a deliberately bounded event-plus-observation approach, not a full
double-entry accounting system. D02B supports today's manually tracked,
known balances only. An observation made later supersedes a prior mark as
balance authority; it does not erase the movement. Do not silently replay
old events over newer manual observations. A subsequent discrepancy is a
reconciliation problem, not proof of gains or loss. D02C may extend event
kinds while retaining those boundaries.

Alternative rejected: migrate all users to transaction-derived balances.
Most users track periodic totals, opening histories are incomplete, and
forcing reconstruction would invent financial facts. Alternative rejected:
reuse CashFlowRecord for two transfer legs without an event ID, authority or
atomicity. Existing cash-flow reporting is not an account ledger.

## 4. Proposed D02B model (requires schema review)
A new append-only moneyMovements table (candidate schema v6, not implemented):
- RecordMeta; movement id, commandId (unique, generated once per review and
  retained across retry); kind = internal_transfer or reversal; effectiveDate,
  createdAt, sequence/tie-break (deterministic); source = user/manual.
- Two legs: source assetId and destination assetId, signed delta integer paise
  (-amount,+amount), previousValuationId, previousValue, resultingValuationId,
  resultingValue. No extra uncounted account entity for manual holdings.
- amount positive integer paise; currency INR; optional user note, optional
  reversesMovementId (unique among reversal records).
- Freeze ownership evidence as normalized sorted legal/economic/tax bps
  vectors or explicitly household-unassigned for both; do not fabricate shares.
- Store review fingerprint or explicit record snapshots as needed for durable
  audit, never a secret. Do not use timestamp as idempotency identity.
- Links from generated Valuation to movement via source provenance and the
  movement's explicit result IDs; avoid changing historic Valuation shape
  unnecessarily. Reuse Repo/newId and engine/IO validation architecture.

Schema candidate indexes: id, &commandId, effectiveDate, sourceAssetId,
destinationAssetId, &reversesMovementId (optional undefined), with unique
result-mark reference enforced in validator/transaction. Prefer explicit
leg shape over unrestricted posting arrays in B; generalize only when needed.
Tombstones prohibited for committed movement records. Historical evidence
must remain referentially valid even if endpoint assets are later archived.

## 5. Scope and preconditions for D02B
- Source: active eligible manual INR cash/bank asset. Destination: another
  eligible cash/bank or manual FD/PPF asset. Both counted once. No linked
  ledger positions, future-dated marks or excluded/archived classes; no
  same endpoint, no tagged aggregate overlap without resolution. Check
  root class ancestry and acquisition date. Verify eligible instrument
  class keys against actual defaults, not guessed display labels.
- Latest usable mark required on each endpoint; unknown cannot become zero.
  Explicit zero is valid for destination. Source balance >= amount.
- User verifies effective date is today and confirms current recorded
  balances are suitable for this movement. If stale, require explicit
  refreshed manual observation first, not automatic confirmation.
- Only same owner vectors (all roles) or both entirely unassigned within
  household for B. Reject mixed/mismatched ownership; no automatic gift,
  tax allocation or HUF assumptions. Profile view is derived, never authorization.
- No backdated, future, pending/clearing, foreign currency, fees, overdrafts,
  loan repayment, trade or market feed in B. No transfer of a linked asset.
  An untracked external endpoint needs C, not a fictitious account.
- After review, freeze endpoint records, selected marks, ownership, class
  ancestry, portfolio-link status and date. A full-workspace replacement
  generation/epoch must be resolved before relying on same-content review
  tokens; do not claim versions alone protect restored state.

## 6. Command transaction
1. Build pure preview with exact before/after, errors, ownership coverage and
   net-worth change = 0. Use safe integer paise and BigInt intermediate sums.
2. On confirm enter a single Dexie rw transaction covering all affected
   financial tables, marks, classes, ownership, links and moneyMovements.
3. Check commandId. Identical committed command returns original receipt
   without appending another mark; same id/different payload rejects.
4. Re-read and compare exact relevant review state; if changed reject and
   reopen. Recheck date, sufficient funds, eligibility and class/ownership.
5. Append two new marks dated today, with movement provenance; verify each
   is the effective latest mark under canonical tie-break. Append immutable
   movement linking both marks. Validate range and household wealth invariant
   using existing counted projection within the transaction.
6. Commit once, return receipt (event ID, both marks, result). If any leg,
   replay check or write fails, rollback all. Disable duplicate clicks,
   no network awaits inside Dexie transaction.
7. Snapshot/history unchanged unless user explicitly captures later. UI live
   queries refresh both endpoints; no balance adjustment on page refresh.

Reversal in B: create new linked compensating movement today, not delete.
Only permit when both endpoint current effective marks are the original
movement's results (or explicitly approved compatible state in a later
mission), no later correction/movement superseded either, reverse source
has enough money, and no existing reversal. Revalidate ownership, range,
date and link authority. If not eligible, direct user to manual reconciliation;
do not silently rewrite history. Reversals of reversals deferred.

## 7. Independently calculated examples
All rupees; initial amounts are actual reviewed observations, not inferred.
| Event | Before → after | Household delta | Cash-flow meaning |
|---|---|---:|---|
| Bank A → Bank B ₹25,000 | A ₹1,00,000→75,000; B ₹40,000→65,000 | 0 | Internal; neither income nor expense |
| Bank → PPF ₹50,000 | Bank ₹2,00,000→1,50,000; PPF ₹10,00,000→10,50,000 | 0 | Contribution allocation only |
| Reverse first transfer | A ₹75,000→1,00,000; B ₹65,000→40,000 | 0 | Compensating evidence |
| ₹1.01 from balance ₹1.00 | Reject | 0 | No partial marks/events |
| Salary ₹1,00,000 (C) | Bank +1,00,000 | +1,00,000 | External earned income |
| Groceries ₹10,000 (C) | Bank −10,000 | −10,000 | Consumption expense |
| Buy shares ₹50,000 + ₹100 fee (C) | Settlement cash −50,100; counted position +50,000 at same price | −100 | Internal investment allocation + fee, not consumption of ₹50,000 |
| EMI ₹30,000 (C) | Bank −30,000; principal outstanding −20,000 | −10,000 | Interest expense ₹10,000; principal not extra wealth gain |
| Dividend ₹2,000 (C) | Bank +2,000, security mark unchanged in this example | +2,000 | Investment income; avoid duplicate dividend ledger/cashflow |
| Manual PPF balance ₹10,50,000→10,55,000 | No movement evidence | +5,000 observed | Unexplained change until classified; not assumed interest |

Same-ownership profile example: both endpoints 60/40; ₹25,000 transfer
corresponds to ₹15,000 and ₹10,000 economic shares. Individual displayed
totals may differ by a paise because per-item rounding is existing policy;
test and explain that residual, never alter household conservation.

## 8. D02C integration contract (design, not approval to implement all)
- External income/spending: one canonical movement links existing actual
  CashFlowRecord and one manual balance mark. No parallel duplicate cash
  flow if a matching detailed row exists. Monthly aggregate and detailed
  records are alternative representations: require explicit reconciliation
  or reject. Preserve existing aggregate until an atomic replacement is
  approved. A manually recorded expense alone never adjusts a bank balance.
- Buy/sell: use existing InvestmentEvent, explicit account/instrument/units,
  gross/fees and actual settlement-cash asset; append and replay with existing
  validator in same transaction as cash mark/event link. Do not invent
  trade quantities from amount; enforce one valuation link if counted.
  Opening events/imported history do not synthesize cash movements.
- Dividends/fees: existing investment event remains investment authority;
  optional cash-flow projection is linked by canonical ID, counted once.
- EMI: explicit split of principal, interest, fees equals payment; reduce
  cash and outstanding principal atomically; no negative principal. Debt
  principal is a balance change; interest/fees are costs.
- Settlement timing, transfers across ownership, gifts, external/untracked
  endpoints, backdating and reconciliation of already recorded statements
  each need independent designs and test evidence before enabled.

## 9. D03 attribution bridge
For comparable observed household periods, deltaNW = external net
contributions + earned net savings + investment income + valuation effects
+ other classified changes + unexplained residual, with mutually exclusive
definitions. Internal transfers net to zero; debt principal paid from
tracked cash nets to zero; interest/fees reduce wealth once. Treat existing
cash-flow totals as descriptive until reconciled to actual movement scope
and date. Do not infer return from a difference between marks. Residual is
explicit, not forced to zero. No personalized recommendations. Distinguish
recorded cash movement from market performance, and show coverage.

## 10. Migration, backup and privacy gate
D02B requires explicit additive Dexie v6 and complete backup v6 change:
new table included in BACKUP_TABLES/TableRecordMap, JSON shape/validator,
checksums, Excel v2 embedded complete workspace and report tab decisions,
restore baseline, family fixtures and clean-browser round trip. Preserve
v1–v5 import support; migrate with empty movement table, no inferred events.
Encrypted container v1 wraps complete backup JSON and need not change merely
because the inner schema advances; verify v6 encrypted round trip. Check
all result-mark references, unique IDs, exact legs and reversal graph before
restore. Never allow registry spreadsheet edits to orphan generated marks
or movement references; archive semantics and workspace replacement must
be reviewed. Older app rollback cannot read v6 safely; test backup recovery
before rollout. No migration implemented here.

## 11. Required verification matrix for D02B
- Pure preview: exact paise boundaries, distinct endpoints, known zero,
  insufficient funds, unknown/linked/future/archived/excluded/overlap,
  stale marks, mismatched ownership and safe-range rejection.
- Property: sum of two leg deltas zero; post wealth equals prior wealth;
  nonnegative balances; rejected event leaves byte-equivalent prior state.
- DB: append all-or-none, concurrent tabs, stale mark/class/ownership/link
  review, same command repeat, conflicting command reuse, injected failure
  after first leg, date rollover, same-day tie-break, backup restore during
  review, no duplicate reversal, no mutation of historical snapshots.
- Browser: normal source/destination select, preview and cancel, save and
  reload, rejected insufficient balance, repeated click/retry, both results
  and receipt, reverse if eligible, reject stale/repeated reversal.
- Migration/IO: v5→v6, v1–v5 restore, full all-table JSON/Excel/encrypted
  clean-browser round trip, malicious inconsistent leg/mark and duplicate
  command rejection, offline and mobile. Preserve existing family suite.
- Independent review by Codex high and user synthetic review; green full CI.

## 12. Delivery sequence and open decisions
1. D02B1 high: approved pure contract, v6 migration/validator, existing
   balance authority, atomic transfers and unit tests. Do not expose partial
   user flow as delivered.
2. D02B2 high: transfer UI/receipt/reversal, full IO and family tests; may
   batch B1/B2 only if independently verified and no schema-only release.
3. D02C1 high: income/spending and cash-flow reconciliation contract.
4. D02C2 high: investment settlement and dividends/fees.
5. D02C3 high: loan principal/interest allocation and correction.
6. D03A/B/C high after reliable coverage; no causal attribution earlier.

Before B1 decide the exact v6 representation, workspace epoch strategy,
eligible class keys and stale-confirmation policy. Product approval is
required for cross-owner, backdated or detailed-ledger extensions. BETA01
usability and release gates remain outstanding. No runtime work in D02A.
