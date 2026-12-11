import { expect, it } from "vitest";
import ExcelJS from "exceljs";
import JSZip from "jszip";
import { createRepos, seedDefaults, WealthDb } from "@wealth/data";
import { paise } from "@wealth/domain";
import { applyImport, createBackup, exportExcel, inspectBackup, previewCsvImport, previewExcelImport, readExcel,
  readRestoreBaseline, restoreBackup, sha256Hex, stableStringify } from "./index";
import { loadWorkbook } from "./workbook";

let databases = 0;
async function testDatabase() {
  const db = new WealthDb(`qa02-${++databases}`);
  await seedDefaults(db);
  return db;
}

it("rejects all invalid registry rows and references before replacing an existing database", async () => {
  const db = await testDatabase();
  try {
    const repos = createRepos(db);
    const asset = await repos.assets.create({ name: "Synthetic cash", classKey: "cash", currency: "INR", liquidity: "liquid", tags: [] });
    const valuation = await repos.valuations.create({ assetId: asset.id, value: paise(12345), asOf: "2026-01-01", kind: "manual", source: "Synthetic" });
    const valid = await createBackup(db);
    for (const patch of [
      { assets: [{ ...asset, tags: "not an array" }] },
      { valuations: [{ ...valuation, value: -12345 }] },
      { valuations: [{ ...valuation, assetId: "missing" }] },
      { valuations: [{ ...valuation, asOf: "2026-02-30" }] },
      { snapshots: [{ ...asset, date: "2026-01-01", netWorth: 50, totalAssets: 100, totalLiabilities: 25, byClass: { cash: 100 }, completeness: 1 }] },
    ]) {
      const tables = { ...valid.tables, ...patch };
      const candidate = JSON.stringify({ ...valid, tables, checksum: await sha256Hex(stableStringify(tables)) });
      await expect(restoreBackup(db, candidate)).rejects.toMatchObject({ code: "invalid_format" });
      expect((await createBackup(db)).tables).toEqual(valid.tables);
    }
    const baseline = await readRestoreBaseline(db);
    await repos.assets.update(asset.id, { name: "Intervening edit" }, asset.version);
    await expect(restoreBackup(db, JSON.stringify(valid), baseline)).rejects.toThrow(/changed during restore review/);
    expect((await repos.assets.get(asset.id))?.name).toBe("Intervening edit");
    await restoreBackup(db, JSON.stringify(valid), await readRestoreBaseline(db));
    expect((await createBackup(db)).tables).toEqual(valid.tables);
  } finally { await db.delete(); }
});

it("migrates schema v2 without losing its ledger or the original checksum evidence", async () => {
  const db = await testDatabase();
  try {
    const profile = (await db.profiles.toArray())[0]!;
    const metadata = { id: "synthetic", version: 1, createdAt: "2026-01-01", updatedAt: "2026-01-01", deletedAt: null };
    const valid = await createBackup(db);
    const tables = Object.fromEntries(Object.entries(valid.tables).slice(0, 12));
    tables.investmentAccounts = [{ ...metadata, profileId: profile.id, name: "Demo", provider: "Demo", kind: "demat" }];
    tables.instruments = [{ ...metadata, key: "DEMO", name: "Demo", kind: "equity" }];
    tables.investmentEvents = [{ ...metadata, accountId: metadata.id, instrumentId: metadata.id, date: "2026-01-01",
      externalId: "buy-1", kind: "buy", units: 1000000, gross: 200, charges: 1, sequence: 1, source: "Synthetic" }];
    const json = JSON.stringify({ ...valid, schemaVersion: 2, tables, checksum: await sha256Hex(stableStringify(tables)) });
    expect((await inspectBackup(json)).summary.schemaVersion).toBe(2);
    await restoreBackup(db, json);
    expect(await db.investmentEvents.toArray()).toEqual(tables.investmentEvents);
    expect(await db.protectionPolicies.count()).toBe(0);
    expect(await db.portfolioLinks.count()).toBe(0);
  } finally { await db.delete(); }
});

it("preserves omitted optional fields and keeps numeric-looking text distinct", async () => {
  const db = await testDatabase();
  try {
    const a = await createRepos(db).assets.create({
      name: "001", classKey: "cash", currency: "INR", liquidity: "liquid",
      tags: ["retained"], notes: "Retained note", acquisitionCost: paise(1),
    });
    const preview = await previewCsvImport(db, "Assets", `id,version,name\n${a.id},1,1`);
    expect(preview.outcomes[0]?.status).toBe("changed");
    await applyImport(db, preview, "synthetic.csv");
    const after = await db.assets.get(a.id);
    expect(after).toMatchObject({ name: "1", tags: a.tags, notes: a.notes, acquisitionCost: a.acquisitionCost });
    await expect(previewCsvImport(db, "Assets", "name,name\nX,Y")).rejects.toThrow(/duplicate CSV headers/);
  } finally { await db.delete(); }
});

