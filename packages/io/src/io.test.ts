import { beforeEach, describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { paise } from "@wealth/domain";
import { WealthDb, createRepos, seedDefaults, type Clock } from "@wealth/data";
import { BackupError, applyImport, createBackup, csvToObjects, exportExcel, inspectBackup, parseCsv, previewCsvImport, previewExcelImport, restoreBackup, toCsv } from "./index";

let n = 0;
const t = { v: Date.parse("2026-04-01T00:00:00Z") };
const clock: Clock = { now: () => new Date((t.v += 1000)) };

async function freshDb(): Promise<WealthDb> {
  const db = new WealthDb(`io-${++n}`);
  await db.open();
  return db;
}

async function populate(db: WealthDb) {
  await seedDefaults(db, clock);
  const r = createRepos(db, clock);
  const me = (await r.profiles.list())[0]!;
  const a1 = await r.assets.create({ name: "Infosys, 900 sh", classKey: "equity", currency: "INR", liquidity: "liquid", acquisitionDate: "2025-04-04", acquisitionCost: paise(59_400_000), tags: ["core", "it"], notes: 'Has "quotes", commas' });
  const a2 = await r.assets.create({ name: "Flat", classKey: "real_estate.residential", currency: "INR", liquidity: "illiquid", tags: [] });
  const dead = await r.assets.create({ name: "Sold car", classKey: "other", currency: "INR", liquidity: "semi_liquid", tags: [] });
  await r.assets.remove(dead.id);
  await r.valuations.create({ assetId: a1.id, value: paise(61_234_567), asOf: "2026-03-31", kind: "market", source: "user" });
  await r.valuations.create({ assetId: a2.id, value: paise(850_000_000), asOf: "2026-03-01", kind: "estimated", source: "broker quote" });
  await r.liabilities.create({ name: "Home loan", kind: "home_loan", outstanding: paise(400_000_000), asOf: "2026-03-31", annualRatePct: 8.5, source: "bank statement" });
  await r.ownerships.create({ subjectType: "asset", subjectId: a2.id, profileId: me.id, legalBps: 10000, economicBps: 10000, taxBps: 10000 });
  return { a1, a2, me };
}

async function dump(db: WealthDb) {
  const out: Record<string, unknown[]> = {};
  for (const tname of ["profiles", "assetClasses", "assets", "valuations", "liabilities", "ownerships", "transactions", "importBatches", "snapshots"]) {
    out[tname] = (await db.table(tname).toArray()).sort((a, b) => String(a.id).localeCompare(String(b.id)));
  }
  return out;
}

describe("JSON backup/restore", () => {
  let db: WealthDb;
  beforeEach(async () => {
    db = await freshDb();
    await populate(db);
  });

  it("round-trips losslessly (including tombstones) into an empty database", async () => {
    const env = await createBackup(db, new Date("2026-04-02T00:00:00Z"));
    const target = await freshDb();
    const summary = await restoreBackup(target, JSON.stringify(env));
    expect(summary.counts.assets).toBe(3);
    expect(await dump(target)).toEqual(await dump(db));
  });

  it("restore replaces existing data", async () => {
    const env = await createBackup(db);
    const other = await freshDb();
    await seedDefaults(other, clock);
    await createRepos(other, clock).assets.create({ name: "junk", classKey: "cash", currency: "INR", liquidity: "liquid", tags: [] });
    await restoreBackup(other, JSON.stringify(env));
    expect(await dump(other)).toEqual(await dump(db));
  });

  it("rejects tampering, non-backups and newer versions BEFORE writing anything", async () => {
    const env = await createBackup(db);
    const tampered = JSON.parse(JSON.stringify(env));
    tampered.tables.assets[0].name = "HACKED";
    await expect(inspectBackup(JSON.stringify(tampered))).rejects.toMatchObject({ code: "checksum_mismatch" });
    await expect(inspectBackup("not json")).rejects.toBeInstanceOf(BackupError);
    await expect(inspectBackup(JSON.stringify({ hello: 1 }))).rejects.toMatchObject({ code: "invalid_format" });
    await expect(inspectBackup(JSON.stringify({ ...env, schemaVersion: 99 }))).rejects.toMatchObject({ code: "newer_version" });
    const target = await freshDb();
    await expect(restoreBackup(target, JSON.stringify(tampered))).rejects.toBeInstanceOf(BackupError);
    expect(await target.assets.count()).toBe(0);
  });

  it("is deterministic: same data → same checksum", async () => {
    const a = await createBackup(db, new Date("2026-01-01T00:00:00Z"));
    const b = await createBackup(db, new Date("2027-01-01T00:00:00Z"));
    expect(a.checksum).toBe(b.checksum);
  });
});

describe("Excel export/import", () => {
  it("exports old observations with missing months for review without moving or suppressing dated rows", async () => {
    const db = await freshDb();
    try {
      const meta = { version: 1, createdAt: "2026-04-02T00:00:00.000Z", updatedAt: "2026-04-02T00:00:00.000Z", deletedAt: null };
      const entry = { ...meta, name: "Synthetic bank", subjectKey: "category:cash", classKey: "cash", kind: "category" };
      await db.table("monthlyObservations").bulkAdd([
        { ...entry, id: "a-dated", month: "2026-02", value: 10025 },
        { ...entry, id: "b-dated", month: "2026-03", value: 30075 },
        { ...entry, id: "c-undated", value: 250005, supersedesId: "a-dated" },
        { ...entry, id: "d-invalid", month: "2026-13", value: 0 },
      ]);
      await db.table("snapshots").bulkAdd([
        { ...meta, id: "snapshot-known", date: "2026-03-31", totalAssets: 500, totalLiabilities: 0, netWorth: 500 },
        { ...meta, id: "snapshot-undated", totalAssets: 600, totalLiabilities: 100, netWorth: 500 },
      ]);
      const expense = { ...meta, name: "Synthetic expense", kind: "expense", mode: "actual", amount: 79 };
      await db.table("cashFlowRecords").bulkAdd([
        { ...expense, id: "cash-flow-known", date: "2026-03-01" },
        { ...expense, id: "cash-flow-undated" },
      ]);
      const before = await createBackup(db);
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(await exportExcel(db) as unknown as ExcelJS.Buffer);
      const balances = workbook.getWorksheet("Monthly balances")!;
      expect(balances.rowCount).toBe(3);
      expect(balances.getCell("A2").value).toBe("2026-02");
      expect(balances.getCell("E2").value).toBe(100.25);
      expect(balances.getCell("A3").value).toBe("2026-03");
      expect(workbook.getWorksheet("Wealth snapshots")?.getCell("A2").value).toBe("2026-03-31");
      expect(workbook.getWorksheet("Actual cash flow")?.getCell("B2").value).toBe("2026-03-01");

      const review = workbook.getWorksheet("Rows to review")!;
      const rows = Array.from({ length: review.rowCount - 1 }, (_, i) => review.getRow(i + 2));
      expect(rows.map(row => row.getCell(2).value)).toEqual(["c-undated", "d-invalid", "snapshot-undated", "cash-flow-undated"]);
      expect(rows[0]?.getCell(5).value).toBeNull();
      expect(rows[0]?.getCell(6).value).toBe("Missing or invalid reporting month");
      expect(rows[0]?.getCell(7).value).toBe(2500.05);
      expect(rows[0]?.getCell(8).value).toBe(meta.createdAt);
      expect(rows[1]?.getCell(5).value).toBe("2026-13");
      expect(rows[1]?.getCell(7).value).toBe(0);
      expect((await createBackup(db)).tables).toEqual(before.tables);
    } finally {
      await db.delete();
    }
  });

  it("reuses matching built-in keys in a seeded workspace and keeps monthly reports separate from registry import", async () => {
    const db = await freshDb();
    const target = await freshDb();
    try {
      const { a1 } = await populate(db);
      await seedDefaults(target, clock);
      const classes = await target.assetClasses.toArray();
      const repos = createRepos(db, clock);
      const report = { month: "2026-03", subjectKey: "asset:" + a1.id, name: a1.name, kind: "asset", classKey: "equity" } as const;
      const root = await repos.monthlyObservations.create({ ...report, value: paise(1025) });
      await repos.monthlyObservations.create({ ...report, value: paise(0), supersedesId: root.id });
      await repos.cashFlowRecords.create({ name: "Synthetic expenses", kind: "expense", category: "Monthly total", date: "2026-03-01", mode: "actual", amount: paise(50125), essential: false, source: "monthly wealth book" });
      await repos.cashFlowRecords.create({ name: "Synthetic budget", kind: "income", category: "Salary", date: "2026-03-01", mode: "monthly_plan", amount: paise(200000), essential: false, source: "test" });
      await repos.snapshots.create({ date: "2026-03-31", totalAssets: paise(12050), totalLiabilities: paise(5123), netWorth: paise(6927), byClass: { equity: paise(12050) }, completeness: 1 });
      const bytes = await exportExcel(db);
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(bytes as unknown as ExcelJS.Buffer);
      const balances = workbook.getWorksheet("Monthly balances")!;
      expect(balances.rowCount).toBe(2);
      expect(balances.getCell("A2").value).toBe("2026-03");
      expect(balances.getCell("E2").value).toBe(0);
      expect(workbook.getWorksheet("Actual cash flow")?.rowCount).toBe(2);
      expect(workbook.getWorksheet("Actual cash flow")?.getCell("F2").value).toBe(501.25);
      expect(workbook.getWorksheet("Wealth snapshots")?.getCell("D2").value).toBe(69.27);
      expect(workbook.getWorksheet("Rows to review")).toBeUndefined();
      const preview = await previewExcelImport(target, bytes);
      expect(preview.counts.invalid + preview.counts.conflict).toBe(0);
      expect(preview.outcomes.filter(row => row.sheet === "AssetClasses").map(row => row.status)).toEqual(classes.map(() => "unchanged"));
      await applyImport(target, preview, "synthetic.xlsx", clock);
      expect(await target.assetClasses.toArray()).toEqual(classes);
      expect((await target.assets.get(a1.id))?.classKey).toBe("equity");
      expect(await target.monthlyObservations.count()).toBe(0);
      expect(await target.cashFlowRecords.count()).toBe(0);
      expect(await target.snapshots.count()).toBe(0);
    } finally {
      await db.delete();
      await target.delete();
    }
  });

  it("previews category collisions and rolls back if a category key is claimed after preview", async () => {
    const db = await freshDb();
    try {
      await seedDefaults(db, clock);
      const header = ["id", "name", "key", "valuationMethod", "countsTowardsNetWorth", "builtIn"];
      const cash = (await db.assetClasses.where("key").equals("cash").first())!;
      const alias = await previewCsvImport(db, "AssetClasses", toCsv([
        header, ["foreign-id", cash.name, cash.key, cash.valuationMethod, "Y", "Y"],
      ]));
      expect(alias.outcomes[0]).toMatchObject({ status: "unchanged", id: cash.id });
      await createRepos(db, clock).assetClasses.update(cash.id, { name: "Renamed locally" }, cash.version);
      await expect(applyImport(db, alias, "stale.csv", clock)).rejects.toThrow(/preview is stale/);
      expect(await db.importBatches.count()).toBe(0);

      const rows = toCsv([header, ["foreign-id", "Changed definition", "cash", "manual", "Y", "Y"]]);
      const conflict = await previewCsvImport(db, "AssetClasses", rows);
      expect(conflict.outcomes[0]).toMatchObject({ status: "invalid", message: expect.stringContaining("already exists") });
      const duplicate = await previewCsvImport(db, "AssetClasses", toCsv([
        header, ["", "Synthetic class", "synthetic", "manual", "Y", ""], ["", "Duplicate key", "synthetic", "manual", "Y", ""],
      ]));
      expect(duplicate.outcomes.map(row => row.status)).toEqual(["new", "invalid"]);
      await createRepos(db, clock).assetClasses.create({ name: "Existing category", key: "synthetic", valuationMethod: "manual", countsTowardsNetWorth: true, builtIn: false });
      const before = await dump(db);
      await expect(applyImport(db, duplicate, "synthetic.csv", clock)).rejects.toThrow(/changed after preview/);
      expect(await dump(db)).toEqual(before);
    } finally {
      await db.delete();
    }
  });

  it("round-trip: export → import into the same DB is a complete no-op (idempotent)", async () => {
    const db = await freshDb();
    await populate(db);
    const bytes = await exportExcel(db);
    const preview = await previewExcelImport(db, bytes);
    expect(preview.counts).toEqual({ new: 0, changed: 0, unchanged: preview.outcomes.length, conflict: 0, invalid: 0 });
    expect(preview.outcomes.length).toBeGreaterThan(30);
  });

  it("round-trip into an empty DB reproduces every business field", async () => {
    const db = await freshDb();
    const { a1 } = await populate(db);
    const bytes = await exportExcel(db);
    const target = await freshDb();
    const preview = await previewExcelImport(target, bytes);
    expect(preview.counts.invalid).toBe(0);
    const res = await applyImport(target, preview, "x.xlsx", clock);
    expect(res.created).toBe(preview.outcomes.length);
    // Excel is not lossless: undefined and null are equivalent "empty" cells; timestamps/versions are regenerated;
    // tombstones are compared by presence only.
    const canon = (rows: Record<string, unknown>[]) =>
      rows
        .map((r) => {
          const { createdAt: _c, updatedAt: _u, version: _v, deletedAt, ...rest } = r;
          const kept = Object.entries(rest).filter(([, v]) => v !== null && v !== undefined);
          return { ...Object.fromEntries(kept), deleted: !!deletedAt } as unknown as Record<string, unknown> & { id: string };
        })
        .sort((x, y) => x.id.localeCompare(y.id));
    for (const tname of ["profiles", "assetClasses", "assets", "valuations", "liabilities", "ownerships"]) {
      expect(canon(await target.table(tname).toArray())).toEqual(canon(await db.table(tname).toArray()));
    }
    expect((await target.assets.get(a1.id))?.notes).toBe('Has "quotes", commas');
    // second import of the same file: everything unchanged
    const again = await previewExcelImport(target, bytes);
    expect(again.counts.new + again.counts.changed + again.counts.conflict + again.counts.invalid).toBe(0);
  });

  it("detects edits (changed), stale versions (conflict), invalid rows and new rows", async () => {
    const db = await freshDb();
    const { a1 } = await populate(db);
    // Build edited sheet rows via CSV path: Assets sheet only
    const csv = toCsv([
      ["id", "version", "name", "classKey", "liquidity", "acquisitionDate", "acquisitionCost", "taxClass", "tags", "notes", "deleted"],
      [a1.id, "1", "Infosys (renamed)", "equity", "liquid", "2025-04-04", "594000", "", "core;it", 'Has "quotes", commas', ""],
      ["", "", "New gold coin", "gold.coins_bars", "liquid", "", "", "", "", "", ""],
      ["", "", "Bad class", "does.not.exist", "liquid", "", "", "", "", "", ""],
      ["", "", "Bad amount", "cash", "liquid", "", "12.345", "", "", "", ""],
    ]);
    const preview = await previewCsvImport(db, "Assets", csv);
    const by = (name: string) => preview.outcomes.find((o) => o.fields?.name === name || o.message?.includes(name) || o.rowNumber === 0);
    expect(preview.outcomes.map((o) => o.status)).toEqual(["changed", "new", "invalid", "invalid"]);
    expect(preview.outcomes[2]!.message).toMatch(/classKey/);
    expect(preview.outcomes[3]!.message).toMatch(/max 2 decimals/);
    void by;
    const res = await applyImport(db, preview, "assets.csv", clock);
    expect(res).toMatchObject({ created: 1, updated: 1, skipped: 2 });
    expect((await db.assets.get(a1.id))?.name).toBe("Infosys (renamed)");
    expect((await db.assets.get(a1.id))?.version).toBe(2);
    // same edit again with the old version → conflict, not applied
    const stale = await previewCsvImport(db, "Assets", toCsv([
      ["id", "version", "name", "classKey", "liquidity"],
      [a1.id, "1", "Stale edit", "equity", "liquid"],
    ]));
    expect(stale.outcomes[0]!.status).toBe("conflict");
    const batches = await db.importBatches.toArray();
    expect(batches[0]!.log.length).toBe(2);
  });

  it("rejects non-Wealth-OS workbooks", async () => {
    const db = await freshDb();
    const ExcelJS = (await import("exceljs")).default;
    const wb = new ExcelJS.Workbook();
    wb.addWorksheet("Sheet1").addRow(["hi"]);
    const bytes = new Uint8Array((await wb.xlsx.writeBuffer()) as ArrayBuffer);
    await expect(previewExcelImport(db, bytes)).rejects.toThrow(/README/);
  });
});

describe("CSV", () => {
  it("parses quotes, embedded newlines, CRLF, BOM", () => {
    const rows = parseCsv('﻿a,b\r\n"x,1","he said ""hi"""\r\n"multi\nline",z');
    expect(rows).toEqual([["a", "b"], ["x,1", 'he said "hi"'], ["multi\nline", "z"]]);
  });
  it("serialise → parse is identity", () => {
    const data = [["a", "b"], ["1,2", 'q"uote'], ["line\nbreak", ""]];
    expect(parseCsv(toCsv(data))).toEqual(data);
  });
  it("applies column mapping", () => {
    expect(csvToObjects([["Stock", "Qty"], ["INFY", "900"]], { Stock: "name" })).toEqual([{ name: "INFY", Qty: "900" }]);
  });
  it("throws on unterminated quotes", () => expect(() => parseCsv('a,"b')).toThrow());
});
