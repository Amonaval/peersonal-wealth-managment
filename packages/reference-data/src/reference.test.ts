import { describe, expect, it } from "vitest";
import { SEED_DATASET, financialYearOf, resolveRule, validateDataset, type ReferenceDataSet, type Rule } from "./index";

const rule = (over: Partial<Rule>): Rule => ({
  ruleId: "x.test", title: "t", provenance: "official", status: "verified", sourceUrl: "https://example.gov/x",
  financialYear: null, effectiveFrom: "2020-04-01", effectiveUntil: null, lastVerified: "2026-01-01",
  schemaVersion: 1, supersededBy: null, value: 1, ...over,
});
const set = (rules: Rule[]): ReferenceDataSet => ({ datasetVersion: "t", generatedAt: "2026-01-01", rules });

describe("resolveRule", () => {
  const s = set([
    rule({ effectiveFrom: "2020-04-01", effectiveUntil: "2024-07-23", value: "old" }),
    rule({ effectiveFrom: "2024-07-23", effectiveUntil: null, value: "new" }),
  ]);
  it("picks the rule in force on the event date, not today's", () => {
    const r1 = resolveRule(s, "x.test", "2023-01-01", { today: "2026-06-01" });
    const r2 = resolveRule(s, "x.test", "2025-01-01", { today: "2026-06-01" });
    expect(r1.found && r1.rule.value).toBe("old");
    expect(r2.found && r2.rule.value).toBe("new");
  });
  it("boundary: effectiveUntil is exclusive", () => {
    const r = resolveRule(s, "x.test", "2024-07-23", { today: "2026-06-01" });
    expect(r.found && r.rule.value).toBe("new");
  });
  it("reports missing / not-yet-effective", () => {
    expect(resolveRule(s, "nope", "2025-01-01", { today: "2026-01-01" })).toEqual({ found: false, reason: "no_rule" });
    expect(resolveRule(s, "x.test", "2019-01-01", { today: "2026-01-01" })).toEqual({ found: false, reason: "not_yet_effective" });
  });
  it("flags stale and unverified rules", () => {
    const stale = resolveRule(set([rule({ lastVerified: "2024-01-01" })]), "x.test", "2025-01-01", { today: "2026-06-01" });
    expect(stale.found && stale.warnings).toContain("stale");
    const seed = resolveRule(SEED_DATASET, "scheme.ppf.annual-limit", "2025-01-01", { today: "2026-06-01" });
    expect(seed.found && seed.warnings).toEqual(expect.arrayContaining(["unverified", "never_verified"]));
  });
});

describe("validateDataset", () => {
  it("accepts the seed", () => expect(validateDataset(SEED_DATASET)).toMatchObject({ ok: true }));
  it("detects overlaps and unsourced verified rules", () => {
    const bad = set([rule({ effectiveUntil: null }), rule({ effectiveFrom: "2022-01-01" }), rule({ ruleId: "y", sourceUrl: null })]);
    const v = validateDataset(bad);
    expect(v.ok).toBe(false);
    expect(v.problems.some((p) => p.includes("overlaps"))).toBe(true);
    expect(v.problems.some((p) => p.includes("needs sourceUrl"))).toBe(true);
  });
  it("rejects malformed data", () => expect(validateDataset({ rules: 1 }).ok).toBe(false));
});

describe("financialYearOf", () => {
  it("Indian FY boundaries", () => {
    expect(financialYearOf("2026-03-31")).toBe("2025-26");
    expect(financialYearOf("2026-04-01")).toBe("2026-27");
    expect(financialYearOf("2099-12-31")).toBe("2099-00");
  });
});
