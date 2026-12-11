import ExcelJS from "exceljs";
import { loadWorkbook, openWorkbookArchive } from "./workbook";
import { BACKUP_TABLES, isInvestmentDate, type CashFlowRecord, type MonthlyObservation, type Snapshot } from "@wealth/domain";
import type { WealthDb } from "@wealth/data";
import { excelRupees, SHEETS } from "./sheets";
import { applyImport, hashFile, previewImport, type ImportPreview, type SheetRows } from "./pipeline";
import { csvToObjects, parseCsv } from "./csv";
import { createBackup, inspectBackup, type BackupSummary } from "./backup";
import { addWorkspaceSheet, readWorkspaceSheet } from "./workspace-sheet";

/**
 * V2 includes a complete workspace backup and human-readable reports in the same workbook.
 * Template version is stamped on the README sheet; an unknown newer template is rejected.
 */
export const EXCEL_TEMPLATE_VERSION = 2;

function validReportDate(date: unknown): date is string {
  return typeof date === "string" && isInvestmentDate(date);
}

export async function exportExcel(db: WealthDb, now: Date = new Date()): Promise<Uint8Array> {
  const backup = await createBackup(db, now);
  const wb = new ExcelJS.Workbook();
  wb.creator = "Wealth OS";
  wb.created = now;
  const readme = wb.addWorksheet("README");
  readme.addRows([
    ["Wealth OS — Excel export"],
    ["templateVersion", EXCEL_TEMPLATE_VERSION],
    ["schemaVersion", backup.schemaVersion],
    ["exportedAt", now.toISOString()],
    [],
    ["How to edit"],
    ["• Keep the id and version columns. Edit other cells, or add rows with a blank id to create new records."],
    ["• Money is in rupees (2 decimals). Dates are YYYY-MM-DD. Percentages are plain numbers (60 = 60%). Tags are ;-separated."],
    ["• To delete a record put Y in the deleted column. (Deletion is a soft-delete and can be undone.)"],
    ["• If a row's version is older than the app's stored version, the row is reported as a conflict and is NOT applied."],
    ["• Import from Excel restores the complete saved workspace from the export date."],
    ["• To apply edits made in registry tabs, choose Preview registry edits in the import preview."],
    ["• Monthly balances shows saved household observations. Wealth snapshots shows original household captures."],
    ["• Actual cash flow lists saved income, expenses and other actual entries. Current registry balances are in Valuations and Liabilities."],
    ["• The report tabs display saved records. The workbook carries all original records, including monthly history and cash flow."],
  ]);
  readme.getColumn(1).width = 24;
  readme.getRow(1).font = { bold: true, size: 14 };

  const { tables } = backup;
  const observations = (tables.monthlyObservations as MonthlyObservation[]).filter(row => !row.deletedAt);
  const snapshots = (tables.snapshots as Snapshot[]).filter(row => !row.deletedAt);
  const cashFlows = (tables.cashFlowRecords as CashFlowRecord[]).filter(row => !row.deletedAt && row.mode === "actual");
  for (const spec of SHEETS) {
    const ws = wb.addWorksheet(spec.sheet);
    ws.addRow(spec.headers).font = { bold: true };
    ws.views = [{ state: "frozen", ySplit: 1 }];
    for (const row of tables[spec.table]) {
      const cells = spec.toRow(row as Record<string, unknown>);
      ws.addRow(spec.headers.map((h) => cells[h] ?? ""));
    }
    spec.headers.forEach((h, i) => {
      ws.getColumn(i + 1).width = h === "id" ? 38 : h === "notes" ? 40 : 18;
    });
  }
  function report(name: string, headers: string[]) {
    const sheet = wb.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1 }] });
    sheet.addRow(headers).font = { bold: true };
    for (const column of sheet.columns) column.width = 22;
    return sheet;
  }
  const reviewRows: ExcelJS.CellValue[][] = [];
  const balanceSheet = report("Monthly balances", ["Month", "Record", "Kind", "Category key", "Balance (INR)"]);
  const datedObservations = observations.filter((row): row is MonthlyObservation & { month: string } => {
    const hasMonth = typeof row.month === "string" && /^\d{4}-\d{2}$/.test(row.month) && validReportDate(row.month + "-01");
    const hasSubject = typeof row.subjectKey === "string" && row.subjectKey.trim().length > 0;
    if (hasMonth && hasSubject) return true;
    reviewRows.push(["Monthly balances", row.id, row.name, row.subjectKey, row.month,
      hasMonth ? "Missing record key" : "Missing or invalid reporting month", excelRupees(row.value), row.createdAt]);
    return false;
  });
  const datedById = new Map(datedObservations.map(row => [row.id, row]));
  const superseded = new Set(datedObservations.flatMap(row => {
    const prior = row.supersedesId ? datedById.get(row.supersedesId) : undefined;
    return prior && prior.month === row.month && prior.subjectKey === row.subjectKey ? [prior.id] : [];
  }));
  for (const row of datedObservations.filter(row => !superseded.has(row.id)).sort((a, b) =>
    a.month.localeCompare(b.month) || a.subjectKey.localeCompare(b.subjectKey))) {
    balanceSheet.addRow([row.month, row.name, row.kind, row.classKey ?? "", excelRupees(row.value)]);
  }
  const snapshotSheet = report("Wealth snapshots", ["Capture date", "Assets (INR)", "Loans (INR)", "Net worth (INR)"]);
  const datedSnapshots = snapshots.filter(row => {
    if (validReportDate(row.date)) return true;
    reviewRows.push(["Wealth snapshots", row.id, "Household net worth", "", row.date,
      "Missing or invalid capture date", excelRupees(row.netWorth), row.createdAt]);
    return false;
  });
  for (const row of datedSnapshots.sort((a, b) => a.date.localeCompare(b.date))) {
    snapshotSheet.addRow([row.date, excelRupees(row.totalAssets), excelRupees(row.totalLiabilities), excelRupees(row.netWorth)]);
  }
  const cashFlowSheet = report("Actual cash flow", ["Month", "Date", "Entry", "Kind", "Category", "Amount (INR)", "Source"]);
  const datedCashFlows = cashFlows.filter(row => {
    if (validReportDate(row.date)) return true;
    reviewRows.push(["Actual cash flow", row.id, row.name, row.kind, row.date,
      "Missing or invalid entry date", excelRupees(row.amount), row.createdAt]);
    return false;
  });
  for (const row of datedCashFlows.sort((a, b) => a.date.localeCompare(b.date) || String(a.id).localeCompare(String(b.id)))) {
    cashFlowSheet.addRow([row.date.slice(0, 7), row.date, row.name, row.kind, row.category, excelRupees(row.amount), row.source]);
  }
  if (reviewRows.length) {
    const reviewSheet = report("Rows to review", ["Report", "Record ID", "Record", "Subject or kind", "Stored month or date", "Issue", "Amount (INR)", "Recorded at"]);
    reviewSheet.getColumn(6).width = 40;
    reviewSheet.addRows(reviewRows);
    readme.addRow([`Rows to review contains ${reviewRows.length} saved entries with missing or invalid report fields. Their amounts are shown separately from the dated reports.`]);
  }
  addWorkspaceSheet(wb, JSON.stringify(backup));
  const buffer = await wb.xlsx.writeBuffer({ zip: { compression: "DEFLATE" } }) as ArrayBuffer;
  try { await openWorkbookArchive(buffer); }
  catch (cause) {
    throw new Error("The complete Excel workbook exceeds the size supported for restore. Use the JSON backup for this workspace.", { cause });
  }
  return new Uint8Array(buffer);
}

