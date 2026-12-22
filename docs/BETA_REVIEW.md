# Consumer beta — review protocol (not executed)

## Goal
Validate the whole experience rather than counting features. Recruit 5–10
consenting Indian working professionals/households with varying familiarity and
tax/wealth/household intentions, including novices and experienced users where
practical. [DISC02](missions/DISC02_USER_VALIDATION.md) owns the immediate discovery
round; [BETA01](missions/BETA01_EARLY_FEEDBACK_AND_RELEASE.md) covers follow-up and release. Use separate browser profiles,
synthetic amounts or their private local records; never collect balances,
names, screenshots of real financial data or backups.

## Uncoached tasks
1. Start from a clean profile; explain what the app is for, try the example
   or enter approximate bank/FD/loan balances. Confirm saved values.
2. Understand recorded net worth and whether a missing balance is zero.
3. Find income/expenses, investments and retirement using the menu.
4. Change chart type and drill into a class; return to the original total.
5. Update two balances, review changes, cancel once, then explicitly save.
6. Explore a fixed deposit and loan prepayment question, adjust an assumption,
   explain the result and return without modifying recorded wealth.
7. Find backup/export and privacy masking. Do not ask users to share backups.

## Record only non-financial observations
Participant alias; device/browser; task; completed unaided/with help/not
completed; elapsed seconds; number of taps; confusion in their words (redact
personal info); severity; proposed smallest remedy. Record cold-start timing
on representative mobile and offline launch separately. No remote telemetry.

## Decision gates
Directional targets: purpose understood within 10s, example within 15s,
first value within 60s, 80% setup completion and 90% basic task completion.
Small samples are diagnostic, not statistically representative.
Prioritize financial correctness, data loss, privacy and blocking usability
issues before polish. Consolidate findings, then batch technical verification
and independent Codex review. No public launch until privacy/security,
backup recovery and deployment review. No claim these activities occurred
until actual evidence is recorded.

## Depth and repeat value — qualitative follow-up
After tasks, ask without prompting: What was actually useful? What did you
understand that you did not before? What would make you return, and when?
Which step was tedious or unclear? What would you remove? Would this replace
an existing spreadsheet or habit, and why or why not? Ask for one real
unmet need rather than a feature wishlist. Separate observed failures from
suggestions. Track personal vs sample activation separately. Ask qualitative
willingness to pay without collecting financial records. Follow up at the next
relevant occasion (initially 30–45 days), report actual denominator, nonresponse
and repeat task; do not claim retention before observation. Do not collect financial amounts, instrument names or personal
records. Prioritize recurring painful tasks and evidence of value over votes
for new modules; repeat use is voluntary, not a daily engagement target.


## DISC02 — Short uncoached study

Prepared December 22, 2026 for branch baseline `b20c095`. This is a facilitator script, not a completed study. Owner cannot recruit now. Use the existing locally running application, synthetic example or participant's private local workspace; do not deploy or send files. Full beta tasks above are later coverage; this focused first round aims for 15–20 minutes per person.

### Recruit and consent

Target five consenting adults (expand to ten if findings differ): a financial beginner, tax-conscious salaried professional, wealth-conscious investor, household manager and near-retirement/irregular-income user; these are overlapping intents, not exclusion criteria. Aim for a mobile and desktop mix. Do not recruit only product builders or people coached by the founder. Invite with neutral wording:

> Could you try a private personal-finance application for 15–20 minutes? We're testing whether the experience is understandable and useful, not your financial knowledge. Use the sample data or your own private local browser if you prefer. You can stop or skip any question. We will record only anonymous usability observations, not your financial details. An optional follow-up in about a month would help us learn whether you actually found a reason to use it again.

Confirm consent to notes separately from optional follow-up; no recording, names, contact details, financial amounts, provider/account identifiers, screenshots or backup files in the study log. Facilitator keeps any recruitment contact separately with consent, never in the repo. Use a disposable browser profile for synthetic testing; don't reset or inspect participants' private data. Declining real data, tasks or follow-up is not a failure; record the reason only if volunteered and non-identifying.

### Facilitation

Before opening (2 min): what do you use to manage money today? Describe your last real money question/update, frequency, effort and one frustration without figures. What would make you change your current method? Do not introduce the proposed differentiators yet.

