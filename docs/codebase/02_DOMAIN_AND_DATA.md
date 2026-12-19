# Domain and persistence

[Entities](../../packages/domain/src/entities.ts) defines tables and ownership.
[Money](../../packages/domain/src/money.ts) brands safe integer paise.
[Investment types](../../packages/domain/src/investment.ts) define millionth-unit
quantities. [Planning types](../../packages/domain/src/planning.ts) define M05 records.

[WealthDb](../../packages/data/src/db.ts) declares additive versions 1–5.
[Repo](../../packages/data/src/repo.ts) manages IDs, timestamps, versions and
tombstones. [Seed defaults](../../packages/data/src/repos.ts) reserve class keys
and create the first profile within a transaction.

Unique indexes cover class/instrument keys, snapshot day, investment account
plus external ID and both link identities. Monthly observations are indexed by
month and month/subject. Each valid revision chain has one root and a single tip.
Keep tombstones for historical references. Imports run [registry validation](../../packages/io/src/registry-validation.ts)
before committing. The [IO guide](04_IMPORT_EXPORT.md) covers backup migration.

[Data tests](../../packages/data/src/data.test.ts) open actual historical
schemas and verify datastore upgrades, retained rows, index access and stale
write rejection. No server op log or encryption exists. Update schema, table
types and backup migrations together. See [domain model](../DOMAIN_MODEL.md),
[M01](../missions/M01_TRUSTED_WEALTH_FOUNDATION.md) and [M05](../missions/M05_FINANCIAL_PLANNING.md).

## SEC01A range and concurrency contract

The engine's `validateWealthRange` checks counted household balances using the canonical linked valuation projection today and at future booked changes. The same check runs inside the reviewed web/registry import write transactions. Backup inspection also uses the shared historical wealth projection for corrected months. A range error aborts the write. Data outside counted household wealth has separate portfolio and planning limits. See the [project verification status](../PROJECT_STATUS.md).

## SEC01B follow-up

Reviewed registry/planning and portfolio unlink calls pass the full record to Repo; deterministic record state catches restored same-version content, not just incremented versions. Internal callers may still supply numeric versions. Portfolio link rechecks reviewed portfolio data within the transaction. Registry recognizes explicit aggregate-balance and quick-setup tags; no automatic deductions. The Monthly Book compares projected matching account identities, with category overrides excluded. See the mission record for remaining boundaries.

## Monthly expense review

`saveMonthlyBook` compares exact reviewed cash-flow state within the transaction,
archives the reviewed summary and creates the categories. It checks the resulting
monthly cash-flow range before committing any accompanying balance changes.
Positive detail and a known-zero summary are distinct representations.


## Profile lifecycle

[Profile workflows](../../packages/data/src/profiles.ts) use reviewed records
and the existing Repo inside a transaction. Archive guards include active
ownership assignments on archived subjects and every investment account
reference, even archived accounts. Restore retains the ID. Ownership save
and investment account creation recheck active owners within their write
transactions. No cascade or change to snapshots, shares or ledger events.
Complete backup formats retain tombstones; registry profile-sheet edits
preserve existing deletion state and are not lifecycle controls.
