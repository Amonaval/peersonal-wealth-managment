# DISC03 — Compare current and minimal improved journeys

Status: Discovery only. Read [roadmap](../ROADMAP.md) and
[delivery gates](../harness/DELIVERY_HARNESS.md) . This is a planning brief, not implementation
authorization.

## Outcome
One evidence-led mobile-first alternative to the current experience, not a redesign of the product.
Compare existing path and one disposable sketch/prototype covering the selected bottleneck: first
impression/intent → first useful answer → confirmed record → direct next task; returning review or
decision if that is the observed failure. Reuse existing welcome, FirstValue, Overview, monthly sheet,
Explore, Mantine patterns.
## Design constraints
Professional startup identity; test copy “Understand your money. Plan your future.” No fake testimonials
or promises. At most 1–2 relevant questions before first value; allow sample, skip and independent
navigation. Show real/illustrative, unknown/zero, empty/error/cancel/masked and returning states.
Optional depth, no global beginner/expert app, journey engine, new navigation or mandatory course.
Lightweight Learn concept only if relevant.
## Exit
Compare time to useful answer, comprehension, task completion, taps and user preference; note actual
observed vs proposed. Explain what can be removed. Choose current experience unchanged or proposed
smallest improvement, not a new backlog. No runtime implementation.

## Founder-informed design comparison — December 18, 2026

Owner directed proceeding with desk design after [DISC02 founder feedback](DISC02_USER_VALIDATION.md); independent participant n=0. Source/CI/visual baseline in [DISC01](DISC01_CURRENT_JOURNEYS.md). No usability improvement is measured. Primary job: confidently enter or revisit Swadhan, understand whether the displayed picture is illustrative or personal, and return to the intended workspace without losing data.

| Option | Value | Cost / risk | Recommendation |
| --- | --- | --- | --- |
| A — leave current experience | Existing professional welcome, strong sample and quick setup; direct repeat startup | No work, but existing users cannot revisit welcome and privacy is inconspicuous | Retain as baseline |
| B — change copy and add backlink only | More visible trust, reversible navigation for new users | Small but still shows fictional balances for existing records; can accidentally reopen setup | Insufficient for explicit founder requirement |
| C — state-aware reversible Welcome using current components | Real recorded summary when present, clear local trust, reusable entry, direct workspace startup | Small UI/navigation slice; requires mask, missing/zero and draft guard checks | Recommended |
| D — build separate public site/app or journey engine | Hypothetical richer marketing | Duplicate routing, data boundary and maintenance; unnecessary | Reject |

### Disposable mobile-first sketch (not implemented)

| First-time visitor (no personal records) | Returning visitor who deliberately opens Welcome |
| --- | --- |
| Swadhan · Private & local | Swadhan · Private & local |
| Understand your money. Plan your future. | Welcome back. Understand your money. |
| **Your money. Your data. Your control.** No sign-up. Records remain in this browser. | **Your money. Your data. Your control.** Your local workspace is available. |
| Understand my money (primary) | Continue my workspace (primary, opens existing Home) |
| Try a sample household · Explore a money question · Skip to workspace | Explore a money question · optional isolated sample (secondary) |
| Example only: ₹1.5L owned − ₹30k owed = ₹1.2L recorded wealth | Your recorded picture: same eligible household totals as Home, date and incomplete/estimated caveat; mask respected or explicitly reveal |
| Keep a backup before clearing browser data; encrypted export available | Backup guidance; local records cannot be recovered from a Swadhan server |

At 360–390px, show headline, readable privacy statement and primary action in the initial viewport; no mandatory tour. Preserve the direct illustrated first answer with no inputs. Example/real labels must stay adjacent to their own values. If personal records exist but no eligible balances, show Not recorded, never a sample in their place. Loading/error is neutral; allow Home/Explore without pretending the record is empty. Explicit known zero and negative values remain valid. Avoid redundant header/footer copy and extra cards; detailed privacy/recovery remains in Guide or Backup.

### Navigation and safety

- New browser → Welcome → existing Quick setup / isolated sample / Explore / skip. Back within quick setup keeps the in-session draft. Existing confirmation/atomic save unchanged; monthly preview still read-only.
- Normal returning launch → Home directly (no forced welcome, no new setup); logo and explicit More → Welcome access from the personal workspace, including Explore. Welcome → Continue my workspace → Home. No fifth primary navigation group. Logo is a keyboard-accessible control; menu gives discoverable text alternative.
- Explicit sample-to-Welcome exit returns to personal context, never reads or writes the playground as personal. Keep normal Exit playground behavior, use minimal existing query mechanism only if needed for explicit return; no router dependency.
- Personal welcome inside existing workspace shell should reuse welcome content (avoid double header) and go() guard for dirty monthly book. Cancel navigation preserves draft, page and mask; proceeding follows the existing discard rule. Existing scenario exit behavior remains; no promise to preserve unsaved scenario drafts.
- The visible real summary uses the same canonical household projection and unknown/zero semantics as Home, not another financial formula. Inherit mask from workspace; if arriving from sample/direct welcome with no explicit visibility choice, default to masked for personal balances. Masked financial content must not be rendered in DOM/accessibility labels; no persisted financial copy or network request. Use one explicit reveal/hide action.
- Privacy promise: readable above main action, plain local-browser language, no sign-up or bank connection required, no upload of financial records; browser clearing/device change can lose records. Encrypted backup is optional, not evidence that live browser storage is encrypted. No absolute security guarantees.

### Proposed comparison and stop condition

Compare existing screenshot and sketch for purpose/trust teach-back, first visible action, one-click logo/access to Welcome, return Home, real-vs-example and privacy comprehension; test sample within 15s, first useful answer within 60s, no extra mandatory clicks, 360/390 and desktop. These are targets, not measured results. A participant should know what happens to records on clearing the browser. Keep independent validation open; no claim of better conversion or return rate. Recommend C for bounded owner decision; no code or approval in DISC03.
