import { BUILT_IN_CLASSES } from "@wealth/domain";
import type { WealthDb } from "./db";
import { Repo, systemClock, newId, type Clock } from "./repo";

export function createRepos(db: WealthDb, clock: Clock = systemClock) {
  return {
    profiles: new Repo(db.profiles, clock),
    assetClasses: new Repo(db.assetClasses, clock),
    assets: new Repo(db.assets, clock),
    valuations: new Repo(db.valuations, clock),
    liabilities: new Repo(db.liabilities, clock),
    ownerships: new Repo(db.ownerships, clock),
    transactions: new Repo(db.transactions, clock),
    snapshots: new Repo(db.snapshots, clock),
    cashFlowRecords: new Repo(db.cashFlowRecords, clock),
    protectionPolicies: new Repo(db.protectionPolicies, clock),
    monthlyObservations: new Repo(db.monthlyObservations, clock),
  };
}
export type Repos = ReturnType<typeof createRepos>;

/** Idempotently seed built-in asset classes and a default "self" profile. Safe to call on every start. */
export async function seedDefaults(db: WealthDb, clock: Clock = systemClock): Promise<void> {
  await db.transaction("rw", db.assetClasses, db.profiles, async () => {
    const ts = clock.now().toISOString();
    const existing = new Set((await db.assetClasses.toArray()).map((c) => c.key));
    for (const c of BUILT_IN_CLASSES) {
      if (existing.has(c.key)) continue;
      await db.assetClasses.add({ id: newId(clock), version: 1, createdAt: ts, updatedAt: ts, deletedAt: null, builtIn: true, ...c });
    }
    if ((await db.profiles.count()) === 0) {
      await db.profiles.add({ id: newId(clock), version: 1, createdAt: ts, updatedAt: ts, deletedAt: null, name: "Me", relation: "self" });
    }
  });
}
