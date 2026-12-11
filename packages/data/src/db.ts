import Dexie, { type Table } from "dexie";
import type { TableRecordMap } from "@wealth/domain";

/** Current Dexie schema version. Bump together with a schema declaration below and docs/ARCHITECTURE.md. */
export const DB_SCHEMA_VERSION = 5;

export class WealthDb extends Dexie {
  profiles!: Table<TableRecordMap["profiles"], string>;
  assetClasses!: Table<TableRecordMap["assetClasses"], string>;
  assets!: Table<TableRecordMap["assets"], string>;
  valuations!: Table<TableRecordMap["valuations"], string>;
  liabilities!: Table<TableRecordMap["liabilities"], string>;
  ownerships!: Table<TableRecordMap["ownerships"], string>;
  transactions!: Table<TableRecordMap["transactions"], string>;
  importBatches!: Table<TableRecordMap["importBatches"], string>;
  snapshots!: Table<TableRecordMap["snapshots"], string>;

  investmentAccounts!: Table<TableRecordMap["investmentAccounts"], string>;
  instruments!: Table<TableRecordMap["instruments"], string>;
  investmentEvents!: Table<TableRecordMap["investmentEvents"], string>;

  investmentPrices!: Table<TableRecordMap["investmentPrices"], string>;
  holdingObservations!: Table<TableRecordMap["holdingObservations"], string>;
  portfolioLinks!: Table<TableRecordMap["portfolioLinks"], string>;

  cashFlowRecords!: Table<TableRecordMap["cashFlowRecords"], string>;
  protectionPolicies!: Table<TableRecordMap["protectionPolicies"], string>;
  monthlyObservations!: Table<TableRecordMap["monthlyObservations"], string>;

  constructor(name = "wealth-os") {
    super(name);
    this.version(1).stores({
      profiles: "id, relation",
      assetClasses: "id, &key, parentKey",
      assets: "id, classKey, deletedAt",
      valuations: "id, assetId, asOf, [assetId+asOf]",
      liabilities: "id, kind, deletedAt",
      ownerships: "id, subjectId, profileId, [subjectType+subjectId]",
      transactions: "id, assetId, date, importBatchId",
      importBatches: "id, fileHash",
      snapshots: "id, &date",
    });
    this.version(2).stores({ investmentAccounts: "id, profileId", instruments: "id, &key", investmentEvents: "id, accountId, instrumentId, date, &[accountId+externalId]" });
    this.version(3).stores({ investmentPrices: "id, instrumentId, date", holdingObservations: "id, accountId, instrumentId, date", portfolioLinks: "id, &assetId, &[accountId+instrumentId]" });
    this.version(4).stores({cashFlowRecords:"id, date, mode, kind",protectionPolicies:"id, kind, endDate"});
    this.version(5).stores({monthlyObservations:"id, month, [month+subjectKey]"});
  }
}
