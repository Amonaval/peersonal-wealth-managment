import { expect, it } from "vitest";
import { createRepos, seedDefaults, WealthDb } from "@wealth/data";
import { BACKUP_TABLES, paise, type SnapshotScope } from "@wealth/domain";
import { createBackup, inspectBackup, readRestoreBaseline, restoreBackup } from "./backup";
import { sha256Hex, stableStringify } from "./hash";

async function signed(env: Awaited<ReturnType<typeof createBackup>>, tables: Record<string, unknown[]>, schemaVersion = 5) {
  return JSON.stringify({ ...env, schemaVersion, tables, checksum: await sha256Hex(stableStringify(tables)) });
}

it("restores supported v1–v4 envelopes and retains version-specific financial records", async () => {
  const source = new WealthDb("qa03-legacy-source");
  const target = new WealthDb("qa03-legacy-target");
  try {
    await seedDefaults(source);
    const repos = createRepos(source);
    const asset = await repos.assets.create({ name: "Synthetic bank", classKey: "cash", currency: "INR", liquidity: "liquid", tags: [] });
    await repos.valuations.create({ assetId: asset.id, value: paise(1234567), asOf: "2026-03-12", kind: "manual", source: "test" });
    await repos.cashFlowRecords.create({ name: "Test income", amount: paise(234567), mode: "monthly_plan", kind: "income", category: "Test", date: "2026-03-01", essential: false, source: "test" });
    const env = await createBackup(source);
    for (const [version, size] of [[1, 9], [2, 12], [3, 15], [4, 17]] as const) {
      const tables = Object.fromEntries(BACKUP_TABLES.slice(0, size).map(table => [table, env.tables[table]]));
      const result = await restoreBackup(target, await signed(env, tables, version));
      const restored = await createBackup(target);
      expect(result.schemaVersion).toBe(version);
      expect(restored.schemaVersion).toBe(5);
      expect(restored.tables).toEqual(Object.fromEntries(BACKUP_TABLES.map(table => [table, tables[table] ?? []])));
    }
  } finally {
    await source.delete();
    await target.delete();
  }
});

it("round-trips frozen profile shares, explicit zero and revised historical balances, rejecting damaged restores without writes", async () => {
  const source = new WealthDb("qa03-v5-source");
  const target = new WealthDb("qa03-v5-target");
  try {
    await seedDefaults(source);
    const repos = createRepos(source);
    const profile = (await repos.profiles.list())[0]!;
    const asset = await repos.assets.create({ name: "Synthetic bank", classKey: "cash", currency: "INR", liquidity: "liquid", tags: [] });
    await repos.valuations.create({ assetId: asset.id, value: paise(9007199254740991), asOf: "2026-05-01", kind: "manual", source: "test" });
    await repos.cashFlowRecords.create({ name: "Tax — monthly total", amount: paise(0), mode: "actual", kind: "tax", category: "Monthly total", date: "2026-03-01", essential: false, source: "monthly wealth book" });
    const captured: SnapshotScope = {
      accounts: [{ id: asset.id, kind: "asset", name: asset.name, classKey: "cash", value: paise(101), asOf: "2026-03-01" }],
      byClass: { cash: paise(101) }, netWorth: paise(101), totalAssets: paise(101), totalLiabilities: paise(0),
    };
    const share: SnapshotScope = {
      ...captured, accounts: captured.accounts.map(a => ({ ...a, value: paise(51) })),
      byClass: { cash: paise(51) }, netWorth: paise(51), totalAssets: paise(51),
    };
    await repos.snapshots.create({ date: "2026-03-31", byClass: captured.byClass, netWorth: captured.netWorth, totalAssets: captured.totalAssets, totalLiabilities: captured.totalLiabilities, completeness: 1, details: { household: captured, profiles: [{ id: profile.id, name: profile.name, scope: share }] } });
    const category = { month: "2026-03", subjectKey: "category:cash", kind: "category", classKey: "cash", name: "Bank subtotal" } as const;
    const root = await repos.monthlyObservations.create({ ...category, value: paise(150) });
    const tip = await repos.monthlyObservations.create({ ...category, value: paise(0), supersedesId: root.id });
    const env = await createBackup(source);
    const restore = await restoreBackup(target, JSON.stringify(env));
    const before = await createBackup(target);
    expect(before.tables).toEqual(env.tables);
    expect(before.checksum).toEqual(env.checksum);
    expect(restore.counts).toEqual(Object.fromEntries(BACKUP_TABLES.map(table => [table, env.tables[table].length])));

    const baseline = await readRestoreBaseline(target);
    const missingMonth = { ...root, month: undefined };
    const wrongMonth = { ...tip, month: "2026-04" };
    const resame = { ...tip, id: "second-tip" };
    const cycle = { ...root, supersedesId: tip.id };
    const invalid = [
      [missingMonth, tip], [root, wrongMonth], [root, tip, resame], [cycle, tip],
      [tip], [root, root], [root, { ...resame, supersedesId: undefined }],
      [{ ...root, month: "2026-13" }], [{ ...root, value: Number.MAX_SAFE_INTEGER + 1 }],
    ];
    for (const rows of invalid) {
      await expect(restoreBackup(target, await signed(env, { ...env.tables, monthlyObservations: rows }))).rejects.toThrow(/monthly observation|historical|duplicate/i);
      expect(await readRestoreBaseline(target)).toBe(baseline);
    }
    const incomplete: Record<string, unknown[]> = { ...env.tables };
    delete incomplete.monthlyObservations;
    await expect(restoreBackup(target, await signed(env, incomplete))).rejects.toThrow(/missing backup table/i);
    await expect(restoreBackup(target, JSON.stringify({ ...env, checksum: "0".repeat(64) }))).rejects.toThrow(/checksum mismatch/i);
    await expect(restoreBackup(target, "{")).rejects.toThrow(/valid JSON/i);
    expect(await readRestoreBaseline(target)).toBe(baseline);

    // Reject damage visible only during a write, after earlier tables have been replaced.
    const different = await createRepos(target).profiles.create({ name: "Other synthetic person", relation: "other" });
    await expect(restoreBackup(target, JSON.stringify(env), baseline)).rejects.toThrow(/local records changed/i);
    const changedBaseline = await readRestoreBaseline(target);
    const rejectWrite = () => { throw new Error("Synthetic storage failure"); };
    target.monthlyObservations.hook("creating", rejectWrite);
    await expect(restoreBackup(target, JSON.stringify(env))).rejects.toThrow(/synthetic storage failure/i);
    expect(await readRestoreBaseline(target)).toBe(changedBaseline);
    expect(await target.profiles.get(different.id)).toEqual(different);
    target.monthlyObservations.hook("creating").unsubscribe(rejectWrite);

    // The historical graph accepts backups in any table row order.
    const reversed = await inspectBackup(await signed(env, { ...env.tables, monthlyObservations: [tip, root] }));
    expect(reversed.summary.counts.monthlyObservations).toBe(2);
  } finally {
    await source.delete();
    await target.delete();
  }
});


