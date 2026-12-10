import { BACKUP_TABLES, type BackupTable } from "@wealth/domain";
import { newId, systemClock, type Clock, type WealthDb } from "@wealth/data";
import { SHEETS, type Cells, type SheetSpec } from "./sheets";
import { sha256Hex } from "./hash";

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
}

export interface ImportPreview {
  outcomes: RowOutcome[];
  counts: Record<RowStatus, number>;
  fileHash: string;
  adapter: string;
}

const norm = (v: unknown): string => {
  const t = String(v ?? "").trim();
  if (t !== "" && Number.isFinite(Number(t))) return String(Number(t));
  return t;
};

export type SheetRows = Record<string, Cells[]>;

export async function previewImport(db: WealthDb, sheets: SheetRows, meta: { adapter: string; fileHash: string }): Promise<ImportPreview> {
  const existingByTable = new Map<BackupTable, Map<string, Record<string, unknown>>>();
  for (const t of BACKUP_TABLES) {
    existingByTable.set(t, new Map((await db.table(t).toArray()).map((r) => [String(r.id), r as Record<string, unknown>])));
  }
  // ids visible after import (existing + provided in file) for reference checks
  const knownIds = new Map<BackupTable, Set<string>>();
  for (const t of BACKUP_TABLES) knownIds.set(t, new Set(existingByTable.get(t)!.keys()));
  for (const spec of SHEETS) for (const c of sheets[spec.sheet] ?? []) if (c.id) knownIds.get(spec.table)!.add(c.id);
  // class keys are references by key, not id
  const classKeys = new Set<string>([...existingByTable.get("assetClasses")!.values()].map((c) => String(c.key)));
  for (const c of sheets["AssetClasses"] ?? []) if (c.key) classKeys.add(c.key);

  const outcomes: RowOutcome[] = [];
  for (const spec of SHEETS) {
    const rows = sheets[spec.sheet];
    if (!rows) continue;
    const existing = existingByTable.get(spec.table)!;
    const seen = new Set<string>();
    rows.forEach((cells, idx) => {
      if (Object.values(cells).every((v) => String(v ?? "").trim() === "")) return; // blank row
      outcomes.push(evaluateRow(spec, cells, idx + 2, existing, seen, knownIds, classKeys));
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
  const parsed = spec.fromRow(cells);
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
  const deleted = (cells.deleted ?? "").trim().toUpperCase() === "Y";
  const cur = id ? existing.get(id) : undefined;
  if (!cur) return { ...base, status: "new", fields: parsed.fields, deleted };
  const shown = spec.toRow(cur);
  const same = spec.headers.filter((h) => h !== "version").every((h) => norm(shown[h]) === norm(cells[h]));
  if (same) return { ...base, status: "unchanged" };
  if (norm(cells.version) !== norm(cur.version)) {
    return { ...base, status: "conflict", message: `Sheet is based on version ${cells.version || "?"} but stored version is ${String(cur.version)}. Re-export and re-apply your edit.` };
  }
  return { ...base, status: "changed", fields: parsed.fields, deleted, expectedVersion: Number(cur.version) };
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
      if (o.status !== "new" && o.status !== "changed") continue;
      const spec = specByName.get(o.sheet)!;
      const table = db.table(spec.table);
      const deletedAt = o.deleted ? ts : null;
      if (o.status === "new") {
        await table.add({ ...o.fields, id: o.id || newId(clock), version: 1, createdAt: ts, updatedAt: ts, deletedAt });
        created++;
      } else {
        const cur = await table.get(o.id);
        if (!cur || cur.version !== o.expectedVersion) throw new Error(`Import preview is stale for ${o.sheet} row ${o.rowNumber}. Preview again.`);
        await table.put({ ...cur, ...o.fields, version: cur.version + 1, updatedAt: ts, deletedAt });
        updated++;
      }
    }
    // Validate the committed projection inside the same transaction; any failure rolls back all writes.
    const classes=await db.assetClasses.toArray(), assets=await db.assets.toArray(), liabilities=await db.liabilities.toArray(), profiles=await db.profiles.toArray(), valuations=await db.valuations.toArray(), ownerships=await db.ownerships.toArray();
    const classKeys=new Set(classes.filter(c=>!c.deletedAt).map(c=>c.key));
    const assetIds=new Set(assets.map(a=>a.id)), liabilityIds=new Set(liabilities.map(l=>l.id)), profileIds=new Set(profiles.map(p=>p.id));
    for(const a of assets)if(!a.deletedAt&&!classKeys.has(a.classKey))throw new Error("Import would leave an asset with an unknown or archived class: "+a.name);
    for(const v of valuations)if(!v.deletedAt&&!assetIds.has(v.assetId))throw new Error("Import would leave an orphan valuation: "+v.id);
    const groups=new Map<string,typeof ownerships>();
    for(const o of ownerships)if(!o.deletedAt){
      if(!profileIds.has(o.profileId)||!(o.subjectType==="asset"?assetIds:liabilityIds).has(o.subjectId))throw new Error("Import would leave orphan ownership: "+o.id);
      const key=JSON.stringify([o.subjectType,o.subjectId]);const group=groups.get(key)??[];group.push(o);groups.set(key,group);
    }
    for(const group of groups.values()){
      if(new Set(group.map(o=>o.profileId)).size!==group.length||(["legalBps","economicBps","taxBps"] as const).some(k=>group.reduce((s,o)=>s+o[k],0)!==10000))throw new Error("Import would leave incomplete or duplicate ownership shares for "+group[0]!.subjectId);
    }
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
