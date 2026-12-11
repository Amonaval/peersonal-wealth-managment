import { isInvestmentDate,paise,parseRupeesString,type CashFlowRecord,type Paise } from "@wealth/domain";
import { cashFlowMonth, validateCashFlow } from "@wealth/engine";
import { recordState } from "@wealth/data";
import { db,repos } from "./db";
import { today,wealthData,overview } from "./wealth";
import { applyBalanceChanges,readBalanceRows,prepareBalanceChanges,type BalanceRow } from "./balanceUpdates";

export type MonthlyData=Awaited<ReturnType<typeof readMonthlyBook>>;
export const flowKinds=["income","expense","tax","debt_payment"] as const;
export type MonthlyKind=typeof flowKinds[number];
export const flowLabels:Record<MonthlyKind,string>={income:"Income",expense:"Living expenses",tax:"Additional tax",debt_payment:"Loan payments"};
const source="monthly wealth book";
export function monthFlows(records:CashFlowRecord[],month:string,asOf=today()){
 const active=records.filter(r=>!r.deletedAt&&r.mode==="actual"&&r.date.slice(0,7)===month);
 return Object.fromEntries(flowKinds.map(k=>{
  const rows=active.filter(r=>r.kind===k);
  const posted=rows.filter(r=>r.date<=asOf);
  const overlap=rows.length>1&&rows.some(r=>r.source===source);
  let value:Paise|null=null;
  try{if(posted.length&&!overlap){posted.forEach(validateCashFlow);value=paise(Number(posted.reduce((s,r)=>s+BigInt(r.amount),0n)));}}catch{/* malformed/overflowing data remains unavailable */}
  return [k,{rows,value,editable:rows.length===0||rows.length===1&&posted[0]?.source===source}];
 })) as Record<MonthlyKind,{rows:CashFlowRecord[];value:Paise|null;editable:boolean}>;
}
export async function readMonthlyBook(date=today()){
 return db.transaction("r",db.tables,async()=>({wealth:await wealthData(),flows:await db.cashFlowRecords.toArray(),balances:await readBalanceRows(db,date),observations:await db.monthlyObservations.toArray()}));
}
export function monthlyHistory(data:MonthlyData){
 const byMonth=new Map<string,MonthlyData["wealth"]["snapshots"][number]>();
 for(const s of data.wealth.snapshots){if(s.date<=today())byMonth.set(s.date.slice(0,7),s);}
 return [...byMonth.values()].sort((a,b)=>b.date.localeCompare(a.date));
}
export function liveBook(data:MonthlyData,profile?:string){
 return overview(data.wealth,today(),profile);
}
export function prepareMonthlyFlows(records:CashFlowRecord[],month:string,draft:Partial<Record<MonthlyKind,string>>){
 const current=monthFlows(records,month);
 return flowKinds.flatMap(kind=>{
  const raw=draft[kind]?.trim();if(!raw)return [];
  const existing=current[kind];
  if(!existing.editable)throw new Error(flowLabels[kind]+" has detailed entries. Edit them in Income & spending.");
  const amount=parseRupeesString(raw);
  if(amount===null||amount<0)throw new Error("Check "+flowLabels[kind]+".");
  return amount===existing.value?[]:[{kind,amount,baseline:existing.rows}];
 });
}
export type ExpensePart={category:string;raw:string};
export function prepareExpenseBreakdown(parts:ExpensePart[],existing:ReturnType<typeof monthFlows>["expense"],explicitTotal?:string){
 if(!parts.length)return [];
 if(!existing.editable)throw new Error("Detailed expenses already exist. Edit them in Income & spending.");
 if(parts.length>20)throw new Error("Use at most 20 expense categories.");
 const result=parts.map(p=>{
  const category=p.category.trim(),amount=parseRupeesString(p.raw);
  if(!category||amount===null||amount<=0)throw new Error("Each expense category needs a name and a positive amount. Record a known zero as the monthly total.");
  return {category,amount};
 });
 if(new Set(result.map(p=>p.category.toLowerCase())).size!==result.length)throw new Error("Use distinct expense categories.");
 const sum=paise(Number(result.reduce((n,p)=>n+BigInt(p.amount),0n)));
 const entered=Boolean(explicitTotal?.trim());
 const target=entered?parseRupeesString(explicitTotal!):existing.value;
 if(entered&&(target===null||target<0))throw new Error("Check living expenses total.");
 if(target!==null&&sum!==target)throw new Error("Expense categories must add up to the reviewed living expenses total.");
 return result;
}
export async function saveMonthlyBook(date:string,rows:BalanceRow[],balanceDraft:Record<string,string>,originalFlows:CashFlowRecord[],flowDraft:Partial<Record<MonthlyKind,string>>,month=date.slice(0,7),confirmed:readonly string[]=[],expenseParts:ExpensePart[]=[]){
 if(date!==today()||!/^\d{4}-\d{2}$/.test(month)||!isInvestmentDate(month+"-01")||month>date.slice(0,7))throw new Error("Reopen the sheet before saving.");
 const changes=prepareBalanceChanges(rows,balanceDraft,confirmed,date);
 const reviewedExpenses=monthFlows(originalFlows,month,date).expense;
 const parts=prepareExpenseBreakdown(expenseParts,reviewedExpenses,flowDraft.expense);
 const flows=prepareMonthlyFlows(originalFlows,month,parts.length?{...flowDraft,expense:undefined}:flowDraft);
 if(month!==date.slice(0,7)&&changes.length)throw new Error("Historical balance captures cannot be edited.");
 return db.transaction("rw",db.tables,async()=>{
  const current=monthFlows(await db.cashFlowRecords.toArray(),month,date);
  for(const f of flows){
   if(!current[f.kind].editable||recordState(current[f.kind].rows)!==recordState(f.baseline))throw new Error("Cash-flow records changed. Reopen the sheet; nothing was saved.");
  }
  if(parts.length&&(!current.expense.editable||recordState(current.expense.rows)!==recordState(reviewedExpenses.rows)))throw new Error("Expense records changed. Reopen the sheet; nothing was saved.");
  await applyBalanceChanges(db,date,changes);
  if(parts.length){
   const previous=reviewedExpenses.rows[0];
   if(previous)await repos.cashFlowRecords.remove(previous.id,previous);
   for(const p of parts){
    const fields={name:p.category+" — monthly expense",kind:"expense" as const,amount:p.amount,category:p.category,date:month===date.slice(0,7)?date:month+"-01",mode:"actual" as const,essential:false,source:"monthly review category"};
    validateCashFlow(fields);await repos.cashFlowRecords.create(fields);
   }
  }
  for(const f of flows){
   const fields={name:flowLabels[f.kind]+" — monthly total",kind:f.kind,amount:f.amount,category:"Monthly total",date:month===date.slice(0,7)?date:month+"-01",mode:"actual" as const,essential:false,source};
   validateCashFlow(fields);
   const previous=f.baseline[0];
   if(previous)await repos.cashFlowRecords.update(previous.id,fields,previous);
   else await repos.cashFlowRecords.create(fields);
  }
  if(flows.length||parts.length){
   try{cashFlowMonth(await db.cashFlowRecords.toArray(),month,"actual");}
   catch(error){if(error instanceof RangeError)throw new Error("Combined monthly cash flow exceeds the supported amount range. Nothing was saved.");throw error;}
  }
  return changes.length+flows.length+parts.length;
 });
}
