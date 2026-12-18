# DISC02 — Observe real needs

Status: Discovery only. Read [roadmap](../ROADMAP.md) and
[delivery gates](../harness/DELIVERY_HARNESS.md) . This is a planning brief, not implementation
authorization.

## Outcome
Validate the initial audience and retention problem rather than ask users for a feature wishlist.
Recruit 5–10 consenting Indian working professionals/households with overlapping tax, wealth and
household concerns; include novices and one experienced user where practical. Use
[beta protocol](../BETA_REVIEW.md) , synthetic or private local data; no financial
amounts/screenshots/backups collected.
## Method
Ask what they use today, last real financial question, last update, time spent, what they dislike, and
what would make them switch. Observe three DISC01 tasks without coaching (record help separately). Ask
what result they understood and what would lead to a return. Test trust/recovery comprehension and
willingness to pay qualitatively; no payment or marketing commitments.
## Exit
Report actual sample/denominator, completion/time, abandonment, direct paraphrased confusion and 30–45
day voluntary return follow-up plan; no claim of retention until follow-up observed. If participants
unavailable, report that constraint and do not fabricate validation. Rank repeated barriers and select
ONE primary problem for DISC03.


## Founder input and desk ideation — December 18, 2026

**Evidence classification:** founder says current product is good, has no additional independent walkthrough findings, and asks the product team to generate ideas. Founder explicitly wants (1) real local records instead of example data when available, (2) a way back to the original welcome after selecting Explore or another entry, and (3) much more visible local/private positioning. This is product direction, not participant interviews, timings or a validated retention finding. Independent sample n=0; no participant tasks, completion, abandonment, willingness to pay or follow-up measured; no claim of G0 pass.

**Source check at 2cba7824:** PersonalWorkspace in App.tsx bypasses welcome for existing records; welcome dismissal persists when Explore or Skip is selected. Workspace Home remains available but the original welcome can only be reopened for an empty workspace (Quick setup); brand heading is not a navigation control. FirstValue displays the illustrative summary and small privacy line/footer. Existing persistence is IndexedDB-backed, not a new localStorage data store. These findings explain the founder concern; fresh runtime remains unexecuted.

### Candidate directions (not approved implementation)

| Idea | User benefit / minimal reuse | Guardrail and evidence needed |
| --- | --- | --- |
| **Primary candidate: reversible, trusted, state-aware front door** | Existing Welcome adapts for new versus existing workspace. New: illustrative answer, personal setup, question, restore. Existing: real recorded summary and date/coverage, Continue my workspace; logo and accessible More route open Welcome from any normal workspace, with explicit return to Home/Explore. Preserve direct startup for repeat users. Promote local/private trust with readable shield block and concise backup guidance. | No reset, duplicate quick setup, sample substitution for real data, or new financial store. Respect mask state, default hidden on welcome if uncertain; reveal on explicit action. Preserve dirty-sheet cancel guard. Keep sample separate. No claims that live storage is encrypted, permanent or accessible across devices; no login/cloud requirement. Test discoverability, trust teach-back and navigation before scope approval. |
| First answer by intent | Allow wealth snapshot, monthly surplus, or money question to be chosen without mandatory setup/quiz. Reuse FirstValue, Home and Explore. Restore existing backup for replacement device rather than re-entering everything. | No assumed persona, no extra mandatory step, no real write for example-only or standalone question. Distinguish no records from partial and explicit zero. |
| Continuity from monthly answer | Explicitly reuse confirmed take-home/combined spending in a planning draft; make the transition to the exact monthly budget view. | Do not turn combined spending incl EMI into separate living expense/debt/tax, or create actuals; ask only missing distinction. Separate candidate from front door. |
| Returning review | One meaningful next task based on current data: review known balances, confirm unchanged older balances, fill missing budget, or explore a relevant decision. Present last reviewed date, not a score. Reuse Home, QuickBalances and MonthlyBook. | No artificial reminders/streaks, no inferred changes, no duplicate data, no automatic revaluation. Compare existing sheet vs guided update on mobile before building another UI. |
| Ask questions in ordinary language | Surface existing FD, loan, property and retirement tools as user questions; link to their correct existing tab. Copy relevant recorded data only on request and label assumptions. | No chatbot, extra engine, new calculator or statutory promises. Tax estimator is illustrative, not an authoritative filing or regime comparison. Preserve detailed tools. |
| Learn while doing | Explain net worth vs available money, balance change vs return, compounding, tax assumptions, actual vs plan, and household scope at the relevant field/result. Reuse current contextual notes and Guide; only test tiny Learn entry if users cannot find concepts. | No compulsory lessons, quiz, course, CMS, new menu group, personalized financial advice or invented law. |
| Trust and recover | Show local-workspace status prominently on Welcome and plainly in workspace; explain browser data clearing, backup/restore and mask vs lock. Offer existing encrypted backup/restore where relevant. | No claim of encryption at rest for browser data, absolute security or remote sync; never expose amounts by default on public/welcome screen without appropriate mask choice. |
| Keep advanced access and simplify | Existing direct navigation for expert, ledger, scenarios and spreadsheet users; ordinary tasks ask only the question and few relevant inputs, details optional. | No redundant dashboard, new design system, persona engine, data store, or replacing advanced functionality. |

### Discovery disposition

Propose one coherent DISC03 comparison: existing entry vs reversible, trusted, state-aware entry (SJ01 candidate, with navigation and privacy as acceptance elements). This is the smallest bundle directly supported by current founder feedback; compare do-nothing, simple link/copy changes, and adaptive welcome before recommending any runtime contract. Monthly setup continuity (SJ04), direct task routing/Home (SJ03/SJ07), contextual help/questions (SJ06/GROW02A) stay separate candidates and should follow evidence rather than ID order.

No additional founder questionnaire is needed for desk ideation. To proceed to the design checkpoint without an independent cohort, explicitly label it founder-informed design hypothesis, keep DISC02 independent evidence open and obtain owner approval of the scoped contract before coding. Real-user testing remains a release/discovery obligation; no invented completion times or acceptance rates. No architecture, runtime, dependencies, migrations or deployment changes.
