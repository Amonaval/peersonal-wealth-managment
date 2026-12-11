import { afterEach, beforeEach, expect, it } from "vitest";
import { WealthDb, createRepos, seedDefaults } from "@wealth/data";
import { paise } from "@wealth/domain";
import { latestValuations } from "@wealth/engine";
import { applyBalanceChanges, balanceValue, prepareBalanceChanges, prepareSplit, readBalanceRows, refineStartingBalance } from "./balanceUpdates";

let db:WealthDb;
const d=new Date();
const date=[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
beforeEach(async()=>{db=new WealthDb("balance-test-"+crypto.randomUUID());await db.open();await seedDefaults(db);});
afterEach(async()=>{await db.delete();});
async function fixture(){
  const r=createRepos(db);
  const a=await r.assets.create({name:"Bank savings",classKey:"cash",currency:"INR",liquidity:"liquid",tags:["quick-setup"]});
  await r.valuations.create({assetId:a.id,value:paise(5000000),asOf:"2025-01-01",kind:"estimated",source:"quick setup"});
  const b=await r.liabilities.create({name:"Loan",kind:"other",outstanding:paise(3000000),asOf:date,source:"synthetic",annualRatePct:8});
  return {a,b,r};
}

it("updates exact paise together, preserves asset history and loan metadata, and skips blanks",async()=>{
  const {a,b}=await fixture();
  const rows=await readBalanceRows(db,date);
  const updates=prepareBalanceChanges(rows,{["asset:"+a.id]:"65,000.27",["liability:"+b.id]:"0"});
  expect(updates.map(c=>c.value)).toEqual([6500027,0]);
  expect(await applyBalanceChanges(db,date,updates)).toBe(2);
  expect(await db.valuations.count()).toBe(2);
  expect((await db.liabilities.get(b.id))?.annualRatePct).toBe(8);
  const after=await readBalanceRows(db,date);
  expect(after.map(balanceValue)).toEqual([6500027,0]);
  expect(prepareBalanceChanges(after,{["asset:"+a.id]:" ",["liability:"+b.id]:"0"})).toEqual([]);
  expect(await db.snapshots.count()).toBe(0);
  expect(await db.transactions.count()).toBe(0);
});
it("rejects stale preview and rolls back all proposed changes",async()=>{
  const {a,b,r}=await fixture();
  const rows=await readBalanceRows(db,date);
  const changes=prepareBalanceChanges(rows,{["asset:"+a.id]:"60000",["liability:"+b.id]:"10000"});
  await r.liabilities.update(b.id,{outstanding:paise(2500000)},b.version);
  await expect(applyBalanceChanges(db,date,changes)).rejects.toThrow(/changed since review/);
  expect(await db.valuations.count()).toBe(1);
  expect((await db.liabilities.get(b.id))?.outstanding).toBe(2500000);
  expect(()=>prepareBalanceChanges(rows,{["asset:"+a.id]:"-1"})).toThrow();
});
it("rejects changed valuation and newly linked asset",async()=>{
  const {a,r}=await fixture();
  const rows=await readBalanceRows(db,date);
  const changes=prepareBalanceChanges(rows,{["asset:"+a.id]:"100"});
  await r.valuations.create({assetId:a.id,value:paise(123),asOf:date,kind:"manual",source:"newer"});
  await expect(applyBalanceChanges(db,date,changes)).rejects.toThrow(/changed since review/);
  const updated=await readBalanceRows(db,date);
  await db.portfolioLinks.add({id:"synthetic-link",version:1,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),assetId:a.id,accountId:"synthetic",instrumentId:"synthetic"});
  await expect(applyBalanceChanges(db,date,prepareBalanceChanges(updated,{["asset:"+a.id]:"200"}))).rejects.toThrow(/changed since review/);
});
it("rolls back individually valid amounts that exceed the household paise limit together",async()=>{
 const {a,b,r}=await fixture();
 const other=await r.assets.create({name:"Other bank",classKey:"cash",currency:"INR",liquidity:"liquid",tags:[]});
 await r.valuations.create({assetId:other.id,value:paise(1),asOf:"2025-01-01",kind:"manual",source:"test"});
 const rows=await readBalanceRows(db,date);
 const before=await db.valuations.toArray();
 const updates=prepareBalanceChanges(rows,{["asset:"+a.id]:"90071992547409.91",["liability:"+b.id]:"0"});
 await expect(applyBalanceChanges(db,date,updates)).rejects.toThrow(/supported amount range/);
 expect(await db.valuations.toArray()).toEqual(before);
 expect(await db.liabilities.get(b.id)).toEqual(b);
});
it("splits a starting aggregate without adding wealth or rewriting old observations",async()=>{
  const {a}=await fixture();
  const row=(await readBalanceRows(db,date)).find(r=>r.key==="asset:"+a.id)!;
  expect(row.canSplit).toBe(true);
  expect(()=>prepareSplit([{name:"A",amount:"100"},{name:"B",amount:"100"}],balanceValue(row)!)).toThrow(/exactly/);
  const parts=prepareSplit([{name:"Bank A",amount:"20000.05"},{name:"Bank B",amount:"29999.95"}],balanceValue(row)!);
  await refineStartingBalance(db,date,row,parts);
  const assets=await db.assets.toArray();
  expect(assets.map(x=>x.name).sort()).toEqual(["Bank A","Bank B"]);
  expect(assets.find(x=>x.id===a.id)?.notes).toContain("Earlier observations");
  const marks=await db.valuations.toArray();
  expect(marks).toHaveLength(3);
  expect([...latestValuations(marks,date).values()].reduce((s,v)=>s+v.value,0)).toBe(5000000);
  expect(latestValuations(marks,"2025-01-01").get(a.id)?.value).toBe(5000000);
  await expect(refineStartingBalance(db,date,row,parts)).rejects.toThrow(/changed since review/);
  expect(await db.assets.count()).toBe(2);
});

it("explicitly confirms older known unchanged marks once without changing wealth",async()=>{
 const {a}=await fixture();const rows=await readBalanceRows(db,date);const key="asset:"+a.id;
 const confirmed=prepareBalanceChanges(rows,{},[key],date);expect(confirmed).toHaveLength(1);
 expect(await applyBalanceChanges(db,date,confirmed)).toBe(1);
 const after=await readBalanceRows(db,date);const mark=latestValuations(await db.valuations.toArray(),date).get(a.id);
 expect(mark).toMatchObject({asOf:date,value:5000000,kind:"estimated",source:"monthly review confirmation"});
 expect(()=>prepareBalanceChanges(after,{},[key],date)).toThrow(/not eligible/);
 await expect(applyBalanceChanges(db,date,confirmed)).rejects.toThrow(/changed since review/);
});
