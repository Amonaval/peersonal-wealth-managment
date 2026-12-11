import { validateWealthRange } from "@wealth/engine";
import { BACKUP_TABLES, parseRupeesString, type BackupTable } from "@wealth/domain";
import { newId, systemClock, type Clock, type WealthDb } from "@wealth/data";
import { SHEETS, type Cells, type SheetSpec } from "./sheets";
import { sha256Hex, stableStringify } from "./hash";
import { validateRegistry } from "./registry-validation";

/**
 * Import pipeline: parse → validate → DIFF PREVIEW → apply. Nothing is written until `applyImport`.
 *
 * Row statuses
 *  new       no existing record with this id (blank id = new record, id generated on apply)
 *  unchanged visible cells equal the stored record  → makes re-importing the same file a no-op (idempotent)
 *  changed   cells differ and `version` matches the stored version → safe update (version + 1)
 *  conflict  cells differ but `version` differs: the sheet was edited from an older state → NOT applied
 *  invalid   validation / reference / duplicate-id error → NOT applied, reported with row number
 */
export type RowStatus = "new" | "changed" | "unchanged" | "conflict" | "invalid";

export interface RowOutcome {
  sheet: string;
  rowNumber: number; // 1-based sheet row incl. header (first data row = 2)
  id: string;
  status: RowStatus;
  message?: string;
  fields?: Record<string, unknown>;
  deleted?: boolean;
  expectedVersion?: number;
  expectedState?: string;
}

export interface ImportPreview {
  outcomes: RowOutcome[];
  counts: Record<RowStatus, number>;
  fileHash: string;
  adapter: string;
}

const numericColumns = new Set(["annualRatePct", "legalPct", "economicPct", "taxPct"]);
const moneyColumns = new Set(["acquisitionCost", "outstanding", "value"]);

function comparable(header: string, value: string | number | undefined) {
  const text = String(value ?? "");
  if (moneyColumns.has(header)) return parseRupeesString(text) ?? text;
  return numericColumns.has(header) && text.trim() && Number.isFinite(Number(text)) ? Number(text) : text;
}

export type SheetRows = Record<string, Cells[]>;

export async function previewImport(db: WealthDb, sheets: SheetRows, meta: { adapter: string; fileHash: string }): Promise<ImportPreview> {
  const existingByTable = new Map<BackupTable, Map<string, Record<string, unknown>>>();
  const registryTables = SHEETS.map(spec => db.table(spec.table));
  await db.transaction("r", registryTables, async () => {
    for (const table of registryTables) {
      existingByTable.set(table.name as BackupTable, new Map((await table.toArray()).map(row => [String(row.id), row])));
    }
  });
  // ids visible after import (existing + provided in file) for reference checks
  const knownIds = new Map<BackupTable, Set<string>>();
  for (const [t, records] of existingByTable) knownIds.set(t, new Set(records.keys()));
  for (const spec of SHEETS) sheets[spec.sheet]?.forEach(c => {
    if (c.id) knownIds.get(spec.table)!.add(c.id);
  });
  // class keys are references by key, not id
  const classKeys = new Set<string>([...existingByTable.get("assetClasses")!.values()].map((c) => String(c.key)));
  const existingClassesByKey = new Map([...existingByTable.get("assetClasses")!.values()].map(c => [String(c.key), c]));
  const claimedClassKeys = new Set<string>();
  sheets.AssetClasses?.forEach(c => { if (c.key) classKeys.add(c.key); });

  const outcomes: RowOutcome[] = [];
  for (const spec of SHEETS) {
    const rows = sheets[spec.sheet];
    if (!rows) continue;
    const existing = existingByTable.get(spec.table)!;
    const seen = new Set<string>();
    rows.forEach((cells, idx) => {
      if (Object.values(cells).every((v) => String(v ?? "").trim() === "")) return; // blank row
      let outcome = evaluateRow(spec, cells, idx + 2, existing, seen, knownIds, classKeys);
      if (spec.table === "assetClasses" && (outcome.status === "new" || outcome.status === "changed")) {
        const key = String(outcome.fields?.key);
        const match = existingClassesByKey.get(key);
        if (match && match.id !== outcome.id) {
          const current = spec.toRow(match);
          const incoming = spec.toRow(outcome.fields!);
          const identicalBuiltIn = outcome.status === "new" && Boolean(outcome.id) && !match.deletedAt &&
            match.builtIn === true && outcome.fields?.builtIn === true &&
            spec.headers.filter(h => h !== "id" && h !== "version").every(h => current[h] === incoming[h]);
          outcome = identicalBuiltIn
            ? { sheet: outcome.sheet, rowNumber: outcome.rowNumber, id: String(match.id), status: "unchanged", expectedState: stableStringify(match) }
            : { ...outcome, status: "invalid", message: `Category key "${key}" already exists. Use the category from a fresh export of this workspace.` };
          if (!identicalBuiltIn) classKeys.delete(key);
        } else if (claimedClassKeys.has(key)) {
          outcome = { ...outcome, status: "invalid", message: `Duplicate category key "${key}" in this sheet.` };
        }
        if (outcome.status === "new" || outcome.status === "changed") claimedClassKeys.add(key);
      }
      outcomes.push(outcome);
    });
  }
  const counts: Record<RowStatus, number> = { new: 0, changed: 0, unchanged: 0, conflict: 0, invalid: 0 };
  for (const o of outcomes) counts[o.status]++;
  return { outcomes, counts, fileHash: meta.fileHash, adapter: meta.adapter };
}