function cellToString(v: ExcelJS.CellValue): string {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "object") {
    if ("richText" in v) return v.richText.map((t) => t.text).join("");
    if ("formula" in v || "sharedFormula" in v) throw new Error("Use plain values in registry cells.");
    if ("text" in v) return String(v.text);
    return "";
  }
  return String(v);
}

function templateVersionOf(wb: ExcelJS.Workbook): number {
  const readme = wb.getWorksheet("README");
  let templateVersion = 0;
  let versionRows = 0;
  readme?.eachRow((row) => {
    if (cellToString(row.getCell(1).value) === "templateVersion") {
      templateVersion = Number(cellToString(row.getCell(2).value));
      versionRows++;
    }
  });
  if (!readme || versionRows !== 1 || !Number.isSafeInteger(templateVersion) || templateVersion<1) throw new Error("Not a Wealth OS Excel export (README/templateVersion missing).");
  if (templateVersion > EXCEL_TEMPLATE_VERSION) throw new Error(`Excel template ${templateVersion} is newer than this app supports (${EXCEL_TEMPLATE_VERSION}).`);
  return templateVersion;
}

function readRegistrySheets(wb: ExcelJS.Workbook): SheetRows {
  const sheets: SheetRows = {};
  for (const spec of SHEETS) {
    const ws = wb.getWorksheet(spec.sheet);
    if (!ws) continue;
    const values = (ws.getRow(1).values as ExcelJS.CellValue[]).slice(1);
    const header = Array.from(values, cell => cellToString(cell).trim());
    if (!header.length || header.some(h => !h) || new Set(header).size !== header.length) {
      throw new Error(`Invalid or duplicate headers in ${spec.sheet}.`);
    }
    const missing = spec.requiredHeaders.filter(name => !header.includes(name));
    if (missing.length) throw new Error(`Missing headers in ${spec.sheet}: ${missing.join(", ")}.`);
    const rows: Record<string, string>[] = [];
    ws.eachRow((row, number) => {
      if (number === 1) return;
      rows[number - 2] = Object.fromEntries(header.map((name, index) => [name, cellToString(row.getCell(index + 1).value)]));
    });
    sheets[spec.sheet] = rows;
  }
  return sheets;
}

