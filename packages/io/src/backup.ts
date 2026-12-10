import { z } from "zod";
import { BACKUP_TABLES, type BackupTable } from "@wealth/domain";
import { DB_SCHEMA_VERSION, type WealthDb } from "@wealth/data";
import { sha256Hex, stableStringify } from "./hash";

/**
 * Complete, lossless, versioned backup (JSON).
 * Envelope: { format, schemaVersion, createdAt, tables, checksum } — checksum = SHA-256 of the canonical
 * JSON of `tables`, so corruption/truncation/manual edits are detected before anything is written.
 * Tombstoned (soft-deleted) records are included: a restore must reproduce the exact state, history included.
 */
export const BACKUP_FORMAT = "wealthos-backup";

export interface BackupEnvelope {
  format: typeof BACKUP_FORMAT;
  schemaVersion: number;
  createdAt: string;
  tables: Record<BackupTable, unknown[]>;
  checksum: string;
}

const RecordShape = z.object({ id: z.string().min(1), version: z.number().int().positive(), createdAt: z.string(), updatedAt: z.string() }).passthrough();
const EnvelopeShape = z.object({
  format: z.literal(BACKUP_FORMAT),
  schemaVersion: z.number().int().positive(),
  createdAt: z.string(),
  tables: z.record(z.array(RecordShape)),
  checksum: z.string(),
});

/** Migration registry: key = fromVersion; function upgrades `tables` to fromVersion + 1. */
export type TablesMigration = (tables: Record<string, unknown[]>) => Record<string, unknown[]>;
export const BACKUP_MIGRATIONS: Record<number, TablesMigration> = {};

export async function createBackup(db: WealthDb, now: Date = new Date()): Promise<BackupEnvelope> {
  const tables = {} as Record<BackupTable, unknown[]>;
  await db.transaction("r", BACKUP_TABLES.map((t) => db.table(t)), async () => {
    for (const t of BACKUP_TABLES) tables[t] = (await db.table(t).toArray()).sort((a, b) => String(a.id).localeCompare(String(b.id)));
  });
  return { format: BACKUP_FORMAT, schemaVersion: DB_SCHEMA_VERSION, createdAt: now.toISOString(), tables, checksum: await sha256Hex(stableStringify(tables)) };
}

export class BackupError extends Error {
  constructor(public readonly code: "invalid_format" | "checksum_mismatch" | "newer_version" | "missing_migration", message: string) {
    super(message);
  }
}

export interface BackupSummary {
  schemaVersion: number;
  createdAt: string;
  counts: Record<string, number>;
}

/** Validate without writing anything (use for a "preview before restore" step). */
export async function inspectBackup(json: string): Promise<{ envelope: BackupEnvelope; summary: BackupSummary }> {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new BackupError("invalid_format", "File is not valid JSON.");
  }
  const parsed = EnvelopeShape.safeParse(raw);
  if (!parsed.success) throw new BackupError("invalid_format", `Not a Wealth OS backup: ${parsed.error.issues[0]?.message ?? "unknown"}`);
  const env = parsed.data as unknown as BackupEnvelope;
  if ((await sha256Hex(stableStringify(env.tables))) !== env.checksum) {
    throw new BackupError("checksum_mismatch", "Checksum mismatch: the backup is corrupted or was modified.");
  }
  if (env.schemaVersion > DB_SCHEMA_VERSION) {
    throw new BackupError("newer_version", `Backup was made by a newer app version (schema ${env.schemaVersion} > ${DB_SCHEMA_VERSION}). Update the app first.`);
  }
  let tables = env.tables as Record<string, unknown[]>;
  for (let v = env.schemaVersion; v < DB_SCHEMA_VERSION; v++) {
    const m = BACKUP_MIGRATIONS[v];
    if (!m) throw new BackupError("missing_migration", `No migration from schema ${v}.`);
    tables = m(tables);
  }
  const full = {} as Record<BackupTable, unknown[]>;
  for (const t of BACKUP_TABLES) {
    if (!Array.isArray(tables[t])) throw new BackupError("invalid_format", `Missing backup table: ${t}`);
    const rows = tables[t]!;
    const ids = new Set<string>();
    for (const row of rows) {
      const id = (row as { id: string }).id;
      if (ids.has(id)) throw new BackupError("invalid_format", `Duplicate record in ${t}: ${id}`);
      ids.add(id);
    }
    full[t] = rows;
  }
  const counts: Record<string, number> = {};
  for (const t of BACKUP_TABLES) counts[t] = full[t].length;
  return { envelope: { ...env, tables: full, schemaVersion: DB_SCHEMA_VERSION }, summary: { schemaVersion: env.schemaVersion, createdAt: env.createdAt, counts } };
}

/** Replace ALL local data with the backup, atomically (all-or-nothing). */
export async function restoreBackup(db: WealthDb, json: string): Promise<BackupSummary> {
  const { envelope, summary } = await inspectBackup(json);
  const tableObjs = BACKUP_TABLES.map((t) => db.table(t));
  await db.transaction("rw", tableObjs, async () => {
    for (const t of BACKUP_TABLES) {
      await db.table(t).clear();
      await db.table(t).bulkAdd(envelope.tables[t]);
    }
  });
  return summary;
}