| Task (uncoached, use participant's own wording if possible) | Success observation (facilitator only) |
| --- | --- |
| 1. “Find out what this app does and get an answer that matters to you. Use the sample or known starting amounts; skip anything you don't know.” | Purpose in their own words; time to first meaningful result; sample vs personal activation; confirmed save when personal; can tell unknown from zero and net worth from accessible money. No suggested menu labels. |
| 2. “It is your next monthly review. Two recorded balances changed. Update the records, check your changes, cancel once, then save when satisfied.” | Find existing review path independently (Home or monthly book), change only intended balances, cancel without save, explicitly save, reload and explain recorded change vs return; time/taps/help. Use sample edits or synthetic scratch; no private amounts observed. |
| 3. “Find an answer to one real money decision or concern, then show how you would keep your records safe.” | Participant chooses e.g. income interruption/cash coverage, deposit, loan or property decision; find relevant existing answer, distinguish assumptions/unknowns from advice, locate backup and explain what happens if browser data is cleared. No request to send, reveal or actually export personal records. |

Stop a task after roughly three minutes if stuck, or earlier on privacy/data-loss concern. Record the exact blocker and help separately; do not count helped completion as unaided. For mobile, record viewport/device category and optional cold-start or offline observation separately, not as human financial results. Reopen/reload is a simulation of the return task, not proof of voluntary return.

After existing tasks (3–5 min), ask: What was genuinely useful? What did you expect but not find? What would make you return, when and instead of what? What would you remove? Why would you or would you not pay for it? Record qualitative answers, no payment commitments. Ask privacy teach-back: where is data stored, does masking lock it, what does an encrypted backup protect, how would you recover if the browser were cleared? Avoid coaching until after recording.

### Concept cards — hypothetical only, shown after tasks

Read the same neutral text, not a sales pitch or built functionality. Rotate order by participant (P01 A/B/C/D; P02 B/C/D/A; P03 C/D/A/B; P04 D/A/B/C; P05 A/C/B/D). Show only relevant examples; record which were shown. Ask which ONE solves a recent real problem, if any; why, last time it occurred, existing workaround, necessary inputs they would provide and risks/concerns. “None” is valid.

| Card | Neutral concept, not current feature |
| --- | --- |
| A — accessible money | Illustrative: ₹18 L confirmed accessible and ₹1.5 L assumed monthly essential outgo means 12 months at those assumptions. What if a portion were temporarily unavailable? No forecast or guarantee; user confirms access and commitments. |
| B — money dates | A list of dates the household confirms, such as an FD maturity or policy expiry, with optional privacy-friendly calendar export. No server or automatic recurring prompts. |
| C — continuity | An optional private inventory of what exists, who owns it and information missing for a family handover; a recovery/backup checklist, no credentials or legal succession claim. |
| D — easier entry | Choose one statement locally, review detected holding names, quantities and date, then explicitly decide what to add; unknown cost stays unknown. This is not implemented CAS/OCR. |

Positioning comparison (separate from concept voting): show current “Understand your money. Plan your future.” and candidate “Know what your family owns, owes and can access — privately.” Alternate which comes first. Ask what each means, who it is for, whether either would earn trust and what proof is needed. Do not suggest that privacy alone guarantees safety. Record verbatim only if it contains no identifying data.

### Copyable feedback record (one per participant)

```text
Alias P__ | date (YYYY-MM-DD) | device/browser category | experience/intent
Consent to anonymous notes: yes/no | follow-up consent: yes/no/not asked
Existing method + last real task (no personal data):
Purpose understood? yes/no/unclear | time (seconds or not observed):
Activation: sample/personal/neither | first meaningful answer/time:
Task 1: unaided/helped/not completed/skipped | seconds/taps or not observed | blocker:
Task 2: unaided/helped/not completed/skipped | seconds/taps or not observed | blocker:
  cancel/confirm/reload verified? yes/no/not observed (synthetic data only):
Task 3: unaided/helped/not completed/skipped | seconds/taps or not observed | blocker:
  trust/recovery teach-back: correct/partial/incorrect/not observed:
Actual observed failure vs participant suggestion (separate):
Concepts shown/order | one preferred (or none) | last real use case/workaround:
Positioning order | understood in own words | trust concern:
Voluntary return reason/time | qualitative willingness to pay | what to remove:
Severity: safety/blocking/major friction/minor/suggestion | smallest remedy:
Follow-up due window (30–45d after personal/sample activation, if consented):
Follow-up outcome: returned voluntarily + task / did not return / nonresponse / not due;
  personal/sample activation group; reason if volunteered:
```

### Synthesis and decision

Report invited, consented, attempted and completed counts (including declines and skipped tasks), separated by personal/sample activation. Per task report unaided/helped/not completed/skipped, observed times with denominators, help and confusion; compare directional 10s/15s/60s/3min and 80%/90% harness targets without rounding a five-person study into broad percentages or inventing timings. Report repeated themes and negative cases. Financial correctness, privacy or data-loss blockers take precedence even once; ordinary problems should be repeated or directly supported by a real recent task, not feature votes. Pick one primary problem for DISC03 (or intentionally do nothing); compare reuse, removal and new capability only after evidence. Founder owns the decision and G1–G2 approval.

Schedule no app reminders. If participants opt in, a facilitator can check in after 30–45 days to ask whether they returned on their own before contact, what task they completed, or why not. Report due and responding cohorts, nonresponse and numerator/denominator separately for personal and sample activation; follow-up not yet due is not non-return. No retention claim until actual follow-up evidence; no external telemetry.

**Current result:** independent n=0; no recruitment or consent completed, task metrics not measured, follow-up not due. All templates and hypotheses ready. Resume when owner can arrange participants.
