import type ExcelJS from "exceljs";
import { MAX_BACKUP_SIZE } from "./backup";

const SHEET = "Workspace data";
const ENCODING = "wealthos-workspace-base64-v1";
// 24,000 bytes fit in 32,000 ASCII characters, below Excel's 32,767 per cell.
const CHUNK_SIZE = 24_000;

export function addWorkspaceSheet(workbook: ExcelJS.Workbook, json: string): void {
  const bytes = new TextEncoder().encode(json);
  if (bytes.byteLength > MAX_BACKUP_SIZE) throw new Error("Workspace exceeds the complete Excel export size limit.");
  const sheet = workbook.addWorksheet(SHEET, { state: "veryHidden" });
  sheet.addRow([ENCODING, bytes.byteLength]);
  for (let offset = 0; offset < bytes.byteLength; offset += CHUNK_SIZE) {
    const chunk = bytes.subarray(offset, offset + CHUNK_SIZE);
    sheet.addRow([offset / CHUNK_SIZE + 1, btoa(String.fromCharCode(...chunk))]);
  }
}

export function readWorkspaceSheet(workbook: ExcelJS.Workbook): string {
  const sheet = workbook.getWorksheet(SHEET);
  const size = sheet?.getCell("B1").value;
  if (!sheet || sheet.getCell("A1").value !== ENCODING) {
    throw new Error("The Excel workbook is missing its complete workspace data. Export a fresh copy.");
  }
  if (typeof size !== "number" || !Number.isSafeInteger(size) || size < 1 || size > MAX_BACKUP_SIZE ||
      sheet.rowCount !== Math.ceil(size / CHUNK_SIZE) + 1) {
    throw new Error("The Excel workspace data is incomplete or exceeds the restore size limit.");
  }
  const bytes = new Uint8Array(size);
  try {
    for (let offset = 0; offset < size; offset += CHUNK_SIZE) {
      const sequence = offset / CHUNK_SIZE + 1;
      const row = sheet.getRow(sequence + 1);
      const encoded = row.getCell(2).value;
      const length = Math.min(CHUNK_SIZE, size - offset);
      if (row.getCell(1).value !== sequence || typeof encoded !== "string" || encoded.length !== Math.ceil(length / 3) * 4) {
        throw new Error("Invalid workspace chunk.");
      }
      const chunk = atob(encoded);
      if (chunk.length !== length) throw new Error("Invalid workspace chunk size.");
      bytes.set(Uint8Array.from(chunk, char => char.charCodeAt(0)), offset);
    }
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch (cause) {
    throw new Error("The Excel workspace data is damaged. Export a fresh copy.", { cause });
  }
}