it("rejects aggregate overflow in current and historical balances before restore", async () => {
  const source = new WealthDb("sec01a-overflow-source");
  const target = new WealthDb("sec01a-overflow-target");
  try {
    await seedDefaults(source);
    await seedDefaults(target);
    const repos = createRepos(source);
    const a = await repos.assets.create({ name: "Large", classKey: "cash", currency: "INR", liquidity: "liquid", tags: [] });
    const b = await repos.assets.create({ name: "Small", classKey: "cash", currency: "INR", liquidity: "liquid", tags: [] });
    await repos.valuations.create({ assetId: a.id, value: paise(Number.MAX_SAFE_INTEGER), asOf: "2020-01-01", kind: "manual", source: "test" });
    const env = await createBackup(source);
    await restoreBackup(target, JSON.stringify(env));
    const before = await readRestoreBaseline(target);
    await repos.valuations.create({ assetId: b.id, value: paise(1), asOf: "2020-01-01", kind: "manual", source: "test" });
    await expect(restoreBackup(target, JSON.stringify(await createBackup(source)), before)).rejects.toThrow(/supported amount range/);
    expect(await readRestoreBaseline(target)).toBe(before);
    const meta = { version: 1, createdAt: "2020-01-01T00:00:00Z", updatedAt: "2020-01-01T00:00:00Z", deletedAt: null };
    const rows = [
      { ...meta, id: "cash", month: "2020-01", subjectKey: "category:cash", name: "Cash", kind: "category", classKey: "cash", value: Number.MAX_SAFE_INTEGER },
      { ...meta, id: "fd", month: "2020-01", subjectKey: "category:fixed_deposit", name: "FD", kind: "category", classKey: "fixed_deposit", value: 1 },
    ];
    await expect(restoreBackup(target, await signed(env, { ...env.tables, monthlyObservations: rows }), before)).rejects.toThrow(/historical wealth/);
    expect(await readRestoreBaseline(target)).toBe(before);
  } finally {
    await source.delete();
    await target.delete();
  }
});

it("rejects reviewed stale archive and restore versions without changing the record", async () => {
  const db = new WealthDb("sec01a-stale-archive");
  try {
    await seedDefaults(db);
    const repo = createRepos(db).assets;
    const original = await repo.create({ name: "Original", classKey: "cash", currency: "INR", liquidity: "liquid", tags: [] });
    const edited = await repo.update(original.id, { name: "Edited" }, original.version);
    await expect(repo.remove(original.id, original.version)).rejects.toThrow(/version conflict/i);
    expect(await repo.get(original.id)).toEqual(edited);
    await repo.remove(edited.id, edited.version);
    const archived = (await repo.get(edited.id))!;
    await expect(repo.restore(edited.id, edited.version)).rejects.toThrow(/version conflict/i);
    expect(await repo.get(edited.id)).toEqual(archived);
    await repo.restore(archived.id, archived.version);
    expect((await repo.get(archived.id))?.deletedAt).toBeNull();
  } finally { await db.delete(); }
});
