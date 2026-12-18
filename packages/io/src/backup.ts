import { replayInvestment, validateCashFlow, validateMonthlyPlanOverlap, validatePolicy, validateWealthRange, validateHistoricalWealth } from "@wealth/engine";
import type { InvestmentEvent, CashFlowRecord, ProtectionPolicy } from "@wealth/domain";
import { z } from "zod";
import { BACKUP_TABLES, isInvestmentDate, type BackupTable, type Ownership, type TableRecordMap } from "@wealth/domain";
import { DB_SCHEMA_VERSION, type WealthDb } from "@wealth/data";
import { sha256Hex, stableStringify } from "./hash";
import { validateRegistry } from "./registry-validation";

// Use Zod's interpreted validators under the production CSP. The default JIT
// capability probe otherwise attempts dynamic code evaluation during restore.
z.config({ jitless: true });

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

const nonempty = z.string().refine(value => value.trim().length > 0);
const instant = z.string().refine(value => Number.isFinite(Date.parse(value)));
const dateShape = z.string().refine(isInvestmentDate);
const signed = z.number().int();
const nonnegative = signed.nonnegative();
const nullableText = z.string().nullish();
const RecordShape = z.object({
  id: nonempty, version: signed.positive(), createdAt: instant, updatedAt: instant,
  deletedAt: instant.nullish(),
}).passthrough();

const snapshotAccountShape=z.object({id:nonempty,name:nonempty,kind:z.enum(["asset","liability"]),classKey:nonempty.optional(),value:nonnegative,asOf:dateShape.optional()});
const snapshotScopeShape=z.object({accounts:z.array(snapshotAccountShape),totalAssets:nonnegative,totalLiabilities:nonnegative,netWorth:signed,byClass:z.record(nonempty,nonnegative)});
const snapshotDetailsShape=z.object({household:snapshotScopeShape,profiles:z.array(z.object({id:nonempty,name:nonempty,scope:snapshotScopeShape}))});
function validScope(s:z.output<typeof snapshotScopeShape>,date:string){
 const seen=new Set<string>(),byClass=new Map<string,bigint>();let assets=0n,debt=0n;
 for(const a of s.accounts){
  const key=a.kind+":"+a.id;if(seen.has(key)||a.asOf&&a.asOf>date)return false;seen.add(key);
  if(a.kind==="asset"){if(!a.classKey)return false;assets+=BigInt(a.value);byClass.set(a.classKey,(byClass.get(a.classKey)??0n)+BigInt(a.value));}
  else{if(a.classKey!==undefined)return false;debt+=BigInt(a.value);}
 }
 return assets===BigInt(s.totalAssets)&&debt===BigInt(s.totalLiabilities)&&assets-debt===BigInt(s.netWorth)&&
 byClass.size===Object.keys(s.byClass).length&&[...byClass].every(([k,v])=>Object.hasOwn(s.byClass,k)&&BigInt(s.byClass[k]!)===v);
}
const registryShapes = {
  profiles: RecordShape.extend({ name: nonempty, relation: z.enum(["self", "spouse", "child", "parent", "other"]) }),
  assetClasses: RecordShape.extend({
    key: nonempty, name: nonempty, parentKey: nullableText, builtIn: z.boolean(),
    valuationMethod: z.enum(["market_price", "manual", "accrual", "none"]), countsTowardsNetWorth: z.boolean(),
  }),
  assets: RecordShape.extend({
    name: nonempty, classKey: nonempty, currency: z.literal("INR"),
    acquisitionDate: dateShape.nullish(), acquisitionCost: nonnegative.nullish(),
    liquidity: z.enum(["liquid", "semi_liquid", "illiquid"]), taxClass: nullableText,
    tags: z.array(z.string()), notes: nullableText,
  }),
  valuations: RecordShape.extend({
    assetId: nonempty, value: nonnegative, asOf: dateShape,
    kind: z.enum(["market", "estimated", "manual", "imported"]), source: nonempty,
  }),
  liabilities: RecordShape.extend({
    name: nonempty, kind: z.enum(["home_loan", "vehicle_loan", "personal_loan", "credit_card", "education_loan", "other"]),
    outstanding: nonnegative, asOf: dateShape, annualRatePct: z.number().min(0).max(100).nullish(),
    source: nonempty, notes: nullableText,
  }),
  ownerships: RecordShape.extend({
    subjectType: z.enum(["asset", "liability"]), subjectId: nonempty, profileId: nonempty,
    legalBps: nonnegative.max(10000), economicBps: nonnegative.max(10000), taxBps: nonnegative.max(10000),
  }),
  transactions: RecordShape.extend({
    assetId: nonempty, accountId: nullableText, date: dateShape, quantity: z.number().nullish(),
    type: z.enum(["buy", "sell", "transfer_in", "transfer_out", "dividend", "interest", "bonus", "split", "merger", "rights", "fee", "contribution", "withdrawal"]),
    amount: signed, charges: nonnegative.nullish(), reversesId: nullableText, importBatchId: nullableText, source: nonempty,
  }),
  importBatches: RecordShape.extend({
    adapter: nonempty, adapterVersion: nonempty, fileName: nonempty, fileHash: nonempty,
    rowCount: nonnegative, acceptedCount: nonnegative, rejectedCount: nonnegative, log: z.array(z.string()),
  }),
  snapshots: RecordShape.extend({
    date: dateShape, netWorth: signed, totalAssets: nonnegative, totalLiabilities: nonnegative,
    byClass: z.record(nonempty, nonnegative), completeness: z.number().min(0).max(1), details:snapshotDetailsShape.optional(),
  }),
};

