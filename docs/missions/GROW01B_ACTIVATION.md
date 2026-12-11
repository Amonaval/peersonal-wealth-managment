# GROW01B — First useful result and sample activation

## Outcome
Reuse FirstValue, the existing preview and atomic save. One known amount
produces a personal result without a new screen. Keep the draft when
switching between welcome and setup in the same mount; no local draft storage.
Show known balance count, retained collapsed assets and exact records in the
existing confirmation step. Unknown amounts are omitted, explicit zero is
included; monthly inputs remain preview-only, with surplus/shortfall and
bank-only spending coverage when known. Cancel review to edit; no implicit save.

Welcome sample entry uses the same isolated Rao database and opens its
actual Home directly. The activity hub remains accessible through Playground
and the Guide. Reset and exit retain existing behavior. No new dependencies,
financial calculation engine, persistence contract, schema, or backend.

## Verification
Prior GROW01A full CI passed on 70bfd157 (48870817746). Added production
Playwright activation case: one balance, zero, collapsed gold, monthly
shortfall, bank-only cushion, Back retention, exact review, cancel,
invalid negative input, save/reload, no posted monthly records. Updated
Playground entry case: immediate sample Home, separate label, activity hub,
offline reload, exit to empty personal workspace. Existing tests retain
saved personal data and sample reset/backup isolation.

Candidate full Quality gates pending; no local execution in connector-only
environment. Real-device timings and uncoached comprehension remain unmeasured.
Targets: personal first result <60 seconds, sample <15 seconds.

Subsequent remote evidence: [Quality gates 48872043215](https://github.com/Amonaval/peersonal-wealth-managment/actions/runs/48872043215) passed on 9b657b9.

## Owner review
In a clean profile open personal setup; enter bank ₹50,000, FD ₹0, gold
₹10,000, monthly income ₹30,000 and spending ₹40,000. Expected net worth
₹60,000, shortfall ₹10,000, approximate bank runway 1.3 months. Back preserves
draft; review shows the three balances, not monthly inputs. Edit amounts
cancels review. Confirm, reload, check Home and absence of posted monthly
income/spending. In a separate clean profile try sample directly; fresh Rao
Home shows ₹1,21,07,131, activities remain available and exit is isolated.

[User guide](../USER_GUIDE.md).

## Next
WOW01 (High): personal clarity with canonical records; GROW02A (Medium):
decision discovery; BETA01 (Medium): observe early users. Continue on
swadhan-consumer in one atomic commit per mission. GROW01B effort: High.
