# BRAND01 — Swadhan identity

## Changes
Swadhan title, shared SVG icon, welcome and shell identity, PWA manifest, About/privacy text, and updated roadmap. Existing blue theme retained. No DB, schema, backup or calculation change. Alpha version is a static label, not a build identifier.

## User verification
Open welcome and Home; expect Swadhan branding. Check browser title/favicon and More → Guide & What's new → About Swadhan. Enter and exit the sample; existing personal balances remain. Use the same browser origin. See [user guide](../USER_GUIDE.md).

## Evidence and limits
[Initial CI](https://github.com/Amonaval/peersonal-wealth-managment/actions/runs/48798310925): static checks, unit tests and build passed; 32/34 browser tests passed. Old offline heading and family sheet timing failed; corrective work is in SEC01A. No deployed/physical device verification. Not release verified.

## Next
SEC01A high (separate), SEC01B high (separate), D01D high after correctness review.

## December 11 branch review

Chromium verified the branded title and manifest, stable build identity after reload, and a return from Playground with the same personal balance.
[Independent engineering evidence](../reviews/SWADHAN_INTEGRITY_VERIFICATION.md).
