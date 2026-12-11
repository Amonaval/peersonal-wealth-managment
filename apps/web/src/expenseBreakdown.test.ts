import { expect,it } from "vitest";
import { seedDefaults } from "@wealth/data";
import { paise } from "@wealth/domain";
import { db, repos } from "./db";
import { prepareExpenseBreakdown, readMonthlyBook, saveMonthlyBook } from "./monthlyBook";
import { today } from "./wealth";
const parts=[{category:"Food",raw:"20"},{category:"Travel",raw:"10"}];
it("requires reconciled totals and never replaces detailed expenses",()=>{
 expect(prepareExpenseBreakdown(parts,{rows:[],value:paise(3000),editable:true})).toEqual([{category:"Food",amount:2000},{category:"Travel",amount:1000}]);
 expect(()=>prepareExpenseBreakdown(parts,{rows:[],value:paise(4000),editable:true})).toThrow(/add up/);
 expect(()=>prepareExpenseBreakdown(parts,{rows:[],value:paise(3000),editable:false})).toThrow(/Detailed/);
 expect(()=>prepareExpenseBreakdown([...parts,{category:"food",raw:"1"}],{rows:[],value:null,editable:true})).toThrow(/distinct/);
 expect(()=>prepareExpenseBreakdown([{category:"Food",raw:"0"}],{rows:[],value:paise(0),editable:true})).toThrow(/known zero as the monthly total/);
});

it("replaces a summary once across simultaneous reviews and preserves its tombstone", async () => {
 await db.open();
 await seedDefaults(db);
 try {
  const date = today();
  const total = await repos.cashFlowRecords.create({ name:"Living expenses", category:"Monthly total", kind:"expense", amount:paise(3000), date, mode:"actual", essential:false, source:"monthly wealth book" });
  const baseline = await readMonthlyBook();
  const save = () => saveMonthlyBook(date, baseline.balances, {}, baseline.flows, {}, date.slice(0,7), [], parts);
  const results = await Promise.allSettled([save(), save()]);
  expect(results.filter(result => result.status === "fulfilled")).toHaveLength(1);
  expect(results).toContainEqual({ status:"rejected", reason:expect.objectContaining({ message:expect.stringMatching(/Expense records changed/) }) });
  expect(await repos.cashFlowRecords.get(total.id)).toMatchObject({ amount:3000, version:2, deletedAt:expect.any(String) });
  expect((await repos.cashFlowRecords.list()).map(row => [row.category,row.amount]).sort()).toEqual([["Food",2000],["Travel",1000]]);
 } finally { await db.delete(); }
});

it("rolls back balance edits and category replacement when combined outgo exceeds the safe range", async () => {
 await db.open();
 await seedDefaults(db);
 try {
  const date = today();
  const asset = await repos.assets.create({ name:"Bank", classKey:"cash", currency:"INR", liquidity:"liquid", tags:[] });
  await repos.valuations.create({ assetId:asset.id, asOf:date, value:paise(10), kind:"manual", source:"test" });
  const expense = await repos.cashFlowRecords.create({ name:"Living expenses", category:"Monthly total", kind:"expense", amount:paise(3000), date, mode:"actual", essential:false, source:"monthly wealth book" });
  await repos.cashFlowRecords.create({ name:"Loan payments", category:"Monthly total", kind:"debt_payment", amount:paise(Number.MAX_SAFE_INTEGER-3000), date, mode:"actual", essential:false, source:"monthly wealth book" });
  const baseline = await readMonthlyBook();
  await expect(saveMonthlyBook(date, baseline.balances, { ["asset:"+asset.id]:"10.01" }, baseline.flows, {expense:"30.01"}, date.slice(0,7), [], [{category:"Food",raw:"30.01"}])).rejects.toThrow(/Combined monthly cash flow/);
  expect(await db.valuations.toArray()).toEqual(baseline.wealth.valuations);
  expect(await db.cashFlowRecords.toArray()).toEqual(baseline.flows);
  expect(await repos.cashFlowRecords.get(expense.id)).toEqual(expense);
 } finally { await db.delete(); }
});
