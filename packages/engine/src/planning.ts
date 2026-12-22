import { paise,roundPaise,isInvestmentDate,FLOW_KINDS,POLICY_KINDS,type Paise,type CashFlowRecord,type ProtectionPolicy } from "@wealth/domain";
const add=(...n:number[])=>paise(n.reduce((a,b)=>a+b,0));
function amount(n:number){if(!Number.isSafeInteger(n)||n<0)throw new Error("Enter a nonnegative amount in integer paise.");}
function positive(n:number){amount(n);if(n===0)throw new Error("Amount must be positive.");}
function monthKey(s:string){if(!/^\d{4}-\d{2}$/.test(s)||!isInvestmentDate(s+"-01"))throw new Error("Invalid month.");return s;}
export const QUICK_SETUP_PLAN_SOURCE="quick setup monthly total";
export function validateCashFlow(r:Pick<CashFlowRecord,"name"|"kind"|"amount"|"category"|"date"|"mode"|"endDate"|"essential"|"source">){
 if((r.mode==="actual"&&r.source==="monthly wealth book"||r.mode==="monthly_plan"&&r.source===QUICK_SETUP_PLAN_SOURCE)&&["income","expense","tax","debt_payment"].includes(r.kind))amount(r.amount);else positive(r.amount);if(!r.name.trim()||!r.category.trim()||!r.source.trim()||!FLOW_KINDS.includes(r.kind)||!isInvestmentDate(r.date)||!["actual","monthly_plan"].includes(r.mode))throw new Error("Invalid cash flow details.");
 if(r.endDate&&(!isInvestmentDate(r.endDate)||r.endDate<r.date||r.mode!=="monthly_plan"))throw new Error("Invalid plan end date.");
}
/** Starting totals must be edited, ended or archived before overlapping detail is added. */
export function validateMonthlyPlanOverlap(records:Pick<CashFlowRecord,"kind"|"mode"|"source"|"date"|"endDate"|"deletedAt">[]){
 const plans=records.filter(r=>!r.deletedAt&&r.mode==="monthly_plan");
 for(const total of plans.filter(r=>r.source===QUICK_SETUP_PLAN_SOURCE)){
  if(plans.some(r=>r!==total&&r.kind===total.kind&&r.date.slice(0,7)<=(total.endDate?.slice(0,7)??"9999-12")&&total.date.slice(0,7)<=(r.endDate?.slice(0,7)??"9999-12")))throw new Error("Starting monthly total overlaps another budget item. Edit, end or archive the starting total first.");
 }
}
export function validatePolicy(p:Pick<ProtectionPolicy,"name"|"kind"|"provider"|"cover"|"annualPremium"|"startDate"|"endDate"|"insured">){
 positive(p.cover);amount(p.annualPremium);
 if(!p.name.trim()||!p.provider.trim()||!p.insured.trim()||!POLICY_KINDS.includes(p.kind)||!isInvestmentDate(p.startDate)||!isInvestmentDate(p.endDate)||p.endDate<p.startDate)throw new Error("Invalid policy details.");
}
/** Monthly plans are never copied into actuals automatically; transfers excluded from both. */
export function cashFlowMonth(records:CashFlowRecord[],month:string,mode:CashFlowRecord["mode"]){
 monthKey(month);
 const rows=records.filter(r=>!r.deletedAt&&r.mode===mode&&(mode==="actual"?r.date.slice(0,7)===month:r.date.slice(0,7)<=month&&(!r.endDate||r.endDate.slice(0,7)>=month)));
 if(mode==="monthly_plan")validateMonthlyPlanOverlap(rows);
 for(const kind of ["income","expense","tax","debt_payment"] as const){
  const group=rows.filter(r=>r.kind===kind);
  if(mode==="actual"&&group.some(r=>r.source==="monthly wealth book")&&group.length>1)throw new Error("Monthly total overlaps detailed "+kind+" entries. Reconcile them before calculating.");
 }
 let income=paise(0),expense=paise(0),tax=paise(0),debt=paise(0),investment=paise(0),withdrawal=paise(0),essential=paise(0);
 const categories=new Map<string,Paise>();
 for(const r of rows){validateCashFlow(r);switch(r.kind){
  case "income":income=add(income,r.amount);break;
  case "expense":expense=add(expense,r.amount);if(r.essential)essential=add(essential,r.amount);categories.set(r.category,add(categories.get(r.category)??0,r.amount));break;
  case "tax":tax=add(tax,r.amount);break;
  case "debt_payment":debt=add(debt,r.amount);break;
  case "investment":investment=add(investment,r.amount);break;
  case "withdrawal":withdrawal=add(withdrawal,r.amount);break;
  case "transfer":break;
 }}
 const outgo=add(expense,tax,debt);
 const operatingSurplus=add(income,-outgo);
 const cashSurplus=paise(Number(BigInt(operatingSurplus)-BigInt(investment)+BigInt(withdrawal)));
 return {month,mode,rows,income,expense,tax,debt,investment,withdrawal,essential,outgo,operatingSurplus,cashSurplus,savingsRate:income>0?operatingSurplus/income:null,essentialOutgo: add(essential,debt),categories:[...categories].map(([name,value])=>({name,value})).sort((a,b)=>b.value-a.value)};
}
export function cashFlowHistory(records:CashFlowRecord[],endMonth:string,count:number,mode:CashFlowRecord["mode"]){
 monthKey(endMonth);if(!Number.isInteger(count)||count<1||count>120)throw new Error("History range must be 1–120 months.");
 const d=new Date(endMonth+"-01T00:00:00Z");d.setUTCMonth(d.getUTCMonth()-count+1);
 return Array.from({length:count},()=>{const month=d.toISOString().slice(0,7);d.setUTCMonth(d.getUTCMonth()+1);return cashFlowMonth(records,month,mode);});
}
export interface TaxBand{upTo:Paise|null;ratePct:number}
/** User-authored marginal schedule; does not encode any statutory regime. */
export function estimateIncomeTax(i:{income:Paise;deductions:Paise;bands:TaxBand[];surchargePct:number;cessPct:number;prepaid:Paise}){
 [i.income,i.deductions,i.prepaid].forEach(amount);
 if(!i.bands.length||i.bands.at(-1)?.upTo!==null)throw new Error("Final tax band must be unlimited.");
 const validRate=(n:number)=>Number.isFinite(n)&&n>=0&&n<=100;
 if(!validRate(i.surchargePct)||!validRate(i.cessPct))throw new Error("Invalid surcharge or cess.");
 const taxable=paise(Math.max(0,i.income-i.deductions));let lower=0,base=paise(0);
 const rows=i.bands.map((b,index)=>{if(!validRate(b.ratePct))throw new Error("Invalid marginal rate.");
  if(b.upTo===null&&index!==i.bands.length-1)throw new Error("Only final band may be unlimited.");
  if(b.upTo!==null){positive(b.upTo);if(b.upTo<=lower)throw new Error("Band limits must increase.");}
  const portion=paise(Math.max(0,Math.min(taxable,b.upTo??taxable)-lower));const tax=roundPaise(portion*b.ratePct/100);
  const row={from:paise(lower),to:b.upTo,portion,ratePct:b.ratePct,tax};base=add(base,tax);if(b.upTo!==null)lower=b.upTo;return row;
 });
 const surcharge=roundPaise(base*i.surchargePct/100),cess=roundPaise((base+surcharge)*i.cessPct/100),total=add(base,surcharge,cess);
 return {taxable,rows,base,surcharge,cess,total,balance:add(total,-i.prepaid),effectiveRate:i.income>0?total/i.income:null};
}
/** Read-only cash reserve stress: do not count investment returns or assume access. */
export function reserveScenario(i:{liquidReserve:Paise;essentialMonthly:Paise;remainingIncome:Paise;extraExpense:Paise;months:number}){
 [i.liquidReserve,i.essentialMonthly,i.remainingIncome,i.extraExpense].forEach(amount);
 if(!Number.isInteger(i.months)||i.months<0||i.months>60)throw new Error("Enter a whole number of months between 0 and 60.");
 const monthlyDraw=paise(Math.max(0,i.essentialMonthly-i.remainingIncome));
 const availableAfterExpense=paise(Math.max(0,i.liquidReserve-i.extraExpense));
 const immediateGap=paise(Math.max(0,i.extraExpense-i.liquidReserve));
 const reserveTarget=add(i.extraExpense,paise(monthlyDraw*i.months));
 return {monthlyDraw,availableAfterExpense,immediateGap,reserveTarget,reserveGap:paise(Math.max(0,reserveTarget-i.liquidReserve)),reserveCoverage:monthlyDraw>0?availableAfterExpense/monthlyDraw:null};
}
export function protectionNeeds(i:{annualFamilyNeed:Paise;years:number;debt:Paise;oneOffGoals:Paise;earmarkedAssets:Paise;existingLifeCover:Paise;healthTarget:Paise;existingHealthCover:Paise;liquidReserve:Paise;essentialMonthly:Paise;reserveMonths:number}){
 [i.annualFamilyNeed,i.debt,i.oneOffGoals,i.earmarkedAssets,i.existingLifeCover,i.healthTarget,i.existingHealthCover,i.liquidReserve,i.essentialMonthly].forEach(amount);
 if(!Number.isInteger(i.years)||i.years<0||i.years>60||!Number.isInteger(i.reserveMonths)||i.reserveMonths<0||i.reserveMonths>60)throw new Error("Invalid planning horizon.");
 const lifeNeed=paise(Math.max(0,add(i.annualFamilyNeed*i.years,i.debt,i.oneOffGoals,-i.earmarkedAssets)));
 const {reserveTarget,reserveGap,reserveCoverage}=reserveScenario({liquidReserve:i.liquidReserve,essentialMonthly:i.essentialMonthly,remainingIncome:paise(0),extraExpense:paise(0),months:i.reserveMonths});
 return {lifeNeed,lifeGap:paise(Math.max(0,lifeNeed-i.existingLifeCover)),healthGap:paise(Math.max(0,i.healthTarget-i.existingHealthCover)),reserveTarget,reserveGap,reserveCoverage};
}
