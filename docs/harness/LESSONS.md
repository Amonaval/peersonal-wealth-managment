# Failure patterns and prevention

A short learning log, not a blame catalogue. Founder feedback from earlier
projects and observed Swadhan friction are distinct from industry guidance.
Add only a material repeated failure or new evidence; record preventive change
once, link the owning rule, and retire duplicates.

| Failure pattern / evidence | Prevention and stop signal |
| --- | --- |
| Founder: requirements unclear; agent builds its own interpretation | G0–G2 in [delivery](DELIVERY_HARNESS.md); no material open question when coding starts |
| Founder: depth becomes scope creep, time and effort multiply | One outcome, alternatives and non-goals, no unapproved dependencies; split at a user-visible boundary |
| Founder: good work fragmented by parallel apps/new flows (EquitySaar history) | Keep one product entry and canonical source, select/reuse existing routes; test established flows |
| FIN03 founder rejection: generic manual runway maths added clutter without differentiated value | Simple record-management default; optional existing analytical tools via local Settings hierarchy. Stop adding calculators; prioritize entry friction, privacy, useful recurring work and observed outcomes. |
| Founder: technical sophistication obscures actual usefulness | [Product harness](PRODUCT_HARNESS.md): first answer, one task, explainable result; observe novices |
| Swadhan source review: monthly amounts entered in quick setup are preview-only | End-to-end continuity acceptance: explicit save/skip, direct next action, reload, no double count |
| Swadhan prior review: generic budget route, dense planner/long mobile Home | Task-first routing, minimal visible content, progressive depth; test independently before redesign |
| SJ06 founder observed Home budget showed records, but menu forced Actual and hid them; prior test encoded the discrepancy | A destination owns one view context. Test every normal entry (menu, Home, related tools), return, explicit selection and reload with saved records; do not treat a path-specific workaround as closure. |
| Swadhan WOW01: 44/45 browser cases, drawer timeout, later merged main CI green | Reproduce real interaction; preserve assertions and rerun, never hide failures. See [review](../reviews/CONSUMER_MILESTONE_REVIEW.md) |
| Founder: documentation repetitions obscure the latest decision | Single owner per fact, history labelled, active roadmap holds next action; don't add documents by default |
| Common delivery risk: green checks confused with product-market fit | Separate engineering evidence from unaided comprehension, usefulness and repeat use |
| Common financial-product risk: false precision, unsourced tax, lost local records | Unknown vs zero, provenance, valid backups, honest assumptions, scoped correctness before polish |
| Common retention risk: friction, forced account setup, feature overload, manipulative reminders | Immediate value, optional depth and no re-entry; observe return at a real financial need |

## Practical references (reviewed 2026-12-18)
- [GOV.UK Service Standard — understand users](https://www.gov.uk/service-manual/service-standard/point-1-understand-user-needs):
  test assumptions using user research and disposable prototypes.
- [GOV.UK — solve a whole problem](https://www.gov.uk/service-manual/service-standard/point-2-solve-a-whole-problem):
  connect small improvements into a useful journey; avoid building an unwieldy service.
- [DORA — working in small batches](https://dora.dev/capabilities/working-in-small-batches/):
  bounded changes support fast feedback and course correction, especially with AI.
- [Nielsen Norman Group — usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/):
  reduce memory burden, make actions discoverable and provide clear feedback.
These principles informed the gates; they do not establish Swadhan market fit or
prove the reasons for every earlier project outcome. The product evidence must
come from actual user observation.
