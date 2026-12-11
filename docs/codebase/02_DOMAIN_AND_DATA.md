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

The engine's `validateWealthRange` checks counted household balances using the canonical linked valuation projection. Web financial writers and registry import call it inside their existing write transaction; a failure aborts the entire transaction. Backup inspection also checks the same current projection and uses the shared historical wealth projection for corrected months. Unsupported totals are rejected, not clamped. Reviewed archive and restore actions supply the expected record version; internal calls without a reviewed record may omit it. The scope is the current household and persisted corrected history, not every future date or every planning aggregate. See project status for executed evidence.
