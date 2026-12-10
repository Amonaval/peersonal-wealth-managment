import {
  paise,
  type Asset,
  type AssetClassDef,
  type IsoDate,
  type Liability,
  type Ownership,
  type Paise,
  type Valuation,
} from "@wealth/domain";

/**
 * Net worth and allocation as of a date.
 *
 * Asset value = latest non-deleted valuation with asOf ≤ date. Assets with NO valuation are excluded from
 * totals and reported in `completeness.unvalued` — never silently estimated as zero or cost.
 * Valuations older than `staleDays` (default 90) are counted in `completeness.stale`.
 * Liabilities: counted when their `asOf` ≤ date (latest-state model; history lives in snapshots).
 * Asset classes with countsTowardsNetWorth=false (e.g. insurance cover) are excluded from totals.
 * Ownership view: pass `profileId` + `role` to scale each item by that profile's share (bps/10000, rounded
 *   per item); items with no ownership rows are excluded from a profile view and listed in `unowned`.
 * Output units: paise. Rounding: per-item share rounded half away from zero, then summed.
 */
export interface NetWorthInput {
  asOf: IsoDate;
  assets: Asset[];
  valuations: Valuation[];
  liabilities: Liability[];
  classes: AssetClassDef[];
  ownerships?: Ownership[];
  profileId?: string;
  role?: "legal" | "economic" | "tax";
  staleDays?: number;
}

export interface AssetLine {
  assetId: string;
  classKey: string;
  rootClassKey?: string;
  value: Paise;
  valuationAsOf: IsoDate;
  stale: boolean;
}

export type ContributionStatus = "included" | "archived" | "future" | "excluded_class" | "missing_class" | "missing_value" | "before_acquisition" | "unassigned" | "zero_share";

/** Read-only evidence from the very branches that calculate wealth. Debt contributions are positive amounts to subtract. */
export interface WealthContribution {
  subjectId: string;
  subjectType: "asset" | "liability";
  status: ContributionStatus;
  recorded: Paise | null;
  contribution: Paise;
  asOf?: IsoDate;
  source?: string;
  sourceId?: string;
  kind?: Valuation["kind"];
  ownershipBps?: number;
  stale?: boolean;
}

export interface NetWorthResult {
  contributions: WealthContribution[];
  asOf: IsoDate;
  totalAssets: Paise;
  totalLiabilities: Paise;
  netWorth: Paise;
  lines: AssetLine[];
  completeness: {
    assetsCounted: number;
    unvalued: string[];
    stale: string[];
    staleLiabilities: string[];
    unowned: string[];
    /** valued / (valued + unvalued), 1 when there are no assets */
    ratio: number;
  };
}

