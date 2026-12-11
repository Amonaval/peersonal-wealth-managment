# D01D — Monthly Wealth Book convenience

## Changes
- Device-local, workspace-separated sheet detail, orientation, per-detail household columns and extra cash-flow preferences; validated defaults and explicit reset. No financial values or drafts persisted by preferences.
- Full selective copy preview with before/after values, select/deselect all, per-record selection and cancellation. Missing-only default and existing draft, read-only and cash-flow protections retained.
- One-step undo of staged edit/paste/copy via a pure draft state helper. Save remains explicit and atomic; no reversal of committed records.
- Fix SEC01B2 type narrowing in Portfolio link handler without weakening the reviewed state check.

## Verification
[Prior CI](https://github.com/Amonaval/peersonal-wealth-managment/actions/runs/48810966776) stopped at Portfolio TS18048; all later checks skipped. Fix authored. New unit cases for layout parsing and draft operations; browser case for selective copy, undo, cancellation, save/reload and preferences/reset; existing full browser suite retained. New CI required; no local execution.

## User guide
[Exact steps](../USER_GUIDE.md#d01d--remember-your-sheet-copy-selected-balances-and-undo).

## Limits
Preferences are browser-local, not in financial backups; per-profile column selection remains session-only. Copy is limited to visible eligible changed balances, not confirmation of unchanged observations. Undo is one operation before save; no redo or persistent draft history. Dedicated unchanged-balance review, inline account creation and category expense breakdown remain D01E. Prior unresolved mobile and matching-comparison browser checks require a green rerun.

## Next
DEP01 + release identity (medium, batch); D01E + targeted contextual guidance (high, split if needed); SEC02 encrypted backup (high, independent). Green CI and user review before merge.

## December 11 branch review

Chromium exercised displayed draft copying, selection, one-step undo, keyboard focus, saved layout and reset. The review fixed an active-editor Review & save click that could be lost when blur moved the toolbar. A populated 390px screenshot exposed a sticky row heading that wrapped one character per line. The touch regression checks readable row-header dimensions and position during horizontal scrolling, alongside focus, cancel and save.
[Project verification status](../PROJECT_STATUS.md).
