# SJ06 — Explain and maintain monthly money at point of need

Status: **DISCOVERY — proposed G0–G2, awaiting explicit owner approval** (2026-12-19). [Roadmap](../ROADMAP.md) · [delivery gates](../harness/DELIVERY_HARNESS.md).

- G0: Owner could not find a planned loan repayment prompt on returning Home and asked how to remove an expense, requesting edit/removal for all added records. Source at 0877ae5 confirms Income & spending has Edit/Archive/Restore in the last column of a 680px minimum-width table, after summary and charts. This is a concrete discoverability risk, not independent mobile observation. Home only requests missing loan payment when cash, completeness, age and plan gates permit and positive debt plus expenses/no debt payment are recorded; owner data/view not inspected. Prior synthetic browser test passed; reported discrepancy unresolved. Independent participants n=0.
- G1: One task, understand and maintain monthly cash flow. Reuse current Income & spending and actual/plan views. Put the register closer to the add/summary controls, make record name, amount and Edit/Archive (plain-language removal) / Restore visible without horizontal scrolling at 360/390px. Retain date, category, type and reporting filter. Explain Archive removes from active calculations but can be restored; edit end date to stop future budget periods while retaining earlier ones. No new record-management screen. Clarify the conditional Home budget guidance with the exact Debt payment entry kind; do not assert every loan has an EMI or override other coverage safeguards.
- Alternatives: leave as-is (failed owner discoverability), reuse existing controls (recommended), or build a generic CRUD system (unjustified). No separate Learn page, courses, financial rules, AI, or cross-module CRUD refactor.
- G2: bank ₹3L, FD ₹5L, loan ₹1L; add ₹40k planned expense, edit to ₹35k, reload, archive/cancel/restore via existing record and confirm totals. Add ₹10k debt payment through current budget; with ₹40k expense effective this month, Home coverage 6.0 months. Archive payment, prompt returns if other gates pass. Actual/plan distinction, explicit zero, missing data, masking, archived filters, end dates, overlapping aggregate guard, existing snapshots, offline and stale concurrent record protections retained; no new financial calculations, data store, dependency or migration. Use Mantine and existing repo methods; rollback one commit.
- User review: test 360/390/1440 with actual rendered records; keyboard/touch, reload, cancel, archive/restore, reject stale or overlap and historical end-date behavior. Run typecheck, lint, docs check, unit and full production Playwright. Do not claim improved novice comprehension without real-user evidence. Stop at owner review.

## Record management audit — source observations, not a blanket implementation mandate

| Area | Observed path/control or gap |
| --- | --- |
| Cash flow / protection | Edit / Archive / Restore exist at end of wide tables; cash flow recurring end date exists. First slice cash flow only. |
| Assets / liabilities | Edit, archive/restore, dated valuations and reviewed balance updates exist; assess narrow viewport separately. |
| Ownership profiles | List plus Add profile, no profile edit/remove actions in screen; ownership assignments editable. Profile references must be guarded; no silent redistribution or default profile deletion. |
| Investment accounts / instruments | Lists plus add forms, no equivalent edit/remove controls in current investment screen; event void/correction exists, dependency replay must remain valid. |
| Monthly wealth book | Reviewed edits and historical corrections exist; detailed transaction management belongs in Income & spending, not duplicate editing. |
| Scenarios / workspace | Scenario assumptions are not financial records; inspect save/export lifecycle only when selected. Full reset exists; selective reset/multiple workspaces deferred. |

Universal user outcome: any user-created record is discoverable for correction or safe removal, with understandable restrictions where financial provenance/dependencies prevent destructive changes. Do not force physical deletion of history or orphan referenced records. Track dependency-safe profile and investment lifecycle as separate discovery slices before approval; no speculative shared framework.
