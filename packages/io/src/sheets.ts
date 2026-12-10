import { parseRupeesString, toRupees, type BackupTable, type Paise } from "@wealth/domain";

/**
 * Sheet specs: the human-readable Excel/CSV representation of each table.
 * Conventions: money in RUPEES (2 dp), dates `YYYY-MM-DD`, percentages as plain numbers (60 = 60%),
 * booleans `Y`/blank, lists `;`-separated. `id` + `version` columns make imports idempotent and
 * conflict-aware. Cells are always compared as strings so the diff is exactly what the user sees.
 */
export type Cells = Record<string, string>;
export type Fields = Record<string, unknown>;
export type RowResult = { ok: true; fields: Fields } | { ok: false; error: string };

export interface SheetSpec {
  sheet: string;
  table: BackupTable;
  headers: string[];
  requiredHeaders: string[];
  /** Domain record -> display cells (strings or numbers). */
  toRow(rec: Record<string, unknown>): Record<string, string | number>;
  /** Cells -> domain fields (without id/version/timestamps). */
  fromRow(c: Cells): RowResult;
  /** Reference checks: [field, targetTable] — validated against existing + imported ids. */
  refs?: { field: string; table: BackupTable }[];
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const err = (error: string): RowResult => ({ ok: false, error });
const ok = (fields: Fields): RowResult => ({ ok: true, fields });
const s = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const rupees = (p: unknown) => {
  if (p === null || p === undefined) return "";
  const value = p as Paise;
  // Excel retains 15 significant digits. Keep unusually large balances as
  // decimal text so a convenience export can still round-trip every paise.
  if (Math.abs(value) <= 999_999_999_999_999) return toRupees(value);
  const exact = String(Math.abs(value)).padStart(3, "0");
  return (value < 0 ? "-" : "") + exact.slice(0, -2) + "." + exact.slice(-2);
};
const yes = (v: boolean) => (v ? "Y" : "");

function money(label: string, raw: string, required: boolean): { v: Paise | null } | { error: string } {
  if (raw === "") return required ? { error: `${label} is required` } : { v: null };
  const p = parseRupeesString(raw);
  return p === null || p < 0 ? { error: `${label}: "${raw}" is not a valid amount (max 2 decimals)` } : { v: p };
}
function date(label: string, raw: string, required: boolean): { v: string | null } | { error: string } {
  if (raw === "") return required ? { error: `${label} is required` } : { v: null };
  if (!DATE.test(raw) || Number.isNaN(Date.parse(`${raw}T00:00:00Z`)) || new Date(`${raw}T00:00:00Z`).toISOString().slice(0, 10) !== raw) return { error: `${label}: "${raw}" is not a YYYY-MM-DD date` };
  return { v: raw };
}
function oneOf<T extends string>(label: string, raw: string, allowed: readonly T[]): { v: T } | { error: string } {
  return (allowed as readonly string[]).includes(raw) ? { v: raw as T } : { error: `${label}: "${raw}" must be one of ${allowed.join(", ")}` };
}
function pct(label: string, raw: string): { v: number } | { error: string } {
  const n = Number(raw);
  return raw !== "" && Number.isFinite(n) && n >= 0 && n <= 100 ? { v: n } : { error: `${label}: "${raw}" must be a number between 0 and 100` };
}
function req(label: string, raw: string): { v: string } | { error: string } {
  return raw.trim() === "" ? { error: `${label} is required` } : { v: raw.trim() };
}
/** Collect first error or build. */
function build(parts: Record<string, { v: unknown } | { error: string }>): RowResult {
  const out: Fields = {};
  for (const [k, p] of Object.entries(parts)) {
    if ("error" in p) return err(p.error);
    out[k] = p.v;
  }
  return ok(out);
}

export const SHEETS: SheetSpec[] = [
  {
    sheet: "Profiles",
    requiredHeaders: ["name", "relation"],
    table: "profiles",
    headers: ["id", "version", "name", "relation"],
    toRow: (r) => ({ id: s(r.id), version: s(r.version), name: s(r.name), relation: s(r.relation) }),
    fromRow: (c) => build({ name: req("name", c.name ?? ""), relation: oneOf("relation", c.relation ?? "", ["self", "spouse", "child", "parent", "other"] as const) }),
  },
  {
    sheet: "AssetClasses",
    requiredHeaders: ["key", "name", "valuationMethod", "countsTowardsNetWorth", "builtIn"],
    table: "assetClasses",
    headers: ["id", "version", "key", "name", "parentKey", "valuationMethod", "countsTowardsNetWorth", "builtIn"],
    toRow: (r) => ({ id: s(r.id), version: s(r.version), key: s(r.key), name: s(r.name), parentKey: s(r.parentKey), valuationMethod: s(r.valuationMethod), countsTowardsNetWorth: yes(r.countsTowardsNetWorth as boolean), builtIn: yes(r.builtIn as boolean) }),
    fromRow: (c) => {
      const r = build({ key: req("key", c.key ?? ""), name: req("name", c.name ?? ""), valuationMethod: oneOf("valuationMethod", c.valuationMethod ?? "", ["market_price", "manual", "accrual", "none"] as const) });
      return r.ok ? ok({ ...r.fields, parentKey: c.parentKey ? c.parentKey : null, countsTowardsNetWorth: c.countsTowardsNetWorth === "Y", builtIn: c.builtIn === "Y" }) : r;
    },
  },
  {
    sheet: "Assets",
    requiredHeaders: ["name", "classKey", "liquidity"],
    table: "assets",
    headers: ["id", "version", "name", "classKey", "liquidity", "acquisitionDate", "acquisitionCost", "taxClass", "tags", "notes", "deleted"],
    refs: [{ field: "classKey", table: "assetClasses" }],
    toRow: (r) => ({ id: s(r.id), version: s(r.version), name: s(r.name), classKey: s(r.classKey), liquidity: s(r.liquidity), acquisitionDate: s(r.acquisitionDate), acquisitionCost: rupees(r.acquisitionCost), taxClass: s(r.taxClass), tags: ((r.tags as string[]) ?? []).join(";"), notes: s(r.notes), deleted: yes(!!r.deletedAt) }),
    fromRow: (c) => {
      const r = build({
        name: req("name", c.name ?? ""),
        classKey: req("classKey", c.classKey ?? ""),
        liquidity: oneOf("liquidity", c.liquidity ?? "", ["liquid", "semi_liquid", "illiquid"] as const),
        acquisitionDate: date("acquisitionDate", c.acquisitionDate ?? "", false),
        acquisitionCost: money("acquisitionCost", c.acquisitionCost ?? "", false),
      });
      return r.ok ? ok({ ...r.fields, currency: "INR", taxClass: c.taxClass ? c.taxClass : null, tags: (c.tags ?? "").split(";").map((t) => t.trim()).filter(Boolean), notes: c.notes ? c.notes : null }) : r;
    },
  },
  {
    sheet: "Liabilities",
    requiredHeaders: ["name", "kind", "outstanding", "asOf", "source"],
    table: "liabilities",
    headers: ["id", "version", "name", "kind", "outstanding", "asOf", "annualRatePct", "source", "notes", "deleted"],
    toRow: (r) => ({ id: s(r.id), version: s(r.version), name: s(r.name), kind: s(r.kind), outstanding: rupees(r.outstanding), asOf: s(r.asOf), annualRatePct: s(r.annualRatePct), source: s(r.source), notes: s(r.notes), deleted: yes(!!r.deletedAt) }),
    fromRow: (c) => {
      const r = build({
        name: req("name", c.name ?? ""),
        kind: oneOf("kind", c.kind ?? "", ["home_loan", "vehicle_loan", "personal_loan", "credit_card", "education_loan", "other"] as const),
        outstanding: money("outstanding", c.outstanding ?? "", true),
        asOf: date("asOf", c.asOf ?? "", true),
        source: req("source", c.source ?? ""),
      });
      if (!r.ok) return r;
      let rate: number | null = null;
      if (c.annualRatePct) {
        const n = Number(c.annualRatePct);
        if (!Number.isFinite(n) || n < 0 || n > 100) return err(`annualRatePct: "${c.annualRatePct}" must be between 0 and 100`);
        rate = n;
      }
      return ok({ ...r.fields, annualRatePct: rate, notes: c.notes ? c.notes : null });
    },
  },
  {
    sheet: "Valuations",
    requiredHeaders: ["assetId", "value", "asOf", "kind", "source"],
    table: "valuations",
    headers: ["id", "version", "assetId", "value", "asOf", "kind", "source", "deleted"],
    refs: [{ field: "assetId", table: "assets" }],
    toRow: (r) => ({ id: s(r.id), version: s(r.version), assetId: s(r.assetId), value: rupees(r.value), asOf: s(r.asOf), kind: s(r.kind), source: s(r.source), deleted: yes(!!r.deletedAt) }),
    fromRow: (c) =>
      build({
        assetId: req("assetId", c.assetId ?? ""),
        value: money("value", c.value ?? "", true),
        asOf: date("asOf", c.asOf ?? "", true),
        kind: oneOf("kind", c.kind ?? "", ["market", "estimated", "manual", "imported"] as const),
        source: req("source", c.source ?? ""),
      }),
  },
  {
    sheet: "Ownerships",
    requiredHeaders: ["subjectType", "subjectId", "profileId", "legalPct", "economicPct", "taxPct"],
    table: "ownerships",
    headers: ["id", "version", "subjectType", "subjectId", "profileId", "legalPct", "economicPct", "taxPct", "deleted"],
    refs: [{ field: "profileId", table: "profiles" }],
    toRow: (r) => ({ id: s(r.id), version: s(r.version), subjectType: s(r.subjectType), subjectId: s(r.subjectId), profileId: s(r.profileId), legalPct: (r.legalBps as number) / 100, economicPct: (r.economicBps as number) / 100, taxPct: (r.taxBps as number) / 100, deleted: yes(!!r.deletedAt) }),
    fromRow: (c) => {
      const r = build({
        subjectType: oneOf("subjectType", c.subjectType ?? "", ["asset", "liability"] as const),
        subjectId: req("subjectId", c.subjectId ?? ""),
        profileId: req("profileId", c.profileId ?? ""),
        legalPct: pct("legalPct", c.legalPct ?? ""),
        economicPct: pct("economicPct", c.economicPct ?? ""),
        taxPct: pct("taxPct", c.taxPct ?? ""),
      });
      if (!r.ok) return r;
      const { legalPct, economicPct, taxPct, ...rest } = r.fields as Record<string, number | string>;
      return ok({ ...rest, legalBps: Math.round(Number(legalPct) * 100), economicBps: Math.round(Number(economicPct) * 100), taxBps: Math.round(Number(taxPct) * 100) });
    },
  },
];
