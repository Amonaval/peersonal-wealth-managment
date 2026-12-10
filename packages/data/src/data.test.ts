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
  it("preserves data when a later version adds a table/index", async () => {
    const name = `upgrade-${++n}`;
    const v1 = new WealthDb(name);
    await v1.open();
    await seedDefaults(v1, clock);
    const before = await v1.assetClasses.count();
    v1.close();

    class V2 extends Dexie {
      constructor() {
        super(name);
        this.version(1).stores({ assetClasses: "id, &key, parentKey" });
        this.version(2).stores({ assetClasses: "id, &key, parentKey", notes: "id" }).upgrade(async (tx) => {
          await tx.table("assetClasses").toCollection().modify({ migrated: true });
        });
      }
    }
    const v2 = new V2();
    await v2.open();
    const rows = await v2.table("assetClasses").toArray();
    expect(rows).toHaveLength(before);
    expect(rows.every((r) => r.migrated === true)).toBe(true);
    v2.close();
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
