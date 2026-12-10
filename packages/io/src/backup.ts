import { replayInvestment, validateCashFlow, validatePolicy } from "@wealth/engine";
import type { InvestmentEvent, CashFlowRecord, ProtectionPolicy } from "@wealth/domain";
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
export const BACKUP_MIGRATIONS: Record<number, TablesMigration> = {
  1: tables => ({ ...tables, investmentAccounts: [], instruments: [], investmentEvents: [] }),
  2: tables => ({ ...tables, investmentPrices: [], holdingObservations: [], portfolioLinks: [] }),
  3: tables => ({...tables,cashFlowRecords:[],protectionPolicies:[]}),
};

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
  const accountShape = RecordShape.extend({name:z.string().min(1),provider:z.string().min(1),profileId:z.string().min(1),kind:z.enum(["demat","mutual_fund","other"])});
  const instrumentShape = RecordShape.extend({key:z.string().min(1),name:z.string().min(1),kind:z.enum(["equity","etf","mutual_fund"]),isin:z.string().optional()});
  const nonnegative=z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
  const eventShape=RecordShape.extend({accountId:z.string().min(1),instrumentId:z.string().min(1),date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),kind:z.enum(["buy","sell","opening","dividend","fee","split","bonus","transfer","void"]),units:nonnegative,gross:nonnegative,charges:nonnegative,sequence:nonnegative,externalId:z.string().min(1),source:z.string().min(1),targetAccountId:z.string().optional(),ratioNumerator:nonnegative.optional(),ratioDenominator:nonnegative.optional(),voidsId:z.string().optional()});
  const accounts=z.array(accountShape).safeParse(full.investmentAccounts), instruments=z.array(instrumentShape).safeParse(full.instruments), events=z.array(eventShape).safeParse(full.investmentEvents);
  if(!accounts.success||!instruments.success||!events.success)throw new BackupError("invalid_format","Invalid investment records.");
  const profileIds=new Set(full.profiles.map(p=>(p as {id:string}).id));
  const accountIds=new Map(accounts.data.map(a=>[a.id,a]));
  const instrumentIds=new Set(instruments.data.map(i=>i.id));
  const instrumentKeys=new Set(instruments.data.map(i=>i.key));
  if(instrumentKeys.size!==instruments.data.length||accounts.data.some(a=>!profileIds.has(a.profileId)))throw new BackupError("invalid_format","Invalid investment instrument or account reference.");
  const eventKeys=new Set<string>();
  for(const e of events.data){
    const key=JSON.stringify([e.accountId,e.externalId]);
    if(!accountIds.has(e.accountId)||!instrumentIds.has(e.instrumentId)||eventKeys.has(key)||(e.kind==="transfer"&&(!e.targetAccountId||!accountIds.has(e.targetAccountId)||accountIds.get(e.targetAccountId)?.profileId!==accountIds.get(e.accountId)?.profileId)))throw new BackupError("invalid_format","Invalid investment event reference or duplicate.");
    eventKeys.add(key);
  }
  try { replayInvestment(full.investmentEvents as InvestmentEvent[]); }
  catch(e) { throw new BackupError("invalid_format", "Investment ledger replay failed: "+(e as Error).message); }
  const dateShape=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(d=>Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d);
  const priceShape=RecordShape.extend({instrumentId:z.string(),date:dateShape,price:nonnegative,source:z.string().min(1)});
  const observationShape=RecordShape.extend({accountId:z.string(),instrumentId:z.string(),date:dateShape,units:nonnegative,source:z.string().min(1)});
  const linkShape=RecordShape.extend({assetId:z.string(),accountId:z.string(),instrumentId:z.string()});
  const prices=z.array(priceShape).safeParse(full.investmentPrices), observations=z.array(observationShape).safeParse(full.holdingObservations), links=z.array(linkShape).safeParse(full.portfolioLinks);
  if(!prices.success||!observations.success||!links.success)throw new BackupError("invalid_format","Invalid portfolio intelligence records.");
  const assetIds=new Set(full.assets.map(a=>(a as {id:string}).id));
  const linkAssets=new Set<string>(),linkPositions=new Set<string>();
  if(prices.data.some(p=>!instrumentIds.has(p.instrumentId))||observations.data.some(o=>!instrumentIds.has(o.instrumentId)||!accountIds.has(o.accountId)))throw new BackupError("invalid_format","Invalid portfolio observation reference.");
  for(const l of links.data){const key=JSON.stringify([l.accountId,l.instrumentId]);if(!assetIds.has(l.assetId)||!accountIds.has(l.accountId)||!instrumentIds.has(l.instrumentId)||linkAssets.has(l.assetId)||linkPositions.has(key))throw new BackupError("invalid_format","Invalid or duplicate portfolio link.");linkAssets.add(l.assetId);linkPositions.add(key);}
  const cashShape=RecordShape.extend({name:z.string(),kind:z.enum(["income","expense","tax","debt_payment","investment","withdrawal","transfer"]),amount:nonnegative,category:z.string(),date:dateShape,mode:z.enum(["actual","monthly_plan"]),endDate:dateShape.nullable().optional(),essential:z.boolean(),source:z.string()});
  const policyShape=RecordShape.extend({name:z.string(),kind:z.enum(["term_life","health","disability","other"]),provider:z.string(),cover:nonnegative,annualPremium:nonnegative,startDate:dateShape,endDate:dateShape,insured:z.string(),notes:z.string()});
  if(!z.array(cashShape).safeParse(full.cashFlowRecords).success||!z.array(policyShape).safeParse(full.protectionPolicies).success)throw new BackupError("invalid_format","Invalid planning records.");
  try{for(const row of full.cashFlowRecords as CashFlowRecord[])validateCashFlow(row);for(const row of full.protectionPolicies as ProtectionPolicy[])validatePolicy(row);}catch(e){throw new BackupError("invalid_format","Invalid planning records: "+(e as Error).message);}
  const counts: Record<string, number> = {};
  for (const t of BACKUP_TABLES) counts[t] = full[t].length;
  return { envelope: { ...env, tables: full, checksum: await sha256Hex(stableStringify(full)), schemaVersion: DB_SCHEMA_VERSION }, summary: { schemaVersion: env.schemaVersion, createdAt: env.createdAt, counts } };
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
