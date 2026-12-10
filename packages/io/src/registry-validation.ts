import { validateOwnership } from "@wealth/domain";
import type { Asset, AssetClassDef, Liability, Ownership, Profile, Valuation } from "@wealth/domain";

interface RegistryRows {
  classes: Pick<AssetClassDef, "id" | "key" | "parentKey" | "deletedAt">[];
  assets: Pick<Asset, "id" | "classKey" | "deletedAt">[];
  liabilities: Pick<Liability, "id">[];
  profiles: Pick<Profile, "id" | "deletedAt">[];
  valuations: Pick<Valuation, "id" | "assetId">[];
  ownerships: Ownership[];
}

/** Both restore and staged imports validate references, including retained history. */
export function validateRegistry({ classes, assets, liabilities, profiles, valuations, ownerships }: RegistryRows) {
  const byClass = new Map(classes.map(row => [row.key, row]));
  if (byClass.size !== classes.length) throw new Error("Duplicate asset class key.");
  const checked = new Set<string>();
  for (const row of classes) {
    const branch = new Set<string>();
    let next: typeof row | undefined = row;
    while (next && !checked.has(next.key)) {
      if (branch.has(next.key)) throw new Error("Asset class hierarchy contains a cycle.");
      branch.add(next.key);
      const parentKey: string | undefined | null = next.parentKey;
      const parent: typeof row | undefined = parentKey ? byClass.get(parentKey) : undefined;
      if (parentKey && (!parent || (!next.deletedAt && parent.deletedAt))) {
        throw new Error("Asset class has a missing or archived parent: " + next.key);
      }
      next = parent;
    }
    for (const key of branch) checked.add(key);
  }
  const assetIds = new Set(assets.map(row => row.id));
  const liabilityIds = new Set(liabilities.map(row => row.id));
  const byProfile = new Map(profiles.map(row => [row.id, row]));
  for (const asset of assets) {
    const cls = byClass.get(asset.classKey);
    if (!cls || (!asset.deletedAt && cls.deletedAt)) {
      throw new Error("Asset has an unknown or archived class: " + asset.id);
    }
  }
  for (const valuation of valuations) {
    if (!assetIds.has(valuation.assetId)) throw new Error("Orphan valuation: " + valuation.id);
  }
  const owners = new Set<string>();
  for (const owner of ownerships) {
    const profile = byProfile.get(owner.profileId);
    const subjects = owner.subjectType === "asset" ? assetIds : liabilityIds;
    if (!profile || !subjects.has(owner.subjectId) || (!owner.deletedAt && profile.deletedAt)) {
      throw new Error("Orphan ownership: " + owner.id);
    }
    if (owner.deletedAt) continue;
    const key = JSON.stringify([owner.subjectType, owner.subjectId, owner.profileId]);
    if (owners.has(key)) throw new Error("Duplicate ownership shares.");
    owners.add(key);
  }
  if (validateOwnership(ownerships).length) throw new Error("Incomplete ownership shares.");
}