function evaluateRow(
  spec: SheetSpec,
  cells: Cells,
  rowNumber: number,
  existing: Map<string, Record<string, unknown>>,
  seen: Set<string>,
  knownIds: Map<BackupTable, Set<string>>,
  classKeys: Set<string>,
): RowOutcome {
  const id = (cells.id ?? "").trim();
  const base = { sheet: spec.sheet, rowNumber, id };
  const cur = id ? existing.get(id) : undefined;
  const shown = cur ? spec.toRow(cur) : {};
  const complete = { ...Object.fromEntries(Object.entries(shown).map(([key, value]) => [key, String(value)])), ...cells };
  const parsed = spec.fromRow(complete);
  if (!parsed.ok) return { ...base, status: "invalid", message: parsed.error };
  if (id) {
    if (seen.has(id)) return { ...base, status: "invalid", message: `Duplicate id "${id}" in this sheet` };
    seen.add(id);
  }
  for (const ref of spec.refs ?? []) {
    const val = String(parsed.fields[ref.field] ?? "");
    const okRef = ref.table === "assetClasses" ? classKeys.has(val) : knownIds.get(ref.table)!.has(val);
    if (!okRef) return { ...base, status: "invalid", message: `${ref.field} "${val}" does not match any ${ref.table} record` };
  }
  const deleted = spec.headers.includes("deleted")
    ? (complete.deleted ?? "").trim().toUpperCase() === "Y" : Boolean(cur?.deletedAt);
  if (!cur) return { ...base, status: "new", fields: parsed.fields, deleted };
  const same = spec.headers.filter((h) => h !== "version" && h !== "id").every((h) => comparable(h, shown[h]) === comparable(h, complete[h]));
  if (same) return { ...base, status: "unchanged" };
  if (!/^\d+$/.test(cells.version ?? "") || Number(cells.version) !== cur.version) {
    return { ...base, status: "conflict", message: `Sheet is based on version ${cells.version || "?"} but stored version is ${String(cur.version)}. Re-export and re-apply your edit.` };
  }
  return { ...base, status: "changed", fields: parsed.fields, deleted, expectedVersion: Number(cur.version), expectedState: stableStringify(cur) };
}

export interface ApplyResult {
  created: number;
  updated: number;
  skipped: number;
  batchId: string;
}

