import type { CashFlowRecord, ProtectionPolicy } from "./planning";
import type { InvestmentAccount, Instrument, InvestmentEvent, InvestmentPrice, HoldingObservation, PortfolioLink } from "./investment";
import type { Paise } from "./money";

/** ISO calendar date, `YYYY-MM-DD` (no time zone). */
export type IsoDate = string;
/** ISO-8601 instant, e.g. 2026-04-01T10:00:00.000Z */
export type IsoDateTime = string;

/** Fields on every persisted record. Enables auditing, conflict detection and tombstone sync later. */
export interface RecordMeta {
  id: string; // UUIDv7
  version: number; // incremented on every write
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
  /** Tombstone: soft-deleted when set. Never physically deleted by normal flows. */
  deletedAt?: IsoDateTime | null;
}

export type Liquidity = "liquid" | "semi_liquid" | "illiquid";
export type ValuationKind = "market" | "estimated" | "manual" | "imported";

export interface Profile extends RecordMeta {
  name: string;
  relation: "self" | "spouse" | "child" | "parent" | "other";
}

/** Extensible asset class registry entry. Built-in classes are seeded; users can add custom ones. */
export interface AssetClassDef extends RecordMeta {
  key: string; // stable slug, e.g. "equity", "gold.jewellery"
  name: string;
  parentKey?: string | null;
  builtIn: boolean;
  /** How assets of this class are valued; determines which return formula applies (see calc catalogue). */
  valuationMethod: "market_price" | "manual" | "accrual" | "none";
  /** Insurance coverage is tracked but must never count towards net worth. */
  countsTowardsNetWorth: boolean;
}

export interface Asset extends RecordMeta {
  name: string;
  classKey: string;
  currency: "INR";
  acquisitionDate?: IsoDate | null;
  acquisitionCost?: Paise | null;
  liquidity: Liquidity;
  taxClass?: string | null; // reference-data key, resolved by date at calculation time
  tags: string[];
  notes?: string | null;
}

/** A dated value for an asset. Manual valuations always retain source + date. */
export interface Valuation extends RecordMeta {
  assetId: string;
  value: Paise;
  asOf: IsoDate;
  kind: ValuationKind;
  source: string; // free text or provenance key (e.g. "user", "import:batchId")
}

export type LiabilityKind = "home_loan" | "vehicle_loan" | "personal_loan" | "credit_card" | "education_loan" | "other";

export interface Liability extends RecordMeta {
  name: string;
  kind: LiabilityKind;
  outstanding: Paise;
  asOf: IsoDate;
  annualRatePct?: number | null;
  source: string;
  notes?: string | null;
}

/**
 * Ownership shares in basis points (10000 = 100%). Roles are distinct on purpose:
 * legal title, economic benefit and tax attribution can differ (e.g. gifted/clubbed assets).
 * For each (subject, role) the shares must sum to 10000.
 */
export interface Ownership extends RecordMeta {
  subjectType: "asset" | "liability";
  subjectId: string;
  profileId: string;
  legalBps: number;
  economicBps: number;
  taxBps: number;
}

export type TransactionType =
  | "buy" | "sell" | "transfer_in" | "transfer_out" | "dividend" | "interest"
  | "bonus" | "split" | "merger" | "rights" | "fee" | "contribution" | "withdrawal";

/** Append-only. Corrections are made with adjusting entries (`reversesId`), never edits. */
export interface Transaction extends RecordMeta {
  assetId: string;
  accountId?: string | null;
  type: TransactionType;
  date: IsoDate;
  quantity?: number | null;
  amount: Paise; // signed cash effect on the user: outflow negative
  charges?: Paise | null;
  reversesId?: string | null;
  importBatchId?: string | null;
  source: string;
}

export interface ImportBatch extends RecordMeta {
  adapter: string;
  adapterVersion: string;
  fileName: string;
  fileHash: string; // for idempotency: same file hash is detected before applying
  rowCount: number;
  acceptedCount: number;
  rejectedCount: number;
  log: string[];
}

/** Frozen evidence of what was counted at capture time, not historical replay. */
export interface SnapshotAccount {
  id: string;
  name: string;
  kind: "asset" | "liability";
  classKey?: string;
  value: Paise;
  asOf?: IsoDate;
}
export interface SnapshotScope {
  accounts: SnapshotAccount[];
  totalAssets: Paise;
  totalLiabilities: Paise;
  netWorth: Paise;
  byClass: Record<string,Paise>;
}
export interface SnapshotDetails {
  household: SnapshotScope;
  profiles: {id:string;name:string;scope:SnapshotScope}[];
}
export interface Snapshot extends RecordMeta {
  date: IsoDate;
  netWorth: Paise;
  totalAssets: Paise;
  totalLiabilities: Paise;
  byClass: Record<string, Paise>;
  completeness: number; // 0..1: share of assets that had a valuation
  details?: SnapshotDetails; // optional on older captures
}

/** Append-only, user-reported historical household sheet cell. Never a live valuation. */
export interface MonthlyObservation extends RecordMeta {
  /** Earlier sheet builds could save an observation without its reporting month. */
  month?: string;
  subjectKey: string;
  name: string;
  kind: "asset" | "liability" | "category";
  classKey?: string;
  value: Paise;
  supersedesId?: string;
}

export const BACKUP_TABLES = [
  "profiles",
  "assetClasses",
  "assets",
  "valuations",
  "liabilities",
  "ownerships",
  "transactions",
  "importBatches",
  "snapshots",
  "investmentAccounts",
  "instruments",
  "investmentEvents",
  "investmentPrices",
  "holdingObservations",
  "portfolioLinks",
  "cashFlowRecords",
  "protectionPolicies",
  "monthlyObservations",
] as const;
export type BackupTable = (typeof BACKUP_TABLES)[number];

export type TableRecordMap = {
  profiles: Profile;
  assetClasses: AssetClassDef;
  assets: Asset;
  valuations: Valuation;
  liabilities: Liability;
  ownerships: Ownership;
  transactions: Transaction;
  importBatches: ImportBatch;
  snapshots: Snapshot;
  investmentAccounts: InvestmentAccount;
  instruments: Instrument;
  investmentEvents: InvestmentEvent;
  investmentPrices: InvestmentPrice;
  holdingObservations: HoldingObservation;
  portfolioLinks: PortfolioLink;
  cashFlowRecords: CashFlowRecord;
  protectionPolicies: ProtectionPolicy;
  monthlyObservations: MonthlyObservation;
};
