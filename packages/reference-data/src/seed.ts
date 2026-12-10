import type { ReferenceDataSet } from "./schema";

/**
 * M00 seed: STRUCTURE ONLY. Every entry is `unverified` with no value, because no figure here has been
 * checked against an official source yet. Populating verified values is a dedicated, sourced task
 * (see docs/REFERENCE_DATA_GOVERNANCE.md). Do not add numbers from memory.
 */
const placeholder = (ruleId: string, title: string) => ({
  ruleId,
  title,
  provenance: "estimate" as const,
  status: "unverified" as const,
  sourceUrl: null,
  financialYear: null,
  effectiveFrom: "1900-01-01",
  effectiveUntil: null,
  lastVerified: null,
  schemaVersion: 1,
  supersededBy: null,
  value: null,
  notes: "Placeholder: value intentionally absent until verified against an official source.",
});

export const SEED_DATASET: ReferenceDataSet = {
  datasetVersion: "0.0.1-placeholder",
  generatedAt: "2026-12-10",
  rules: [
    placeholder("tax.income.slabs", "Income-tax slabs"),
    placeholder("tax.capital-gains.listed-equity", "Capital gains: listed equity & equity MFs"),
    placeholder("tax.capital-gains.debt-mf", "Capital gains: debt mutual funds"),
    placeholder("tax.capital-gains.gold", "Capital gains: gold (physical/ETF/SGB)"),
    placeholder("tax.capital-gains.real-estate", "Capital gains: real estate"),
    placeholder("scheme.ppf.rate", "PPF interest rate"),
    placeholder("scheme.ppf.annual-limit", "PPF annual contribution limit"),
    placeholder("scheme.epf.rate", "EPF interest rate"),
    placeholder("scheme.ssy.rate", "SSY interest rate"),
    placeholder("scheme.ssy.annual-limit", "SSY annual contribution limit"),
    placeholder("scheme.nps.rules", "NPS rules"),
    placeholder("classification.mf.categories", "Mutual fund category classification"),
  ],
};