function daysBetween(a: IsoDate, b: IsoDate): number {
  return (Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000;
}

function share(rows: Ownership[] | undefined, subjectId: string, subjectType: "asset" | "liability", profileId: string | undefined, role: "legal" | "economic" | "tax"): number | null {
  if (!profileId) return 10000;
  const mine = (rows ?? []).filter((o) => !o.deletedAt && o.subjectId === subjectId && o.subjectType === subjectType);
  if (mine.length === 0) return null;
  const keys = ["legalBps","economicBps","taxBps"] as const;
  if (new Set(mine.map(o=>o.profileId)).size!==mine.length || keys.some(k=>mine.some(o=>!Number.isSafeInteger(o[k])||o[k]<0||o[k]>10000)||mine.reduce((s,o)=>s+o[k],0)!==10000)) return null;
  const key = role === "legal" ? "legalBps" : role === "tax" ? "taxBps" : "economicBps";
  return mine.find((o) => o.profileId === profileId)?.[key] ?? 0;
}

function scaleShare(value: Paise, bps: number): Paise {
  if (bps === 10000) return value;
  const absolute = (BigInt(Math.abs(value)) * BigInt(bps) + 5000n) / 10000n;
  return paise(Number(value < 0 ? -absolute : absolute));
}

function classify(key: string, classes: Map<string, AssetClassDef>) {
  const visited = new Set<string>();
  while (!visited.has(key)) {
    visited.add(key);
    const cls = classes.get(key);
    if (!cls || cls.deletedAt) return { status: "missing" } as const;
    if (!cls.countsTowardsNetWorth || key === "insurance_cover") return { status: "excluded" } as const;
    if (!cls.parentKey) return { status: "included", root: key } as const;
    key = cls.parentKey;
  }
  return { status: "missing" } as const;
}

/** The canonical latest eligible observation, shared with the provenance view. */
export function latestValuations(valuations: Valuation[], asOf: IsoDate) {
  const latest = new Map<string, Valuation>();
  for (const v of valuations) {
    if (v.deletedAt || v.asOf > asOf) continue;
    const cur = latest.get(v.assetId);
    if (!cur || v.asOf > cur.asOf || (v.asOf === cur.asOf && (v.updatedAt > cur.updatedAt || (v.updatedAt === cur.updatedAt && (v.version > cur.version || (v.version === cur.version && v.id > cur.id)))))) latest.set(v.assetId, v);
  }

  return latest;
}

export function netWorth(input: NetWorthInput): NetWorthResult {
  const { asOf, ownerships, profileId } = input;
  const role = input.role ?? "economic";
  const staleDays = input.staleDays ?? 90;
  const classMap = new Map(input.classes.map((c) => [c.key, c]));
  const latest = latestValuations(input.valuations, asOf);
  const contributions: WealthContribution[] = [];
  const lines: AssetLine[] = [];
  const unvalued: string[] = [];
  const stale: string[] = [];
  const staleLiabilities: string[] = [];
  const unowned: string[] = [];
  let totalAssets = 0;

  for (const a of input.assets) {
    const v = latest.get(a.id);
    const evidence: WealthContribution = {
      subjectId: a.id, subjectType: "asset", status: "missing_value",
      recorded: v?.value ?? null, contribution: paise(0),
      asOf: v?.asOf, source: v?.source, sourceId: v?.id, kind: v?.kind,
    };
    contributions.push(evidence);
    if (a.deletedAt) { evidence.status = "archived"; continue; }
    if (a.acquisitionDate && a.acquisitionDate > asOf) { evidence.status = "future"; continue; }
    const cls = classify(a.classKey, classMap);
    if (cls.status === "excluded") { evidence.status = "excluded_class"; continue; }
    if (cls.status === "missing") { evidence.status = "missing_class"; unvalued.push(a.id); continue; }
    const s = share(ownerships, a.id, "asset", profileId, role);
    if (s === null) { evidence.status = "unassigned"; unowned.push(a.id); continue; }
    evidence.ownershipBps = s;
    if (s === 0) { evidence.status = "zero_share"; continue; }
    if (!v || (a.acquisitionDate && v.asOf < a.acquisitionDate)) {
      if (v) evidence.status = "before_acquisition";
      unvalued.push(a.id);
      continue;
    }
    const value = scaleShare(v.value, s);
    const isStale = daysBetween(v.asOf, asOf) > staleDays;
    if (isStale) stale.push(a.id);
    totalAssets += value;
    lines.push({ assetId: a.id, classKey: a.classKey, rootClassKey: cls.root, value, valuationAsOf: v.asOf, stale: isStale });
    evidence.status = "included";
    evidence.contribution = value;
    evidence.stale = isStale;
  }

  let totalLiabilities = 0;
  for (const l of input.liabilities) {
    const evidence: WealthContribution = {
      subjectId: l.id, subjectType: "liability", status: "missing_value",
      recorded: l.outstanding, contribution: paise(0), asOf: l.asOf,
      source: l.source, sourceId: l.id,
    };
    contributions.push(evidence);
    if (l.deletedAt) { evidence.status = "archived"; continue; }
    if (l.asOf > asOf) { evidence.status = "future"; continue; }
    const s = share(ownerships, l.id, "liability", profileId, role);
    if (s === null) { evidence.status = "unassigned"; unowned.push(l.id); continue; }
    evidence.ownershipBps = s;
    if (s === 0) { evidence.status = "zero_share"; continue; }
    const isStale = daysBetween(l.asOf, asOf) > staleDays;
    if (isStale) staleLiabilities.push(l.id);
    const value = scaleShare(l.outstanding, s);
    totalLiabilities += value;
    evidence.status = "included";
    evidence.contribution = value;
    evidence.stale = isStale;
  }

  const counted = lines.length;
  return {
    asOf,
    contributions,
    totalAssets: paise(totalAssets),
    totalLiabilities: paise(totalLiabilities),
    netWorth: paise(totalAssets - totalLiabilities),
    lines,
    completeness: { assetsCounted: counted, unvalued, stale, staleLiabilities, unowned, ratio: counted + unvalued.length === 0 ? 1 : counted / (counted + unvalued.length) },
  };
}

export interface AllocationRow {
  classKey: string;
  value: Paise;
  /** fraction of total assets (0..1) */
  share: number;
}

/**
 * Allocation by asset class. `rollUp: true` aggregates children (e.g. "gold.jewellery") into the top-level key.
 * Negative or zero totals yield share 0 for every row (undefined denominator is not guessed).
 */
export function allocation(lines: AssetLine[], opts: { rollUp?: boolean } = {}): AllocationRow[] {
  const sums = new Map<string, number>();
  for (const l of lines) {
    const key = opts.rollUp ? (l.rootClassKey ?? l.classKey.split(".")[0]!) : l.classKey;
    sums.set(key, (sums.get(key) ?? 0) + l.value);
  }
  const total = [...sums.values()].reduce((a, b) => a + b, 0);
  return [...sums.entries()]
    .map(([classKey, value]) => ({ classKey, value: paise(value), share: total > 0 ? value / total : 0 }))
    .sort((a, b) => b.value - a.value || a.classKey.localeCompare(b.classKey));
}