function parseRows<T extends z.ZodType>(schema: T, rows: unknown[], table: string): z.output<T>[] {
  return rows.map((row, index) => {
    const result = schema.safeParse(row);
    if (!result.success) {
      const field = result.error.issues[0]?.path.join(".");
      throw new BackupError("invalid_format", `Invalid ${table} record ${index + 1}${field ? " (" + field + ")" : ""}.`);
    }
    return result.data;
  });
}

function validateRegistryTables(full: BackupEnvelope["tables"]) {
  const classes = parseRows(registryShapes.assetClasses, full.assetClasses, "asset class");
  const assets = parseRows(registryShapes.assets, full.assets, "asset");
  const liabilities = parseRows(registryShapes.liabilities, full.liabilities, "liability");
  const profiles = parseRows(registryShapes.profiles, full.profiles, "profile");
  const valuations = parseRows(registryShapes.valuations, full.valuations, "valuation");
  const ownerships: Ownership[] = parseRows(registryShapes.ownerships, full.ownerships, "ownership");
  const transactions = parseRows(registryShapes.transactions, full.transactions, "transaction");
  const batches = parseRows(registryShapes.importBatches, full.importBatches, "import batch");
  const snapshots = parseRows(registryShapes.snapshots, full.snapshots, "snapshot");
  try { validateRegistry({ classes, assets, liabilities, profiles, valuations, ownerships }); }
  catch (error) { throw new BackupError("invalid_format", (error as Error).message); }

  const assetIds = new Set(assets.map(row => row.id));
  const batchIds = new Set(batches.map(row => row.id));
  const transactionIds = new Set(transactions.map(row => row.id));
  for (const row of transactions) {
    if (!assetIds.has(row.assetId) || (row.importBatchId && !batchIds.has(row.importBatchId)) ||
        (row.reversesId && (row.reversesId === row.id || !transactionIds.has(row.reversesId)))) {
      throw new BackupError("invalid_format", "Invalid legacy transaction reference.");
    }
  }
  const dates = new Set<string>();
  for (const row of snapshots) {
    const allocation = Object.values(row.byClass).reduce((sum, value) => sum + BigInt(value), 0n);
    if (dates.has(row.date) || allocation !== BigInt(row.totalAssets) ||
        row.netWorth !== row.totalAssets - row.totalLiabilities) {
      throw new BackupError("invalid_format", "Invalid or duplicate wealth snapshot.");
    }
    if(row.details){const h=row.details.household;
      if(!validScope(h,row.date)||h.totalAssets!==row.totalAssets||h.totalLiabilities!==row.totalLiabilities||h.netWorth!==row.netWorth||stableStringify(h.byClass)!==stableStringify(row.byClass)||new Set(row.details.profiles.map(p=>p.id)).size!==row.details.profiles.length||row.details.profiles.some(p=>!validScope(p.scope,row.date)))throw new BackupError("invalid_format","Invalid captured account or profile details.");
    }
    dates.add(row.date);
  }
  return { profiles, assets };
}

