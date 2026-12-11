import ExcelJS from "exceljs";
import { expect, it } from "vitest";
import { createRepos, seedDefaults, Repo, WealthDb } from "@wealth/data";
import { BACKUP_TABLES, paise, UNIT_SCALE } from "@wealth/domain";
import { createBackup, readRestoreBaseline, restoreBackup } from "./backup";
import { EXCEL_TEMPLATE_VERSION, exportExcel, previewExcelTransfer } from "./excel";
import { addWorkspaceSheet } from "./workspace-sheet";
import { loadWorkbook } from "./workbook";

async function populate(db: WealthDb) {
  const date = "2026-04-02";
  await seedDefaults(db);
  const repos = createRepos(db);
  const profile = (await repos.profiles.list())[0]!;
  const peer = await repos.profiles.create({ name: "Synthetic partner", relation: "spouse" });
  const asset = await repos.assets.create({
    name: "Synthetic investment", classKey: "equity", currency: "INR", liquidity: "liquid",
    tags: ["fixture"], notes: "₹🪙 & <test>\r\n".repeat(2500),
  });
  const loan = await repos.liabilities.create({ name: "Synthetic loan", kind: "other", outstanding: paise(28), asOf: date, source: "test" });
  const mark = await repos.valuations.create({ assetId: asset.id, value: paise(30019), asOf: date, kind: "manual", source: "test" });
  await repos.valuations.remove(mark.id);
  await repos.ownerships.create({ subjectType: "asset", subjectId: asset.id, profileId: peer.id, legalBps: 10000, economicBps: 10000, taxBps: 10000 });
  const batch = await new Repo(db.importBatches).create({ adapter: "synthetic", adapterVersion: "1", fileName: "synthetic.csv", fileHash: "test", rowCount: 1, acceptedCount: 1, rejectedCount: 0, log: [] });
  await repos.transactions.create({ assetId: asset.id, type: "buy", amount: paise(-30000), date, importBatchId: batch.id, source: "test" });
  const account = await new Repo(db.investmentAccounts).create({ name: "Synthetic account", profileId: profile.id, provider: "Test", kind: "demat" });
  const instrument = await new Repo(db.instruments).create({ key: "test-equity", name: "Synthetic equity", kind: "equity" });
  const position = { accountId: account.id, instrumentId: instrument.id };
  await new Repo(db.investmentEvents).create({ ...position, date, kind: "buy", gross: paise(30000), charges: paise(19), externalId: "event-1", source: "test", sequence: 1, units: UNIT_SCALE });
  await new Repo(db.investmentPrices).create({ instrumentId: instrument.id, date, price: paise(33010), source: "test" });
  await new Repo(db.holdingObservations).create({ ...position, date, units: UNIT_SCALE, source: "test" });
  await new Repo(db.portfolioLinks).create({ ...position, assetId: asset.id });
  const flow = { amount: paise(64111), date, category: "Monthly total", essential: false, source: "monthly wealth book" } as const;
  await repos.cashFlowRecords.create({ ...flow, name: "Synthetic income", mode: "actual", kind: "income" });
  await repos.cashFlowRecords.create({ ...flow, name: "Budget", mode: "monthly_plan", kind: "income" });
  await repos.protectionPolicies.create({ name: "Synthetic health", kind: "health", provider: "Test", cover: paise(501100), annualPremium: paise(2300), startDate: date, endDate: "2027-04-02", insured: "Synthetic partner", notes: "" });
  const balance = { name: "Synthetic equity", subjectKey: "asset:" + asset.id, classKey: "equity", kind: "asset" } as const;
  const root = await repos.monthlyObservations.create({ ...balance, month: "2026-03", value: paise(50013) });
  await repos.monthlyObservations.create({ ...balance, month: "2026-03", value: paise(0), supersedesId: root.id });
  await repos.monthlyObservations.create({ ...balance, value: paise(51001) });
  await repos.monthlyObservations.create({ ...balance, value: paise(50101) });
  const holding = { id: asset.id, kind: "asset", name: asset.name, classKey: "equity", value: paise(33010), asOf: date } as const;
  const debt = { id: loan.id, kind: "liability", name: loan.name, value: loan.outstanding, asOf: date } as const;
  const household = { accounts: [holding, debt], totalAssets: paise(33010), totalLiabilities: loan.outstanding, netWorth: paise(32982), byClass: { equity: paise(33010) } };
  const owned = { accounts: [holding], totalAssets: holding.value, totalLiabilities: paise(0), netWorth: holding.value, byClass: household.byClass };
  await repos.snapshots.create({ date, byClass: household.byClass, netWorth: household.netWorth, totalAssets: household.totalAssets, totalLiabilities: household.totalLiabilities, completeness: 1, details: { household, profiles: [{ id: peer.id, name: peer.name, scope: owned }] } });
}