it("checks headers, dates and blank row provenance without converting exported text into formulas", async () => {
  const db = await testDatabase();
  try {
    const repos = createRepos(db);
    const asset = await repos.assets.create({
      name: "=1+1", classKey: "cash", currency: "INR", liquidity: "liquid", tags: [],
    });
    const exported = await loadWorkbook(await exportExcel(db));
    expect(exported.getWorksheet("Assets")?.getCell("C2").type).toBe(ExcelJS.ValueType.String);
    expect(exported.getWorksheet("Assets")?.getCell("C2").value).toBe(asset.name);
    const external = new ExcelJS.Workbook();
    external.addWorksheet("README").addRow(["templateVersion", 1]);
    const liabilities = external.addWorksheet("Liabilities");
    liabilities.addRow(["name", "kind", "outstanding", "asOf"]);
    const bytes = async () => new Uint8Array(await external.xlsx.writeBuffer());
    await expect(readExcel(await bytes())).rejects.toThrow(/Missing headers.*source/);
    liabilities.getCell("E1").value = "asOf";
    await expect(readExcel(await bytes())).rejects.toThrow(/duplicate headers/);
    liabilities.getCell("E1").value = "source";
    liabilities.getRow(6).values = ["Demo debt", "other", 10.24, new Date("2026-01-01"), "Fixture"];
    liabilities.getCell("C6").numFmt = "0.00";
    const result = await previewExcelImport(db, await bytes());
    expect(result.outcomes).toMatchObject([{ rowNumber: 6, status: "new", fields: { outstanding: 1024, asOf: "2026-01-01" } }]);
    liabilities.getCell("C6").value = { formula: "5+5", result: 10 };
    await expect(readExcel(await bytes())).rejects.toThrow(/plain values/);
    await expect(readExcel(Uint8Array.of(1, 2, 3))).rejects.toThrow(/XLSX archive/);
  } finally { await db.delete(); }
});

it("refuses a compressed workbook part beyond the expanded size budget", async () => {
  const zip = new JSZip();
  zip.file("synthetic.bin", new Uint8Array(25 * 1024 * 1024));
  const compressed = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
  expect(compressed.length).toBeLessThan(100_000);
  await expect(loadWorkbook(compressed)).rejects.toThrow(/expanded archive size/);
});

it("rejects a registry preview when a restore reused its record version", async () => {
  const db = await testDatabase();
  try {
    const repo = createRepos(db).assets;
    const asset = await repo.create({ name: "Review", classKey: "cash", currency: "INR", liquidity: "liquid", tags: [] });
    const preview = await previewCsvImport(db, "Assets", `id,version,name\n${asset.id},1,Preview edit`);
    const backup = await createBackup(db);
    const tables = { ...backup.tables, assets: [{ ...asset, name: "Restored state at the same version" }] };
    await restoreBackup(db, JSON.stringify({ ...backup, tables, checksum: await sha256Hex(stableStringify(tables)) }));
    await expect(applyImport(db, preview, "outdated.csv")).rejects.toThrow(/preview is stale/);
    expect(await repo.get(asset.id)).toMatchObject({ version: 1, name: "Restored state at the same version" });
    expect(await db.importBatches.count()).toBe(0);
  } finally { await db.delete(); }
});


it("rolls back registry import and batch metadata when combined debt overflows", async () => {
  const db = await testDatabase();
  try {
    const repos = createRepos(db);
    await repos.liabilities.create({ name: "Maximum debt", kind: "other", outstanding: paise(Number.MAX_SAFE_INTEGER), asOf: "2020-01-01", source: "test" });
    const before = await readRestoreBaseline(db);
    const preview = await previewCsvImport(db, "Liabilities", "name,kind,outstanding,asOf,source\nExtra debt,other,0.01,2020-01-01,test");
    expect(preview.counts.new).toBe(1);
    await expect(applyImport(db, preview, "overflow.csv")).rejects.toThrow(/supported amount range/);
    expect(await readRestoreBaseline(db)).toBe(before);
  } finally { await db.delete(); }
});
