# Delivery harness — mandatory

## Execution mode and authority
Default to DISCOVERY unless the owner explicitly authorizes a named bounded
implementation mission. A roadmap, brainstorm, mockup, old handoff or green test
does not authorize coding. The active stage is in [ROADMAP](../ROADMAP.md).
Owner decides scope and release; product/UX, engineering and financial-risk reviews
are perspectives, not mandatory new agent roles or meetings.

## Gates (in order; fail closed)
| Gate | Evidence required to pass |
| --- | --- |
| G0 Discover | Real user job, current path/screens, observed failure or labelled hypothesis; north-star fit |
| G1 Design | Smallest end-to-end solution, alternatives including do nothing/reuse, mobile task flow with empty/error states; explicit owner approval |
| G2 Contract | User acceptance examples, exact scope/out-of-scope, reused components/engines, data/privacy effects, dependencies and rollback; no unresolved material ambiguity |
| G3 Implement | Only approved scope; one independently reviewable vertical slice; normal existing entry; preserve working capabilities |
| G4 Verify | User evidence and relevant normal-flow tests; financial/data integrity, regression, privacy/accessibility/offline and visual checks as applicable; disclose gaps |
| G5 Review | Compare result with G1/G2; owner reviews before next mission or merge/release; remove unnecessary additions; update learning if material |

During DISCOVERY only inspect, interview, brainstorm, draw/mock and write planning
docs. Do not add runtime code, migrations, dependencies, cloud changes, automation
or silently promote planned work to approved. Ask a focused question or propose
options when a material requirement is unclear; harmless assumptions are labelled.
If an implementation gate fails, stop expansion and fix the scoped issue or return
to the design gate. After two unsuccessful attempts at the same blocker, report
evidence/options to the owner rather than widening the change indefinitely.
No scheduled work, PR merge, deployment or infrastructure mutation by implication.

## One-page mission contract (replace, never duplicate)
Before a named implementation, obtain approval of a brief (target <= 40 lines):
- ID / phase / user / problem and evidence / north-star outcome.
- Current user steps and pain; smallest proposed happy path and direct entry.
- Scope (max 1 primary outcome), explicit non-goals; what is removed or simplified.
- Options: do nothing, reuse/simplify, new capability; why the chosen option wins.
- Mock/flow: mobile first; input, result, next action, cancel/error/unknown,
  privacy and returning state. User-language acceptance with synthetic example.
- Technical delta: existing owner/data authority, interfaces, affected files or
  boundaries, design-system reuse, risk, rollback; justification for new technology.
- Measures, test commands and stop condition; approval and unresolved questions.
A mission record is the contract plus completion evidence, not a second spec.

## Complexity budget / architecture review
- Preserve [architecture](../ARCHITECTURE.md): modular monolith/PWA, pure domain
  and engine, data owns persistence, IO owns transfers, web composes. No migration,
  library, new package, global state, backend, LLM, service or framework without
  a separately approved necessity and simpler-alternative comparison.
- One source of financial truth; no parallel formulas, duplicate databases, hidden
  sync, second dashboard/app or duplicated business rules. Dependencies flow
  inward, imports respect existing boundaries. Pure calculation functions accept
  typed inputs and return results; UI handles presentation; DB transactions stay
  in persistence workflows. Derive views rather than store redundant mutable data.
- Keep feature-specific logic local; share when reuse is demonstrated or an existing
  contract needs centralization. Prefer composition, explicit small interfaces and
  deletion over speculative abstraction, plugin frameworks and generic engines.
  Avoid new abstractions with only one consumer unless protecting a real boundary.
- Design for removal: new screen/feature has a known entry, local state/ownership,
  bounded dependencies, safe rollback and no unrelated feature edits.
  If it requires broad cross-module edits, stop and justify or slice differently.
- Reuse [design system](../codebase/08_UI_DESIGN_SYSTEM.md) (Mantine, tokens,
  Money, existing patterns, ECharts, Lucide). No bespoke control/duplicate style
  system when a shared pattern works. Extract a reusable design pattern when two
  real uses have matching semantics; keep financial logic out of UI primitives.
- Financial invariants: integer paise, dated provenance, distinct missing/zero,
  actual/plan, scenario/real, household/individual, avoid double counting.
  Atomic writes, optimistic versions, validated imports/restore and backups.
  Tax/rules sourced and effective-dated or explicitly hypothetical.
- No opportunistic refactor or unrelated modernization in feature work. If adding
  risk, data authority changes, financial semantics or a new dependency, escalate
  design review, include negative cases and rollback. Stop if scope no longer fits
  one coherent outcome. A smaller complete slice beats a larger unfinished one.

## Verification and completion
Use [AGENTS](../../AGENTS.md) checks; no dilution of financial/privacy/release
gates. Before work inspect HEAD and existing failures; do not fix unrelated
issues silently. For documentation-only work run docs:check; no full product CI
unless warranted. For runtime work, targeted feedback during edits and batched
full gates at defined boundaries. Do not invent passing results; do not weaken
tests to get green. Report baseline and post-change counts, visual evidence and
unexecuted checks. Keep full test suite and audit at release boundary.
No repeated speculative re-reviews; close once agreed acceptance passes or report
blockers, decisions and remaining evidence. New work requires fresh approval.

## Documentation and AI disciplines
Read AGENTS + active roadmap + product/delivery harness; then only the relevant
codebase/mission section. Don't ingest every historical document or reproduce
the same status. One owner per fact: product intent here/PRODUCT_HARNESS, scope
in roadmap/mission, current result in PROJECT_STATUS, interface facts in
CODEBASE/area guide, calculation semantics in catalogue, lessons in LESSONS.
Backlog is not instruction. Preserve historical evidence with date/status labels.
No new standalone doc for a small change unless it owns a distinct contract.
Reasoning: Medium routine bounded work; High design/financial-integrity/architecture
reviews where ambiguity or risk justifies it (owner decides). Higher reasoning
does not expand scope. Report choices, assumptions and gaps candidly.
