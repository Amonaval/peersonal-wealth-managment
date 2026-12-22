import { expect,it } from "vitest";
import { fromRupees as r,type CashFlowRecord } from "@wealth/domain";
import { cashFlowMonth,cashFlowHistory,estimateIncomeTax,protectionNeeds,reserveScenario,validateCashFlow,validateMonthlyPlanOverlap,QUICK_SETUP_PLAN_SOURCE } from "./planning";
const meta={id:"x",version:1,createdAt:"2026-01-01",updatedAt:"2026-01-01"};
const row=(kind:CashFlowRecord["kind"],amount:number,extra:Partial<CashFlowRecord>={}):CashFlowRecord=>({...meta,id:kind,name:kind,category:"test",kind,amount:r(amount),date:"2026-01-15",mode:"actual",essential:kind==="expense",source:"test",...extra});
it("separates consumption, debt, taxes, investment, redemption and transfers",()=>{
 const m=cashFlowMonth([row("income",100000),row("expense",30000),row("tax",10000),row("debt_payment",15000),row("investment",20000),row("withdrawal",5000),row("transfer",1000000)],"2026-01","actual");
 expect(m.operatingSurplus).toBe(r(45000));expect(m.cashSurplus).toBe(r(30000));expect(m.essentialOutgo).toBe(r(45000));expect(m.savingsRate).toBe(.45);
});
it("recurring plan is not actual; end month is inclusive and archived records excluded",()=>{
 const records=[row("income",100000,{mode:"monthly_plan",endDate:"2026-03-01"}),row("expense",500,{deletedAt:"2026-01-20"})];
 expect(cashFlowMonth(records,"2026-03","monthly_plan").income).toBe(r(100000));
 expect(cashFlowMonth(records,"2026-04","monthly_plan").income).toBe(0);
 expect(cashFlowMonth(records,"2026-01","actual").rows).toHaveLength(0);
 expect(cashFlowHistory(records,"2026-03",3,"monthly_plan").map(x=>x.month)).toEqual(["2026-01","2026-02","2026-03"]);
});
it("rejects negative amounts and invalid recurring ranges",()=>{
 expect(()=>validateCashFlow(row("income",-1))).toThrow();
 expect(()=>validateCashFlow(row("income",1,{mode:"monthly_plan",endDate:"2025-01-01"}))).toThrow();
});
it("applies marginal bands and assumed surcharge/cess to base tax",()=>{
 const m=estimateIncomeTax({income:r(1500000),deductions:r(100000),bands:[{upTo:r(300000),ratePct:0},{upTo:r(700000),ratePct:10},{upTo:null,ratePct:20}],surchargePct:10,cessPct:4,prepaid:r(100000)});
 expect(m.taxable).toBe(r(1400000));expect(m.base).toBe(r(180000));expect(m.surcharge).toBe(r(18000));expect(m.cess).toBe(r(7920));expect(m.balance).toBe(r(105920));
});
it("rejects unordered bands and reports zero income rate as unavailable",()=>{
 const i={income:r(0),deductions:r(0),prepaid:r(0),surchargePct:0,cessPct:0};
 expect(()=>estimateIncomeTax({...i,bands:[{upTo:r(500000),ratePct:0},{upTo:r(100000),ratePct:10},{upTo:null,ratePct:20}]})).toThrow();
 expect(estimateIncomeTax({...i,bands:[{upTo:null,ratePct:20}]}).effectiveRate).toBeNull();
});
it("protection needs stay independent and reserves have no zero denominator",()=>{
 const p=protectionNeeds({annualFamilyNeed:r(600000),years:10,debt:r(1000000),oneOffGoals:r(500000),earmarkedAssets:r(1500000),existingLifeCover:r(2000000),healthTarget:r(1000000),existingHealthCover:r(400000),liquidReserve:r(100000),essentialMonthly:r(50000),reserveMonths:6});
 expect(p.lifeNeed).toBe(r(6000000));expect(p.lifeGap).toBe(r(4000000));expect(p.healthGap).toBe(r(600000));expect(p.reserveGap).toBe(r(200000));expect(p.reserveCoverage).toBe(2);
});

it("keeps known-zero monthly totals and rejects duplicate detail",()=>{
 const total=row("income",0,{source:"monthly wealth book"});
 expect(cashFlowMonth([total],"2026-01","actual").rows).toHaveLength(1);
 expect(()=>cashFlowMonth([total,row("income",100)],"2026-01","actual")).toThrow(/overlaps/);
 expect(()=>validateCashFlow(row("expense",0))).toThrow();
});


it("preserves explicit zero and rejects overlapping starting budget totals",()=>{
 const total=row("expense",0,{mode:"monthly_plan",source:QUICK_SETUP_PLAN_SOURCE});
 expect(()=>validateCashFlow(total)).not.toThrow();
 const detail=row("expense",100,{mode:"monthly_plan",date:"2026-02-01"});
 expect(()=>validateMonthlyPlanOverlap([total,detail])).toThrow(/overlaps/);
 expect(()=>validateMonthlyPlanOverlap([{...total,endDate:"2026-01-31"},detail])).not.toThrow();
 expect(()=>validateMonthlyPlanOverlap([{...total,deletedAt:"2026-01-15"},detail])).not.toThrow();
 expect(cashFlowMonth([total],"2026-01","actual").rows).toHaveLength(0);
 expect(cashFlowMonth([total],"2026-01","monthly_plan").rows).toHaveLength(1);
});

it("models interrupted income and one-off costs without negative reserves or a false finite runway",()=>{
 const base={liquidReserve:r(180000),essentialMonthly:r(40000),remainingIncome:r(0),extraExpense:r(0),months:6};
 expect(reserveScenario(base)).toMatchObject({reserveCoverage:4.5,reserveTarget:r(240000),reserveGap:r(60000)});
 expect(reserveScenario({...base,remainingIncome:r(10000),extraExpense:r(20000)})).toMatchObject({monthlyDraw:r(30000),availableAfterExpense:r(160000),reserveTarget:r(200000),reserveGap:r(20000)});
 expect(reserveScenario({...base,remainingIncome:r(40000),extraExpense:r(200000)})).toMatchObject({reserveCoverage:null,availableAfterExpense:0,immediateGap:r(20000),reserveGap:r(20000)});
 expect(reserveScenario({...base,liquidReserve:r(0)}).reserveCoverage).toBe(0);
 expect(reserveScenario({...base,essentialMonthly:r(0)}).reserveCoverage).toBeNull();
 expect(()=>reserveScenario({...base,remainingIncome:r(-1)})).toThrow();
 expect(()=>reserveScenario({...base,months:1.5})).toThrow();
 expect(()=>reserveScenario({...base,months:61})).toThrow();
 expect(()=>reserveScenario({...base,essentialMonthly:r(9000000000000),months:60})).toThrow();
});
