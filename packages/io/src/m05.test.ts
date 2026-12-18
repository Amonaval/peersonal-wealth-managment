import { expect,it } from "vitest";
import { WealthDb,createRepos,seedDefaults } from "@wealth/data";
import { fromRupees as r } from "@wealth/domain";
import { createBackup,inspectBackup,restoreBackup } from "./index";
import { sha256Hex,stableStringify } from "./hash";
it("migrates a v3 backup and retains prior records",async()=>{
 const db=new WealthDb("m05-migrate");await db.open();await seedDefaults(db);
 try{const env=await createBackup(db);const tables:Record<string,unknown[]>={...env.tables};delete tables.cashFlowRecords;delete tables.protectionPolicies;delete tables.monthlyObservations;
 const p=await inspectBackup(JSON.stringify({...env,schemaVersion:3,tables,checksum:await sha256Hex(stableStringify(tables))}));
 expect(p.envelope.schemaVersion).toBe(5);expect(p.envelope.tables.cashFlowRecords).toEqual([]);expect(p.envelope.tables.profiles).toEqual(env.tables.profiles);expect(p.envelope.tables.monthlyObservations).toEqual([]);
 }finally{await db.delete();}
});
it("lossless planning backup, including archives; rejects checksummed invalid planning data",async()=>{
 const db=new WealthDb("m05-source"),target=new WealthDb("m05-target");await db.open();await target.open();await seedDefaults(db);
 try{const repos=createRepos(db);const a=await repos.cashFlowRecords.create({name:"Salary",kind:"income",amount:r(100000),category:"Employment",date:"2026-01-01",mode:"monthly_plan",essential:false,source:"test"});
 await repos.protectionPolicies.create({name:"Term",kind:"term_life",provider:"Synthetic",cover:r(1000000),annualPremium:r(10000),startDate:"2026-01-01",endDate:"2030-01-01",insured:"Example",notes:""});
 await repos.cashFlowRecords.remove(a.id);const env=await createBackup(db);
 await restoreBackup(target,JSON.stringify(env));expect(await target.cashFlowRecords.toArray()).toEqual(await db.cashFlowRecords.toArray());expect(await target.protectionPolicies.toArray()).toEqual(await db.protectionPolicies.toArray());
 const tables={...env.tables,cashFlowRecords:[{...a,amount:-1}]};await expect(restoreBackup(target,JSON.stringify({...env,tables,checksum:await sha256Hex(stableStringify(tables))}))).rejects.toThrow(/planning records/i);expect(await target.cashFlowRecords.toArray()).toEqual(await db.cashFlowRecords.toArray());
 }finally{await db.delete();await target.delete();}
});


it("round-trips known-zero starting budget and rejects overlapping verified backup",async()=>{
 const db=new WealthDb("sj04-plan-backup"),target=new WealthDb("sj04-plan-restore");await db.open();await target.open();await seedDefaults(db);
 try{
  const repos=createRepos(db);
  const total=await repos.cashFlowRecords.create({name:"EMIs",kind:"debt_payment",amount:r(0),category:"Starting monthly total",date:"2026-12-01",mode:"monthly_plan",essential:false,source:"quick setup monthly total"});
  const env=await createBackup(db);
  await restoreBackup(target,JSON.stringify(env));
  expect(await target.cashFlowRecords.toArray()).toEqual([total]);
  const tables={...env.tables,cashFlowRecords:[total,{...total,id:"detail",source:"Manual",amount:r(100),date:"2027-01-01"}]};
  await expect(restoreBackup(target,JSON.stringify({...env,tables,checksum:await sha256Hex(stableStringify(tables))}))).rejects.toThrow(/overlaps/);
  expect(await target.cashFlowRecords.toArray()).toEqual([total]);
 }finally{await db.delete();await target.delete();}
});