it("copies every populated table exactly by Excel, including dated and undated history", async () => {
  const source = new WealthDb("excel-transfer-source");
  const target = new WealthDb("excel-transfer-target");
  try {
    await populate(source);
    await seedDefaults(target);
    const repos = createRepos(target);
    await repos.liabilities.create({ name: "Only on target", kind: "other", outstanding: paise(91), asOf: "2026-04-02", source: "test" });
    const original = await createBackup(source);
    expect(BACKUP_TABLES.every(table => original.tables[table].length > 0)).toBe(true);
    const bytes = await exportExcel(source);
    const workbook = await loadWorkbook(bytes);
    expect(workbook.getWorksheet("Workspace data")!.rowCount).toBeGreaterThan(2);
    expect(workbook.getWorksheet("Workspace data")!.state).toBe("veryHidden");
    const preview = await previewExcelTransfer(target, bytes);
    if (preview.kind !== "workspace") throw new Error("Expected complete workbook restore");
    expect(preview.summary.counts).toEqual(Object.fromEntries(BACKUP_TABLES.map(table => [table, original.tables[table].length])));
    expect(preview.summary.undatedMonthlyObservations).toBe(2);
    expect(await target.liabilities.count()).toBe(1);
    expect((await target.liabilities.toArray())[0]?.name).toBe("Only on target");

    const stale = await readRestoreBaseline(target);
    await repos.profiles.create({ name: "Concurrent edit", relation: "other" });
    const current = await readRestoreBaseline(target);
    await expect(restoreBackup(target, preview.json, stale)).rejects.toThrow(/changed during restore review/);
    expect(await readRestoreBaseline(target)).toBe(current);

    await restoreBackup(target, preview.json, current);
    const restored = await createBackup(target);
    expect(restored.tables).toEqual(original.tables);
    expect(restored.checksum).toBe(original.checksum);
  } finally {
    await source.delete();
    await target.delete();
  }
});

it("distinguishes legacy registry workbooks and rejects missing or modified full workspace data", async () => {
  const db = new WealthDb("excel-transfer-validation");
  try {
    await seedDefaults(db);
    const original = await createBackup(db);
    const workbook = new ExcelJS.Workbook();
    const readme = workbook.addWorksheet("README");
    readme.addRow(["templateVersion", 1]);
    workbook.addWorksheet("Profiles").addRows([["name", "relation"], ["Synthetic profile", "other"]]);
    const bytes = async () => new Uint8Array(await workbook.xlsx.writeBuffer());
    const old = await previewExcelTransfer(db, await bytes());
    expect(old).toMatchObject({ kind: "registry", preview: { counts: { new: 1 } } });

    readme.getCell("B1").value = EXCEL_TEMPLATE_VERSION;
    await expect(previewExcelTransfer(db, await bytes())).rejects.toThrow(/missing its complete workspace data/);

    const changed = { ...original, tables: { ...original.tables, profiles: [{ id: "changed", name: "Changed without updating checksum" }] } };
    addWorkspaceSheet(workbook, JSON.stringify(changed));
    await expect(previewExcelTransfer(db, await bytes())).rejects.toThrow(/checksum mismatch/i);
    workbook.getWorksheet("Workspace data")!.getCell("A2").value = 3;
    await expect(previewExcelTransfer(db, await bytes())).rejects.toThrow(/workspace data is damaged/);
    expect((await createBackup(db)).tables).toEqual(original.tables);
  } finally {
    await db.delete();
  }
});
