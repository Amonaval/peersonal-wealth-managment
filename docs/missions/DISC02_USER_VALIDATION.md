# DISC02 — Observe real needs

Status: **Discovery preparation complete; independent validation parked (n=0)** — December 22, 2026. [Roadmap](../ROADMAP.md) · [delivery gates](../harness/DELIVERY_HARNESS.md) · [ready-to-run study](../BETA_REVIEW.md#disc02--short-uncoached-study). No runtime implementation or participant validation is implied.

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


## December 22 strategic reconciliation — desk evidence, not user validation

Baseline: GitHub `Amonaval/peersonal-wealth-managment`, `swadhan-guided-journey`, `b20c095000568f4910d38485b73a17fd9f0ef2cd`. The owner cannot arrange independent participants now and explicitly requested completing preparation while leaving validation pending. The earlier founder-mediated property usability report is one indirect observation, not an independent timed participant session. Founder review of RE01/SJ09/SJ10 is acceptance evidence, not market fit. SJ08 is implemented (59/59 browser suite, final wording-only correction 4/4 targeted); owner acceptance remains pending. No fresh runtime or human study executed for this discovery.

**Observed in current source/records:** Home has recorded cash-and-bank spending coverage; Protection already has a reserve/coverage scenario; liquidity is liquid/semi-liquid/illiquid, not a day-level availability promise. The monthly book and guarded balance updates exist. CSV/XLSX investment event import and JSON/Excel/encrypted backups exist; a dedicated CAS adapter is not evidenced. Asset records do not have structured nominee or maturity fields; policy expiry exists but is not necessarily a premium due date. Reference-data governance says statutory seeds are unverified. Vercel config restricts script connections to same origin, not proof of zero requests or encryption of live browser storage. Prior full runs had timing/locator failures; SJ08's full run was green before its wording-only fix, not an independent release CI pass. Canonical source is GitHub; reconstructed scratch trees are not independent history.

**Strategic hypothesis:** private household financial organization and preparedness may be more compelling than a generic tracker. Test “Know what your family owns, owes and can access — privately” against the current positioning, not as a marketing claim. Keep Understand → Maintain → Decide, four navigation groups, optional learning and no forced engagement. No assertion of uniqueness, demand, retention or revenue. Test everyday value before showing concepts.

### Candidate map (conditional, not a sequence of approved work)

| Idea | Existing home / smallest useful experiment | Boundary |
| --- | --- | --- |
| Runway and time-to-cash; temporary financial access disruption | [FIN03](FIN03_RESILIENCE_AND_PROTECTION.md): reuse cash coverage and reserve planner; user-confirm accessible amounts, essential costs and income interruption; illustrative access restrictions on one institution/channel | No automatic seven/thirty-day buckets, guarantees, predictions of collapse, or ranking asset safety; distinguish inaccessible from lost assets, earmarks, unknown and zero |
| Money calendar / .ics | [ADV02](ADV02_RECOVERY_AND_CONTINUITY.md): privately preview confirmed maturity or policy dates and optional calendar export | Dates must be evidenced; expiry not premium due; statutory deadlines require sourced effective-date rules; calendar sync can disclose event contents, omit amounts/identifiers by default |
| Family continuity pack and nominee gaps | ADV02: inventory from existing institutions, owners, obligations and policy records; review missing contact/nominee/claim information later | No credentials/PIN/OTP/private keys, full identifiers, claims of legal succession, silent sharing or new fields before scoped approval; distinguish missing nominee from confirmed none |
| Verifiable privacy | ADV02 / existing backup and release checks: observable offline operation, no financial data sent in tested workflows, manual recovery and masked export | Network counter or CSP alone is not proof; no absolute privacy claim, no live storage encryption claim, no external telemetry |
| Personal assumptions and raise/savings insights | [FIN01](FIN01_EARNINGS_AND_CASH_FLOW.md), [FIN06](FIN06_RETIREMENT_ENTRY.md): offer comparable actual expenses as explicit retirement scenario inputs | Spending change is not personal inflation; avoid comparing partial periods or net vs gross, require evidence of raises; never overwrite forecasts |
| Local CAS import | [ADV01](ADV01_DATA_MOVEMENT_AND_IMPORTS.md): assess one CAMS/KFintech or depository statement family from 2–3 consented redacted fixtures; compare manual/Excel route | No statement/password collected in DISC02; parse locally, distinguish holdings from transaction history, validate date/identity/duplicates, no inferred acquisition cost or portfolio-wide completeness |
| Bring-your-own-storage | ADV02: first compare manual encrypted export/recover, later desktop directory-picker feasibility | Folder export isn't multi-device sync; review cross-browser support, conflicting backups, atomic replacement, permissions and keys; no cloud mutation |
| Financial-year close and CA pack | [TAX01](TAX01_REFERENCE_FOUNDATION.md), [TAX02](TAX02_SALARY_TAX.md): preview facts-only export and year-end task | No filing/compliance/tax-result claims until verified rules; no new personal data or automatic transmission to CA |
| Monthly wealth story | ADV01 / existing monthly book: show only directly evidenced contributions, balance changes and loan changes; unknown residual | No invented market-return decomposition; D02 remains frozen |
| Cost-to-hold | [FIN02](FIN02_RISK_DIVERSIFICATION.md), FIN03: review dated known interest, premiums and evidenced fund costs separately | A plan name is not evidence of expense ratio; distinguish protection costs, cash-flow totals and fees, no switching advice |
| Screenshot-to-balances | ADV01: optional later on-device, human-confirmed extraction study from synthetic images | No real screenshots collected, no server OCR, no guessed values, no duplicate asset creation or new dependencies without approval |
| Family-CFO / multiple workspaces | ADV02: separate relatives' households and recovery; test large-type accessible controls | No cross-household data leakage, profiles are ownership identities not access boundaries; selective reset remains separate design |
| Pre-commitment note | FIN02: user-authored, optional notes for a decision | No monitoring, trigger based on assumed market prices, automated nudges or investment rules imposed by app |
| Life timeline | [FIN04](FIN04_GOALS_AND_LIFE_EVENTS.md): compare one household's dated milestones to existing cash-flow/planning paths | No separate planning database or predicted future events; use confirmed assumptions |
| Local question routing | [GROW02A](GROW02A_QUESTION_LED_DECISIONS.md): test ordinary-language labels and deterministic links to existing tools | No chatbot, LLM, new formula or externally transmitted query; copy records into assumptions only by explicit review |

**Proposed priority, pending evidence:** FIN03 resilience first as a small concept test; ADV01 entry friction research in parallel only when sample statements are available; ADV02 continuity/calendar as separate hypotheses; then FIN02/TAX01 subject to user demand. Reliability and privacy are cross-cutting: record initial vs rerun results, prefer clean canonical-checkout reproducibility at a release boundary, do not relax tests to green. Tax reference work requires sourced, effective-dated facts. Do not load or implement deferred briefs now.

### Completion boundary

- Prepared: owner constraint, current baseline and observed source/record gaps, prioritized hypothesis map, [short study protocol, consent, concept comparisons and feedback sheet](../BETA_REVIEW.md#disc02--short-uncoached-study), decision rules and 30–45 day follow-up plan.
- Pending: 5–10 actual consented participants, observed results and denominators, ranked repeated barriers, single evidence-backed DISC03 problem and founder selection. Invitations, responses, attempts, completion, timings, comprehension, willingness to pay and follow-up are all unmeasured, not zero performance. No recruitment or follow-up scheduled automatically.
- When recruitment becomes possible, run the existing build privately with the prepared script; report anonymized observations, separate sample and personal activation, and select one candidate or do nothing. If the owner explicitly wants a design before users are available, require a separate named decision and label it a founder-informed hypothesis; do not close the independent validation gate. No runtime, dependency, architecture, migration, deployment, main merge or public beta authorized.
