# M06A — Retirement and phased FIRE engine

Pure annual model, integer paise, start-of-age cash flows, end-of-year growth. End age exclusive. Recurring income and expenses entered in today's rupees; income has stage-specific growth from base age, expenses share explicit inflation; debt service and locked contributions are nominal annual amounts. Goals have their own inflation. Release ages are explicit assumptions, not statutory entitlements. At each age release eligible bucket, cover net outgo from accessible capital, record any shortfall permanently, allocate only positive current-year surplus to designated still-locked bucket, grow residual balances. No assumed loan or automatic property liquidation. Locked balances earn deterministic returns, not usable before release. Reserve shortfall separate from essential funding failure.

Required accessible corpus uses backward cash-flow inversion with exact paise rounding and safe-money overflow guard, includes specified locked assets/income/goals, optionally reserve floor. Sequence stress places same shock first or last with other returns unchanged. Seeded IID lognormal accessible returns, mean gross factor 1+entered return, log-volatility explicit; inflation and locked returns deterministic; report funding frequency and empirical real-corpus percentiles, not true probability. Generic instrument projections use year-end contributions; no statutory constraints. All assumptions explicit, no market forecasts.

Tests authored: deterministic cash flow, exact depletion, bridge, contributions, inflation, reserve, sequence, reproducibility, validation, instrument accumulation. No dependency changes. Runtime validation pending. M06B adds UI, integration and documentation.


## QA02 follow-up

QA02 reran the engine using the workspace gate and added the integer oracle and overflow regression. See M06 and QA02 for current evidence. [Evidence](../audits/QA02_ENGINEERING_AUDIT.md).
