import { expect,it } from "vitest";
import { db } from "./db";
import { readMonthlyBook } from "./monthlyBook";
import { today } from "./wealth";
import { seedDefaults } from "@wealth/data";
import { paise,type MonthlyObservation } from "@wealth/domain";
import { historicalView,pasteRectangle,latestObservations,saveSheet } from "./sheetModel";
const row=(id:string,value:number,extra:Partial<MonthlyObservation>={}):MonthlyObservation=>({id,version:1,createdAt:"2026-12-11T00:00:00Z",updatedAt:"2026-12-11T00:00:00Z",month:"2026-11",subjectKey:"asset:a",name:"Savings",kind:"asset",classKey:"cash",value:paise(value),...extra});
it("historical revision replaces prior value and category override never adds twice",()=>{
 const a=row("a",100),b=row("b",200,{supersedesId:"a"}),c=row("c",300,{kind:"category",subjectKey:"category:cash"});
 expect(latestObservations([a,b],"2026-11").get("asset:a")?.value).toBe(200);
 expect(historicalView(undefined,[a,b,c],"2026-11").netWorth).toBe(300);
 expect(historicalView(undefined,[a,b],"2026-10").hasAssets).toBe(false);
});
it("rejects conflicting revision tips and malformed rectangular paste",()=>{
 expect(()=>latestObservations([row("a",1),row("b",2)],"2026-11")).toThrow();
 expect(pasteRectangle("100\t200\r\n0\t300")).toEqual([["100","200"],["0","300"]]);
 expect(()=>pasteRectangle("1\t2\n3")).toThrow();
});

it("persists historical category month, exact values and revisions in actual IndexedDB transaction",async()=>{
 await db.open();
 try{
  await seedDefaults(db);
  const date=today(),d=new Date(date.slice(0,7)+"-01T00:00:00Z");d.setUTCMonth(d.getUTCMonth()-1);const month=d.toISOString().slice(0,7);
  const prior=await readMonthlyBook();
  const edits=[{month,key:"category:cash",raw:"123456.78"},{month,key:"category:ppf",raw:"150000"},{month,key:"flow:expense",raw:"0"}];
  const saved=await saveSheet(prior,date,edits);
  expect(saved.count).toBe(3);
  const observations=await db.monthlyObservations.toArray();
  expect(observations).toHaveLength(2);
  expect(observations.every(r=>r.month===month)).toBe(true);
  expect(historicalView(undefined,observations,month).netWorth).toBe(27345678);
  expect(await db.valuations.count()).toBe(0);
  const revised=await saveSheet(await readMonthlyBook(),date,[{month,key:"category:cash",raw:"125000.01"}]);
  expect(revised.count).toBe(1);
  const rows=await db.monthlyObservations.toArray();
  expect(rows).toHaveLength(3);
  expect(latestObservations(rows,month).get("category:cash")?.value).toBe(12500001);
  expect(rows.filter(r=>r.supersedesId)).toHaveLength(1);
  await expect(saveSheet(prior,date,[{month,key:"category:cash",raw:"2"}])).rejects.toThrow(/changed/);
  expect(await db.monthlyObservations.count()).toBe(3);
 }finally{await db.delete();}
});
