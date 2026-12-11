# Swadhan

India-first, local-first personal and household wealth tracking. Record assets,
liabilities and investments, review net worth and use read-only financial scenarios.
The browser stores your records in IndexedDB.

Use Node 26 to match CI and pnpm 12.21.0 from the workspace package-manager pin.

    pnpm install --frozen-lockfile
    pnpm dev

Start with the [user guide](docs/USER_GUIDE.md) or the [codebase map](CODEBASE.md).
[Project status](docs/PROJECT_STATUS.md) and the [QA02 audit](docs/audits/QA02_ENGINEERING_AUDIT.md)
describe verification and current limits. [GitHub Actions](.github/workflows/quality.yml)
runs the workspace quality gates.

Download complete JSON backups regularly. Excel template v2 and JSON support complete workspace transfer. Backups and exports contain plaintext records. Calculators
illustrate user assumptions and carry no official tax, product or market inputs.

Deploy to the existing Vercel project using the [deployment and release runbook](docs/DEPLOYMENT.md). Do not deploy before green quality gates and synthetic verification.
