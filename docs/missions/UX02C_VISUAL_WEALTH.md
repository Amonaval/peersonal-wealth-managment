# UX02C — Visual wealth and direct navigation

## Outcome
A user can go directly to assets, income, retirement or any other existing
destination from grouped navigation. Desktop exposes subordinate links in
the sidebar; mobile has a single All pages drawer in addition to four bottom
destinations. Hubs are optional, not required. Same permission/masking rules.

Home has one interactive allocation panel with donut, horizontal bars and
treemap. Category clicks in chart or accessible list drill into actual
registry ancestry; breadcrumbs/back restore parent context. Display subtotal
and percentages for the current level. Leaf rows show actual counted amount,
date and source. No invented subholdings. Zero-only data shows records without
a chart; negative contributions force signed bars and suppress percentages.
Treemap area represents balance, not return. Existing real history and monthly
summary remain. Heatmap deferred pending suitable comparable data.

## Integrity and acceptance
Use counted engine lines, including effective linked valuations and ownership
shares. Direct parent records and nested classes reconcile to exact paise.
No new financial model or dependencies. Test synthetic 4,21,200 total from
70k + 3L + 50k + 1,200 linked equity, unlinked 3k excluded, zero, future,
archived, unknown, missing mark, profile share, negative contributions.
Browser tests exercise direct sidebar, mobile drawer, canvas click, keyboard
list drill, switch views, back, privacy, narrow width and screenshots.
Prior UX02B CI passed run 48654260075. New checks and actual screenshot
inspection pending; no claim of measured startup performance or novice testing.

Initial CI 48656315195 passed install and typecheck, then lint caught the
missing TreemapChart registration. Registered it and adjusted canvas test
coordinates away from the slice boundary. Remaining gates require rerun.
