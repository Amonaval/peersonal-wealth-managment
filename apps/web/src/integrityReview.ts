import { paise, type Asset, type AssetClassDef, type Paise, type SnapshotScope } from "@wealth/domain";

/** Only explicitly identified aggregates are candidates; never infer a duplicate or deduct it. */
export function startingBalanceOverlaps(assets: Asset[], classes: AssetClassDef[], classKey: string) {
  const byKey = new Map(classes.map(c => [c.key, c]));
  function root(key: string): string {
    const seen = new Set<string>();
    while (!seen.has(key)) {
      seen.add(key);
      const parent = byKey.get(key)?.parentKey;
      if (!parent) return key;
      key = parent;
    }
    return key;
  }
  return assets.filter(a => !a.deletedAt && (a.tags.includes("quick-setup") || a.tags.includes("aggregate-balance")) && root(a.classKey) === root(classKey));
}

/** Other active, unlinked same-class manual assets may overlap a proposed link. */
export function portfolioOverlapCandidates(assets: Asset[], linkedAssetIds: ReadonlySet<string>, selected: Asset) {
  return assets.filter(a=>!a.deletedAt && a.id!==selected.id && !linkedAssetIds.has(a.id) && a.classKey===selected.classKey);
}

/** A change is meaningful only with comparable known account coverage. */
export function comparableChange(current: SnapshotScope | undefined, previous: SnapshotScope | undefined, currentComplete: boolean, previousComplete: boolean): Paise | null {
  if (!currentComplete || !previousComplete || !current?.accounts.length || !previous?.accounts.length) return null;
  const signature = (scope: SnapshotScope) => scope.accounts.map(a => JSON.stringify([a.kind, a.id, a.classKey ?? null])).sort();
  if (JSON.stringify(signature(current)) !== JSON.stringify(signature(previous))) return null;
  const delta = BigInt(current.netWorth) - BigInt(previous.netWorth);
  if (delta > BigInt(Number.MAX_SAFE_INTEGER) || delta < -BigInt(Number.MAX_SAFE_INTEGER)) return null;
  return paise(Number(delta));
}