const EnvelopeShape = z.object({
  format: z.literal(BACKUP_FORMAT),
  schemaVersion: signed.positive(),
  createdAt: instant,
  tables: z.record(z.string(), z.array(z.unknown())),
  checksum: z.string().regex(/^[a-f0-9]{64}$/),
});

/** Migration registry: key = fromVersion; function upgrades `tables` to fromVersion + 1. */
export type TablesMigration = (tables: Record<string, unknown[]>) => Record<string, unknown[]>;
export const BACKUP_MIGRATIONS: Record<number, TablesMigration> = {
  1: tables => ({ ...tables, investmentAccounts: [], instruments: [], investmentEvents: [] }),
  2: tables => ({ ...tables, investmentPrices: [], holdingObservations: [], portfolioLinks: [] }),
  3: tables => ({...tables,cashFlowRecords:[],protectionPolicies:[]}),
  4: tables => ({...tables,monthlyObservations:[]}),
};

async function readTables(db: WealthDb): Promise<BackupEnvelope["tables"]> {
  const tables = {} as Record<BackupTable, unknown[]>;
  await db.transaction("r", BACKUP_TABLES.map((t) => db.table(t)), async () => {
    for (const t of BACKUP_TABLES) tables[t] = (await db.table(t).toArray()).sort((a, b) => String(a.id).localeCompare(String(b.id)));
  });
  return tables;
}

export async function readRestoreBaseline(db: WealthDb): Promise<string> {
  return stableStringify(await readTables(db));
}

export async function createBackup(db: WealthDb, now: Date = new Date()): Promise<BackupEnvelope> {
  const tables = await readTables(db);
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
  undatedMonthlyObservations: number;
}

/** Validate without writing anything (use for a "preview before restore" step). */
export const MAX_BACKUP_SIZE = 50 * 1024 * 1024;

