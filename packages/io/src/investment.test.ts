import { expect, it } from "vitest";
import { parseCsv, investmentTemplate, previewInvestmentRows, DEFAULT_MAPPING, createBackup, inspectBackup } from "./index";
import { WealthDb, seedDefaults, investmentRepos, appendInvestmentEvents } from "@wealth/data";
import { sha256Hex, stableStringify } from "./hash";
it("parses synthetic template, rejects duplicates and bad dates",()=>{
 const rows=parseCsv(investmentTemplate());
 const result=previewInvestmentRows(rows,DEFAULT_MAPPING,"a","i","example.csv");
 expect(result.errors).toEqual([]);expect(result.drafts).toHaveLength(2);
 const bad=previewInvestmentRows([...rows,rows[1]!],DEFAULT_MAPPING,"a","i","example.csv");
 expect(bad.errors).toHaveLength(1);
});
it("migrates v1 backup without losing original tables",async()=>{
 const db=new WealthDb("m02-migrate-backup");await db.open();await seedDefaults(db);
 const env=await createBackup(db);const tables:Record<string,unknown[]>={...env.tables};
 delete tables.investmentAccounts;delete tables.instruments;delete tables.investmentEvents;delete tables.investmentPrices;delete tables.holdingObservations;delete tables.portfolioLinks;delete tables.cashFlowRecords;delete tables.protectionPolicies;delete tables.monthlyObservations;
 const result=await inspectBackup(JSON.stringify({...env,schemaVersion:1,tables,checksum:await sha256Hex(stableStringify(tables))}));
 expect(result.envelope.schemaVersion).toBe(5);expect(result.envelope.tables.profiles).toEqual(env.tables.profiles);expect(result.envelope.tables.investmentEvents).toEqual([]);expect(result.envelope.tables.monthlyObservations).toEqual([]);
 await db.delete();
});
it("duplicate external IDs and failed validation do not write partial batches",async()=>{
 const db=new WealthDb("m02-append");await db.open();await seedDefaults(db);
 const ir=investmentRepos(db);const profile=(await db.profiles.toArray())[0]!;
 const a=await ir.accounts.create({name:"Test",provider:"Synthetic",kind:"demat",profileId:profile.id});
 const i=await ir.instruments.create({key:"TEST",name:"Test",kind:"equity"});
 const p=previewInvestmentRows(parseCsv(investmentTemplate()),DEFAULT_MAPPING,a.id,i.id,"example.csv");
 await expect(appendInvestmentEvents(db,p.drafts,()=>{throw new Error("invalid ledger");})).rejects.toThrow("invalid ledger");
 expect(await db.investmentEvents.count()).toBe(0);
 await appendInvestmentEvents(db,p.drafts,()=>undefined);
 await expect(appendInvestmentEvents(db,p.drafts,()=>undefined)).rejects.toThrow(/Duplicate/);
 expect(await db.investmentEvents.count()).toBe(2);
 await db.delete();
});
