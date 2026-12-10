# QA01 — Foundation hardening

Status: source implementation; independent runtime validation still required. One mission commit, no schema bump.

## Delivered
- External XLSX: both original demo files were inspected and contain root-declared SpreadsheetML prefixes in workbook, worksheet, styles and shared strings XML. A compatibility retry normalizes these supported parts on a copy, preserves relationship namespaces and cell content, uses a fresh ExcelJS instance and a real ArrayBuffer. JSZip 3.10.2 (already transitive) is declared directly. Rejects files above 20 MB and limits accumulated XML during retry (not comprehensive ZIP-bomb protection).
- Registry preview rejects duplicate/blank headers and invalid template version. Failed preview clears any previous preview; parser exception logged for local diagnosis.
- Apply validates active asset classes, valuation references, subject/profile references and ownership totals/duplicate owners inside the write transaction; invalid projected state rolls back. Missing ownership is allowed; imported incomplete groups are rejected.
- Restore inspection replays ledger before data replacement; impossible sales/corrections rejected. IO adds dependency on pure engine, preserving dependency direction.
- Net worth excludes assets not yet acquired, unknown/archived classes and valuations predating acquisition; profile views exclude incomplete or duplicate ownership. Quantity parsing uses BigInt before conversion.
- Regression cases for prefixed workbook parts, escaped content, ownership rollback, impossible restored ledger, historical dates, unknown class and incomplete attribution.

## Verification evidence
User confirmed local UX01 UI and successful demo import after Microsoft Excel Save As. Remote UX01 CI run 48540896683 failed at frozen install; other steps skipped. npm access in current execution environment failed with EAI_AGAIN. No new runtime or browser tests executed; regression tests authored, not claimed passing. Original demo binary files remain out of Git per user request. The compatibility retry is targeted, not a claim of general support for all external Excel producers; verify both original demo files locally.

## Local acceptance
1. Pull main and run pnpm install --no-frozen-lockfile (UX01/QA01 manifests changed). Regenerate and commit lockfile in a consolidated validation batch.
2. Run pnpm typecheck, pnpm lint, pnpm test, pnpm build, pnpm test:e2e.
3. In separate clean browser profiles import both original demo XLSX files directly without Save As; inspect totals, ownership and allocation. Verify invalid previews cannot apply and a failed preview clears previous data.
4. Export and reimport a workbook; backup and restore into an isolated browser profile. Verify replay and ownership failures do not replace data.
5. Independent audit of full M00–M03/UX01 financial integrity, offline/accessibility, security and actual screenshots before marking QA01 closed.

## Remaining
Full business-schema backup validation, comprehensive archive/ownership/link lifecycle policy, transaction replay ordering audit, safe ZIP expansion limits, broker adapters, isolated seeded demos, remaining UI migration, independent runtime and security checks. Financial modules beyond M03 remain planned.


## QA02 follow-up

QA02 exercised synthetic namespace variants and an independent OpenPyXL export. The original reported binary workbooks remain outside Git. JSON registry validation and pre-parser archive limits were added. [Evidence](../audits/QA02_ENGINEERING_AUDIT.md).