export async function inspectBackup(json: string): Promise<{ envelope: BackupEnvelope; summary: BackupSummary }> {
  if (json.length > MAX_BACKUP_SIZE) throw new BackupError("invalid_format", "Backup exceeds the 50 MB restore limit.");
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new BackupError("invalid_format", "File is not valid JSON.");
  }
  const parsed = EnvelopeShape.safeParse(raw);
  if (!parsed.success) throw new BackupError("invalid_format", `Not a Wealth OS backup: ${parsed.error.issues[0]?.message ?? "unknown"}`);
  const env = parsed.data;
  if ((await sha256Hex(stableStringify(env.tables))) !== env.checksum) {
    throw new BackupError("checksum_mismatch", "Checksum mismatch: the backup is corrupted or was modified.");
  }
  if (env.schemaVersion > DB_SCHEMA_VERSION) {
    throw new BackupError("newer_version", `Backup was made by a newer app version (schema ${env.schemaVersion} > ${DB_SCHEMA_VERSION}). Update the app first.`);
  }
  const originalTableCount = [0, 9, 12, 15, 17, BACKUP_TABLES.length][env.schemaVersion];
  const missing = BACKUP_TABLES.slice(0, originalTableCount).find(table => !Object.hasOwn(env.tables, table));
  if (missing) throw new BackupError("invalid_format", "Missing backup table: " + missing);
  if (Object.keys(env.tables).length !== originalTableCount) {
    throw new BackupError("invalid_format", "Tables do not match the declared backup schema.");
  }
  let tables = env.tables;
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
      const record = RecordShape.safeParse(row);
      if (!record.success) throw new BackupError("invalid_format", "Invalid metadata in " + t + ".");
      const id = record.data.id;
      if (ids.has(id)) throw new BackupError("invalid_format", `Duplicate record in ${t}: ${id}`);
      ids.add(id);
    }
    full[t] = rows;
  }
  const registry = validateRegistryTables(full);
  const accountShape = RecordShape.extend({name:z.string().min(1),provider:z.string().min(1),profileId:z.string().min(1),kind:z.enum(["demat","mutual_fund","other"])});
  const instrumentShape = RecordShape.extend({key:z.string().min(1),name:z.string().min(1),kind:z.enum(["equity","etf","mutual_fund"]),isin:z.string().optional()});
  const eventShape=RecordShape.extend({accountId:z.string().min(1),instrumentId:z.string().min(1),date:dateShape,kind:z.enum(["buy","sell","opening","dividend","fee","split","bonus","transfer","void"]),units:nonnegative,gross:nonnegative,charges:nonnegative,sequence:nonnegative,externalId:z.string().min(1),source:z.string().min(1),targetAccountId:z.string().optional(),ratioNumerator:nonnegative.optional(),ratioDenominator:nonnegative.optional(),voidsId:z.string().optional()});
  const accounts=z.array(accountShape).safeParse(full.investmentAccounts), instruments=z.array(instrumentShape).safeParse(full.instruments), events=z.array(eventShape).safeParse(full.investmentEvents);
  if(!accounts.success||!instruments.success||!events.success)throw new BackupError("invalid_format","Invalid investment records.");
  const profileIds = new Set(registry.profiles.map(p => p.id));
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
  const priceShape=RecordShape.extend({instrumentId:z.string(),date:dateShape,price:nonnegative,source:z.string().min(1)});
  const observationShape=RecordShape.extend({accountId:z.string(),instrumentId:z.string(),date:dateShape,units:nonnegative,source:z.string().min(1)});
  const linkShape=RecordShape.extend({assetId:z.string(),accountId:z.string(),instrumentId:z.string()});
  const prices=z.array(priceShape).safeParse(full.investmentPrices), observations=z.array(observationShape).safeParse(full.holdingObservations), links=z.array(linkShape).safeParse(full.portfolioLinks);
  if(!prices.success||!observations.success||!links.success)throw new BackupError("invalid_format","Invalid portfolio intelligence records.");
  const assetIds = new Set(registry.assets.map(a => a.id));
  const linkAssets=new Set<string>(),linkPositions=new Set<string>();
  if(prices.data.some(p=>!instrumentIds.has(p.instrumentId))||observations.data.some(o=>!instrumentIds.has(o.instrumentId)||!accountIds.has(o.accountId)))throw new BackupError("invalid_format","Invalid portfolio observation reference.");
  for(const l of links.data){const key=JSON.stringify([l.accountId,l.instrumentId]);if(!assetIds.has(l.assetId)||!accountIds.has(l.accountId)||!instrumentIds.has(l.instrumentId)||linkAssets.has(l.assetId)||linkPositions.has(key))throw new BackupError("invalid_format","Invalid or duplicate portfolio link.");linkAssets.add(l.assetId);linkPositions.add(key);}
  const cashShape=RecordShape.extend({name:z.string(),kind:z.enum(["income","expense","tax","debt_payment","investment","withdrawal","transfer"]),amount:nonnegative,category:z.string(),date:dateShape,mode:z.enum(["actual","monthly_plan"]),endDate:dateShape.nullable().optional(),essential:z.boolean(),source:z.string()});
  const policyShape=RecordShape.extend({name:z.string(),kind:z.enum(["term_life","health","disability","other"]),provider:z.string(),cover:nonnegative,annualPremium:nonnegative,startDate:dateShape,endDate:dateShape,insured:z.string(),notes:z.string()});
  if(!z.array(cashShape).safeParse(full.cashFlowRecords).success||!z.array(policyShape).safeParse(full.protectionPolicies).success)throw new BackupError("invalid_format","Invalid planning records.");
  try{for(const row of full.cashFlowRecords as CashFlowRecord[])validateCashFlow(row);validateMonthlyPlanOverlap(full.cashFlowRecords as CashFlowRecord[]);const groups=new Map<string,CashFlowRecord[]>();for(const row of full.cashFlowRecords as CashFlowRecord[]){if(row.deletedAt||row.mode!=="actual")continue;const key=row.date.slice(0,7)+":"+row.kind;const group=groups.get(key)??[];group.push(row);groups.set(key,group);}if([...groups.values()].some(g=>g.length>1&&g.some(r=>r.source==="monthly wealth book")))throw new Error("Overlapping monthly totals and detailed cash-flow records.");for(const row of full.protectionPolicies as ProtectionPolicy[])validatePolicy(row);}catch(e){throw new BackupError("invalid_format","Invalid planning records: "+(e as Error).message);}
  const historicalShape=RecordShape.extend({month:z.string().refine(m=>/^\d{4}-\d{2}$/.test(m)&&isInvestmentDate(m+"-01")).optional(),subjectKey:nonempty,name:nonempty,kind:z.enum(["asset","liability","category"]),classKey:nonempty.optional(),value:nonnegative,supersedesId:nonempty.optional()});
  const historical=parseRows(historicalShape,full.monthlyObservations,"monthly observation");
  const historicalIds=new Map(historical.filter(r=>r.month!==undefined).map(r=>[r.id,r]));
  const successors=new Map<string,string>(),roots=new Map<string,string>();
  for(const r of historical){
    const key=JSON.stringify([r.month,r.subjectKey]);
    if(r.deletedAt||!Number.isSafeInteger(r.value)||!r.subjectKey.startsWith(r.kind+":")||r.subjectKey===r.kind+":"||(r.kind==="liability"?r.classKey!==undefined:!r.classKey)||r.kind==="category"&&r.subjectKey!=="category:"+r.classKey)throw new BackupError("invalid_format","Invalid historical balance observation.");
    if(r.month===undefined){
      if(r.supersedesId)throw new BackupError("invalid_format","An undated historical observation cannot revise another balance.");
      continue;
    }
    if(r.supersedesId){const p=historicalIds.get(r.supersedesId);if(!p||p.month!==r.month||p.subjectKey!==r.subjectKey||p.kind!==r.kind||p.classKey!==r.classKey||successors.has(p.id))throw new BackupError("invalid_format","Invalid historical revision chain.");successors.set(p.id,r.id);
    }else{if(roots.has(key))throw new BackupError("invalid_format","Duplicate historical balance root.");roots.set(key,r.id);}
  }
  // Every reachable chain is linear: each row has at most one predecessor and one successor.
  // A remaining row therefore belongs to a cycle. Count each revision once.
  let reachable=0;
  for(const root of roots.values())for(let id:string|undefined=root;id;id=successors.get(id))reachable++;
  if(reachable!==historicalIds.size)throw new BackupError("invalid_format","Cyclic historical revision.");
  try {
    const rows = full as unknown as { [K in keyof TableRecordMap]: TableRecordMap[K][] };
    const now = new Date();
    const asOf = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
    validateWealthRange({ classes: rows.assetClasses, assets: rows.assets, liabilities: rows.liabilities,
      valuations: rows.valuations, links: rows.portfolioLinks, instruments: rows.instruments,
      accounts: rows.investmentAccounts, events: rows.investmentEvents, prices: rows.investmentPrices }, asOf);
    validateHistoricalWealth(rows.snapshots, rows.monthlyObservations);
  } catch (error) { throw new BackupError("invalid_format", (error as Error).message); }
  const counts: Record<string, number> = {};
  for (const t of BACKUP_TABLES) counts[t] = full[t].length;
  return {
    envelope: { ...env, tables: full, checksum: await sha256Hex(stableStringify(full)), schemaVersion: DB_SCHEMA_VERSION },
    summary: { schemaVersion: env.schemaVersion, createdAt: env.createdAt, counts, undatedMonthlyObservations: historical.length - historicalIds.size },
  };
}

/** Replace ALL local data with the backup, atomically (all-or-nothing). */
export async function restoreBackup(db: WealthDb, json: string, expectedBaseline?: string): Promise<BackupSummary> {
  const { envelope, summary } = await inspectBackup(json);
  const tableObjs = BACKUP_TABLES.map((t) => db.table(t));
  await db.transaction("rw", tableObjs, async () => {
    if (expectedBaseline !== undefined && await readRestoreBaseline(db) !== expectedBaseline) {
      throw new Error("Local records changed during restore review. Open the backup again.");
    }
    for (const t of BACKUP_TABLES) {
      await db.table(t).clear();
      await db.table(t).bulkAdd(envelope.tables[t]);
    }
  });
  return summary;
}
