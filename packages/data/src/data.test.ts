import { beforeEach, describe, expect, it } from "vitest";
import Dexie from "dexie";
import { WealthDb, createRepos, seedDefaults, ConflictError, backupNudge, type Clock } from "./index";
import { BUILT_IN_CLASSES } from "@wealth/domain";

let n = 0;
let db: WealthDb;
const t = { v: Date.parse("2026-04-01T00:00:00Z") };
const clock: Clock = { now: () => new Date((t.v += 1000)) };

beforeEach(async () => {
  db = new WealthDb(`test-${++n}`);
  await db.open();
});

describe("seedDefaults", () => {
  it("is idempotent", async () => {
    await seedDefaults(db, clock);
    await seedDefaults(db, clock);
    expect(await db.assetClasses.count()).toBe(BUILT_IN_CLASSES.length);
    expect(await db.profiles.count()).toBe(1);
  });
});

describe("Repo", () => {
  it("creates, versions, soft-deletes and restores", async () => {
    const { assets } = createRepos(db, clock);
    const a = await assets.create({ name: "HDFC FD", classKey: "fixed_deposit", currency: "INR", liquidity: "semi_liquid", tags: [] });
    expect(a.version).toBe(1);
    expect(a.id).toMatch(/^[0-9a-f-]{36}$/);
    const u = await assets.update(a.id, { name: "HDFC FD 2" }, 1);
    expect(u.version).toBe(2);
    await assets.remove(a.id);
    expect(await assets.list()).toHaveLength(0);
    expect((await assets.get(a.id))?.deletedAt).toBeTruthy(); // tombstone retained
    await assets.restore(a.id);
    expect(await assets.list()).toHaveLength(1);
  });

  it("detects conflicting writes instead of last-write-wins", async () => {
    const { assets } = createRepos(db, clock);
    const a = await assets.create({ name: "X", classKey: "cash", currency: "INR", liquidity: "liquid", tags: [] });
    await assets.update(a.id, { name: "Y" }, 1);
    await expect(assets.update(a.id, { name: "Z" }, 1)).rejects.toBeInstanceOf(ConflictError);
    expect((await assets.get(a.id))?.name).toBe("Y");
  });
});

describe("Dexie schema upgrade", () => {
  const versions: Record<string, string>[] = [
    { profiles: "id, relation", assetClasses: "id, &key, parentKey", assets: "id, classKey, deletedAt",
      valuations: "id, assetId, asOf, [assetId+asOf]", liabilities: "id, kind, deletedAt",
      ownerships: "id, subjectId, profileId, [subjectType+subjectId]", transactions: "id, assetId, date, importBatchId",
      importBatches: "id, fileHash", snapshots: "id, &date" },
    { investmentAccounts: "id, profileId", instruments: "id, &key", investmentEvents: "id, accountId, instrumentId, date, &[accountId+externalId]" },
    { investmentPrices: "id, instrumentId, date", holdingObservations: "id, accountId, instrumentId, date", portfolioLinks: "id, &assetId, &[accountId+instrumentId]" },
    { cashFlowRecords: "id, date, mode, kind", protectionPolicies: "id, kind, endDate" },
  ];
  it.each([1, 2, 3, 4])("upgrades a real v%i store to v5 while preserving existing rows and indexes", async from => {
    const name = `upgrade-${++n}`;
    const old = new Dexie(name);
    versions.slice(0, from).forEach((stores, index) => old.version(index + 1).stores(stores));
    try {
      await old.open();
      const records = new Map<string, unknown>();
      for (const table of old.tables) {
        const row = { id: "retained", key: "retained", date: "2026-01-01", assetId: "asset",
          accountId: "account", instrumentId: "instrument", externalId: "event",
          version: 2, deletedAt: "2026-02-01T00:00:00.000Z" };
        await table.add(row);
        records.set(table.name, row);
      }
      old.close();
      const current = new WealthDb(name);
      try {
        await current.open();
        expect(current.verno).toBe(5);
        expect(current.tables).toHaveLength(18);
        for (const [table, row] of records) expect(await current.table(table).toArray()).toEqual([row]);
        expect(await current.cashFlowRecords.count()).toBe(from === 4 ? 1 : 0);
        expect(await current.protectionPolicies.count()).toBe(from === 4 ? 1 : 0);
        expect(await current.monthlyObservations.count()).toBe(0);
        expect(current.monthlyObservations.schema.indexes.map(index => index.name)).toEqual(["month", "[month+subjectKey]"]);
        expect(await current.investmentEvents.where("[accountId+externalId]").equals(["account", "event"]).count()).toBe(from >= 2 ? 1 : 0);
      } finally { current.close(); }
    } finally { await old.delete(); }
  });
});

describe("backupNudge", () => {
  const now = new Date("2026-06-01T00:00:00Z");
  it("escalates with age and ignores empty data", () => {
    expect(backupNudge(null, now, 0)).toBe("none");
    expect(backupNudge(null, now, 10)).toBe("strong");
    expect(backupNudge("2026-05-30T00:00:00Z", now, 10)).toBe("none");
    expect(backupNudge("2026-05-10T00:00:00Z", now, 10)).toBe("gentle");
    expect(backupNudge("2026-01-01T00:00:00Z", now, 10)).toBe("strong");
  });
});


it("rejects full-record reviewed writes after replacement reuses the version", async () => {
  const repo = createRepos(db, clock).assets;
  const a = await repo.create({name:"Reviewed",classKey:"cash",currency:"INR",liquidity:"liquid",tags:[]});
  const replacement={...a,name:"Restored at same version"};
  await db.assets.put(replacement);
  await expect(repo.update(a.id,{name:"Wrong"},a)).rejects.toThrow(/changed since review/);
  await expect(repo.remove(a.id,a)).rejects.toThrow(/changed since review/);
  expect(await repo.get(a.id)).toEqual(replacement);
  await repo.remove(a.id,replacement);
  const archived=(await repo.get(a.id))!;
  const different={...archived,name:"Different archived record"};
  await db.assets.put(different);
  await expect(repo.restore(a.id,archived)).rejects.toThrow(/changed since review/);
  expect(await repo.get(a.id)).toEqual(different);
  await repo.restore(a.id,different);
  expect((await repo.get(a.id))?.deletedAt).toBeNull();
});
