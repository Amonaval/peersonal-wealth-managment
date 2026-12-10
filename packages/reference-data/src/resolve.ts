import { ReferenceDataSetSchema, type ReferenceDataSet, type Rule } from "./schema";

/**
 * Resolve the rule that applied on a given date (never "today's rule" for a historical event).
 * A rule applies when effectiveFrom ≤ date and (effectiveUntil is null or date < effectiveUntil).
 * If several match (data error), the one with the latest effectiveFrom wins and `ambiguous` is set.
 */
export type ResolveResult =
  | { found: true; rule: Rule; warnings: Warning[]; ambiguous: boolean }
  | { found: false; reason: "no_rule" | "not_yet_effective" | "expired" };

export type Warning = "unverified" | "stale" | "never_verified";

export interface ResolveOptions {
  /** Today's date, injected for determinism. */
  today: string;
  /** Verified rules older than this many days are flagged stale (default 400). */
  staleAfterDays?: number;
}

function days(a: string, b: string): number {
  return (Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000;
}

export function resolveRule(set: ReferenceDataSet, ruleId: string, onDate: string, opts: ResolveOptions): ResolveResult {
  const all = set.rules.filter((r) => r.ruleId === ruleId);
  if (all.length === 0) return { found: false, reason: "no_rule" };
  const matches = all.filter((r) => r.effectiveFrom <= onDate && (r.effectiveUntil === null || onDate < r.effectiveUntil));
  if (matches.length === 0) {
    return { found: false, reason: all.every((r) => r.effectiveFrom > onDate) ? "not_yet_effective" : "expired" };
  }
  matches.sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom));
  const rule = matches[0]!;
  const warnings: Warning[] = [];
  if (rule.status === "unverified") warnings.push("unverified");
  if (rule.lastVerified === null) warnings.push("never_verified");
  else if (days(rule.lastVerified, opts.today) > (opts.staleAfterDays ?? 400)) warnings.push("stale");
  return { found: true, rule, warnings, ambiguous: matches.length > 1 };
}

/** Indian financial year label for a date: 2026-03-31 -> "2025-26", 2026-04-01 -> "2026-27". */
export function financialYearOf(date: string): string {
  const [y, m] = date.split("-").map(Number) as [number, number];
  const start = m >= 4 ? y : y - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

/** Structural validation + integrity checks (duplicate keys, overlapping periods). Returns problems. */
export function validateDataset(raw: unknown): { ok: boolean; problems: string[]; data?: ReferenceDataSet } {
  const parsed = ReferenceDataSetSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, problems: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`) };
  const problems: string[] = [];
  const byId = new Map<string, Rule[]>();
  for (const r of parsed.data.rules) byId.set(r.ruleId, [...(byId.get(r.ruleId) ?? []), r]);
  for (const [id, rules] of byId) {
    const s = [...rules].sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
    for (let i = 1; i < s.length; i++) {
      const prev = s[i - 1]!;
      if (prev.effectiveUntil === null || prev.effectiveUntil > s[i]!.effectiveFrom) {
        problems.push(`${id}: period starting ${prev.effectiveFrom} overlaps ${s[i]!.effectiveFrom}`);
      }
    }
    for (const r of s) {
      if (r.effectiveUntil !== null && r.effectiveUntil <= r.effectiveFrom) problems.push(`${id}: effectiveUntil ≤ effectiveFrom`);
      if (r.status === "verified" && (!r.sourceUrl || !r.lastVerified)) problems.push(`${id}: verified rule needs sourceUrl and lastVerified`);
    }
  }
  return { ok: problems.length === 0, problems, data: parsed.data };
}