export async function readExcel(bytes: Uint8Array): Promise<{ sheets: SheetRows; templateVersion: number }> {
  const wb = await loadWorkbook(bytes);
  const templateVersion = templateVersionOf(wb);
  return { sheets: readRegistrySheets(wb), templateVersion };
}

export async function previewExcelImport(db: WealthDb, bytes: Uint8Array): Promise<ImportPreview> {
  const { sheets, templateVersion } = await readExcel(bytes);
  return previewImport(db, sheets, { adapter: `excel-template-v${templateVersion}`, fileHash: await hashFile(bytes) });
}

export type ExcelTransferPreview =
  | { kind: "workspace"; json: string; summary: BackupSummary }
  | { kind: "registry"; preview: ImportPreview };

export async function previewExcelTransfer(db: WealthDb, bytes: Uint8Array): Promise<ExcelTransferPreview> {
  const workbook = await loadWorkbook(bytes);
  if (templateVersionOf(workbook) === 1) {
    const preview = await previewImport(db, readRegistrySheets(workbook), {
      adapter: "excel-template-v1", fileHash: await hashFile(bytes),
    });
    return { kind: "registry", preview };
  }
  const json = readWorkspaceSheet(workbook);
  const { summary } = await inspectBackup(json);
  return { kind: "workspace", json, summary };
}

/** Generic CSV for ONE sheet (e.g. "Assets"). `mapping` renames the user's columns to the template headers. */
export async function previewCsvImport(db: WealthDb, sheet: string, text: string, mapping: Record<string, string> = {}): Promise<ImportPreview> {
  if (!SHEETS.some((s) => s.sheet === sheet)) throw new Error(`Unknown sheet "${sheet}"`);
  const rows = csvToObjects(parseCsv(text), mapping);
  return previewImport(db, { [sheet]: rows }, { adapter: `csv-generic:${sheet}`, fileHash: await hashFile(text) });
}

export { applyImport, BACKUP_TABLES };
