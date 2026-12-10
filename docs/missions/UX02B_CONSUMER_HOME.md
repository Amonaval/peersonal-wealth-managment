# UX02B — Consumer home and navigation

## User outcome
After focused setup, see one complete recorded financial picture rather than
a menu of financial modules. Home shows net worth, owned/owed amounts, bank
cash, one contextual next action, allocation with expandable actual records,
recorded current-month flows when available (explicitly labelled monthly plan
fallback when actuals are absent) and genuine dated history. No
charts for absent data. Unknown is not zero; cash flow is not a return or
additional balance. Advanced liquidity/quality details are on demand.

## Navigation
Four primary destinations: Home, My Money (records and history), Explore
(existing scenario and portfolio tools), More (ownership, backup, settings
and guide). Responsive desktop sidebar and mobile bottom navigation. All
previous screens remain reachable; contextual routes and back buttons use
the same navigation state. Non-home screens lazy-load. No new schema or
dependency; retain PWA precaching and existing engines.

## Validation
UX02A baseline commit 6e0e1ab, CI 48652350417 passed. UX02B authored
regressions exercise first setup -> 1.5L assets minus 30k debt = 1.2L net,
50k bank balance, four destinations, class details, missing history, masking
empty home, negative net worth and explicit zero. Existing browser journeys now select actual hub paths.
CI screenshot artifact includes synthetic modest mobile Home and existing
populated desktop/mobile cases when executed. Runtime gates and screenshots pending; no measured startup or novice
completion claims. Review on mobile/desktop before merging.

## Deliberately deferred
Chart type switching, hierarchy drill-down and optional heatmaps belong to
UX02C; quick editing and import refinement to UX03. No new calculators.
Monthly onboarding preview remains unsaved. No invented asset growth.