/** Applies only `new` and `changed` rows, atomically. Conflicts/invalid rows are skipped and logged. */
export async function applyImport(db: WealthDb, preview: ImportPreview, fileName: string, clock: Clock = systemClock): Promise<ApplyResult> {
  const ts = clock.now().toISOString();
  let created = 0;
  let updated = 0;
  const batchId = newId(clock);
  const specByName = new Map(SHEETS.map((s) => [s.sheet, s]));
  await db.transaction("rw", BACKUP_TABLES.map((t) => db.table(t)), async () => {
    if (await db.importBatches.where("fileHash").equals(preview.fileHash).count()) {
      throw new Error("This exact file has already been applied. Export a fresh file for further changes.");
    }
    for (const o of preview.outcomes) {
      if (o.status === "unchanged" && o.sheet === "AssetClasses" && o.expectedState !== undefined) {
        const category = await db.assetClasses.get(o.id);
        if (stableStringify(category) !== o.expectedState) throw new Error(`Import preview is stale for AssetClasses row ${o.rowNumber}. Preview again.`);
      }
      if (o.status !== "new" && o.status !== "changed") continue;
      const spec = specByName.get(o.sheet)!;
      const table = db.table(spec.table);
      const deletedAt = o.deleted ? ts : null;
      if (spec.table === "assetClasses" && typeof o.fields?.key === "string") {
        const match = await db.assetClasses.where("key").equals(o.fields.key).first();
        if (match && match.id !== o.id) throw new Error(`Category key "${o.fields.key}" changed after preview. Preview the import again.`);
      }
      if (o.status === "new") {
        await table.add({ ...o.fields, id: o.id || newId(clock), version: 1, createdAt: ts, updatedAt: ts, deletedAt });
        created++;
      } else {
        const cur = await table.get(o.id);
        if (!cur || cur.version !== o.expectedVersion || stableStringify(cur) !== o.expectedState) throw new Error(`Import preview is stale for ${o.sheet} row ${o.rowNumber}. Preview again.`);
        await table.put({ ...cur, ...o.fields, version: cur.version + 1, updatedAt: ts, deletedAt });
        updated++;
      }
    }
    // Validate the committed projection inside the same transaction; any failure rolls back all writes.
    const [classes, assets, liabilities, profiles, valuations, ownerships, links, instruments] = await Promise.all([
      db.assetClasses.toArray(), db.assets.toArray(), db.liabilities.toArray(),
      db.profiles.toArray(), db.valuations.toArray(), db.ownerships.toArray(),
      db.portfolioLinks.toArray(), db.instruments.toArray(),
    ]);
    validateRegistry({ classes, assets, liabilities, profiles, valuations, ownerships });
    const assetClasses = new Map(assets.filter(asset => !asset.deletedAt).map(asset => [asset.id, asset.classKey]));
    const instrumentKinds = new Map(instruments.filter(instrument => !instrument.deletedAt).map(instrument => [instrument.id, instrument.kind]));
    for (const link of links) {
      const classKey = assetClasses.get(link.assetId);
      if (!link.deletedAt && classKey && classKey !== instrumentKinds.get(link.instrumentId)) {
        throw new Error("Unlink the portfolio position before changing the linked asset class.");
      }
    }
    const now = clock.now();
    const asOf = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
    validateWealthRange({ classes, assets, liabilities, valuations, links, instruments,
      accounts: await db.investmentAccounts.toArray(), events: await db.investmentEvents.toArray(),
      prices: await db.investmentPrices.toArray() }, asOf);
    const skipped = preview.counts.conflict + preview.counts.invalid;
    await db.importBatches.add({
      id: batchId, version: 1, createdAt: ts, updatedAt: ts, deletedAt: null,
      adapter: preview.adapter, adapterVersion: "1", fileName, fileHash: preview.fileHash,
      rowCount: preview.outcomes.length, acceptedCount: created + updated, rejectedCount: skipped,
      log: preview.outcomes.filter((o) => o.status === "invalid" || o.status === "conflict").map((o) => `${o.sheet} row ${o.rowNumber}: ${o.status} — ${o.message}`),
    });
  });
  return { created, updated, skipped: preview.counts.conflict + preview.counts.invalid, batchId };
}

/** True when a file with identical bytes was already imported (warn before re-importing). */
export async function wasFileImported(db: WealthDb, fileHash: string): Promise<boolean> {
  return (await db.importBatches.where("fileHash").equals(fileHash).count()) > 0;
}

export async function hashFile(bytes: Uint8Array | string): Promise<string> {
  return sha256Hex(bytes);
}
