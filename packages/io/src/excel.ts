import ExcelJS from "exceljs";
import { loadWorkbook } from "./workbook";
import { BACKUP_TABLES } from "@wealth/domain";
import { DB_SCHEMA_VERSION, type WealthDb } from "@wealth/data";
import { SHEETS } from "./sheets";
import { applyImport, hashFile, previewImport, type ImportPreview, type SheetRows } from "./pipeline";
import { csvToObjects, parseCsv } from "./csv";

/**
 * Excel = human-readable, editable, structured export/import (NOT the lossless backup — use JSON for that).
 * Template version is stamped on the README sheet; an unknown newer template is rejected.
 */
export const EXCEL_TEMPLATE_VERSION = 1;

export async function exportExcel(db: WealthDb, now: Date = new Date()): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Wealth OS";
  wb.created = now;
  const readme = wb.addWorksheet("README");
  readme.addRows([
    ["Wealth OS — Excel export"],
    ["templateVersion", EXCEL_TEMPLATE_VERSION],
    ["schemaVersion", DB_SCHEMA_VERSION],
    ["exportedAt", now.toISOString()],
    [],
    ["How to edit"],
    ["• Keep the id and version columns. Edit other cells, or add rows with a blank id to create new records."],
    ["• Money is in rupees (2 decimals). Dates are YYYY-MM-DD. Percentages are plain numbers (60 = 60%). Tags are ;-separated."],
    ["• To delete a record put Y in the deleted column. (Deletion is a soft-delete and can be undone.)"],
    ["• If a row's version is older than the app's stored version, the row is reported as a conflict and is NOT applied."],
    ["• This file is a convenience export. For a complete, lossless backup use the JSON backup."],
  ]);
  readme.getColumn(1).width = 24;
  readme.getRow(1).font = { bold: true, size: 14 };

  for (const spec of SHEETS) {
    const ws = wb.addWorksheet(spec.sheet);
    ws.addRow(spec.headers).font = { bold: true };
    ws.views = [{ state: "frozen", ySplit: 1 }];
    const recs = (await db.table(spec.table).toArray()).sort((a, b) => String(a.id).localeCompare(String(b.id)));
    for (const r of recs) {
      const cells = spec.toRow(r);
      ws.addRow(spec.headers.map((h) => cells[h] ?? ""));
    }
    spec.headers.forEach((h, i) => {
      ws.getColumn(i + 1).width = h === "id" ? 38 : h === "notes" ? 40 : 18;
    });
  }
  const buf = await wb.xlsx.writeBuffer();
  return new Uint8Array(buf as ArrayBuffer);
}

function cellToString(v: ExcelJS.CellValue): string {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "object") {
    if ("richText" in v) return v.richText.map((t) => t.text).join("");
    if ("result" in v) return cellToString(v.result as ExcelJS.CellValue);
    if ("text" in v) return String(v.text);
    return "";
  }
  return String(v);
}

export async function readExcel(bytes: Uint8Array): Promise<{ sheets: SheetRows; templateVersion: number }> {
  const wb = await loadWorkbook(bytes);
  const readme = wb.getWorksheet("README");
  let templateVersion = 0;
  readme?.eachRow((row) => {
    if (cellToString(row.getCell(1).value) === "templateVersion") templateVersion = Number(cellToString(row.getCell(2).value));
  });
  if (!readme || !Number.isSafeInteger(templateVersion) || templateVersion<1) throw new Error("Not a Wealth OS Excel export (README/templateVersion missing).");
  if (templateVersion > EXCEL_TEMPLATE_VERSION) throw new Error(`Excel template ${templateVersion} is newer than this app supports (${EXCEL_TEMPLATE_VERSION}).`);
  const sheets: SheetRows = {};
  for (const spec of SHEETS) {
    const ws = wb.getWorksheet(spec.sheet);
    if (!ws) continue;
    const header = (ws.getRow(1).values as ExcelJS.CellValue[]).slice(1).map(cellToString);
    if (new Set(header).size!==header.length || !header.length || header.some(h=>!h)) throw new Error(`Invalid or duplicate headers in ${spec.sheet}.`);
    const rows: Record<string, string>[] = [];
    for (let r = 2; r <= ws.rowCount; r++) {
      const vals = (ws.getRow(r).values as ExcelJS.CellValue[]).slice(1);
      rows.push(Object.fromEntries(header.map((h, i) => [h, cellToString(vals[i] as ExcelJS.CellValue)])));
    }
    sheets[spec.sheet] = rows;
  }
  return { sheets, templateVersion };
}

export async function previewExcelImport(db: WealthDb, bytes: Uint8Array): Promise<ImportPreview> {
  const { sheets } = await readExcel(bytes);
  return previewImport(db, sheets, { adapter: "excel-template-v1", fileHash: await hashFile(bytes) });
}

/** Generic CSV for ONE sheet (e.g. "Assets"). `mapping` renames the user's columns to the template headers. */
export async function previewCsvImport(db: WealthDb, sheet: string, text: string, mapping: Record<string, string> = {}): Promise<ImportPreview> {
  if (!SHEETS.some((s) => s.sheet === sheet)) throw new Error(`Unknown sheet "${sheet}"`);
  const rows = csvToObjects(parseCsv(text), mapping);
  return previewImport(db, { [sheet]: rows }, { adapter: `csv-generic:${sheet}`, fileHash: await hashFile(text) });
}

export { applyImport, BACKUP_TABLES };
