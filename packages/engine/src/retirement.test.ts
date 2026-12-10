import { expect,it } from "vitest";
import { fromRupees as r } from "@wealth/domain";
import { projectRetirement,requiredAccessible,sequenceStress,simulateRetirement,projectRetirementInstrument,earliestFundedFinalStage,type RetirementInput } from "./retirement";
const base:RetirementInput={startAge:40,endAge:43,accessible:r(300),reserveToday:r(0),inflationPct:0,accessibleReturnPct:0,contributionBucket:null,buckets:[],goals:[],stages:[{name:"Retired",startAge:40,annualNetIncome:r(0),annualExpenses:r(100),annualDebtService:r(0),incomeGrowthPct:0,annualLockedContribution:r(0)}]};
it("funds exactly three years and ends at zero without failure",()=>{const p=projectRetirement(base);expect(p.years.map(y=>y.accessible)).toEqual([r(200),r(100),r(0)]);expect(p.funded).toBe(true);expect(requiredAccessible(base)).toBe(r(300));});
it("detects first unfunded age even if income resumes later",()=>{const p=projectRetirement({...base,accessible:r(50),stages:[base.stages[0]!,{...base.stages[0]!,startAge:41,name:"Consulting",annualNetIncome:r(500)}]});expect(p.firstShortfallAge).toBe(40);expect(p.totalUnfunded).toBe(r(50));expect(p.terminalAccessible).toBe(r(800));expect(p.funded).toBe(false);});
it("locked capital cannot finance bridge years before release",()=>{const i={...base,accessible:r(0),buckets:[{name:"Locked",balance:r(300),releaseAge:41,annualReturnPct:0}]};const p=projectRetirement(i);expect(p.firstShortfallAge).toBe(40);expect(p.years[0]!.locked).toBe(r(300));expect(p.years[1]!.released).toBe(r(300));expect(requiredAccessible(i)).toBe(r(100));});
it("allocates locked contributions only from actual positive surplus; release once",()=>{const p=projectRetirement({...base,accessible:r(0),contributionBucket:0,buckets:[{name:"Pension",balance:r(0),releaseAge:42,annualReturnPct:0}],stages:[{...base.stages[0]!,annualNetIncome:r(150),annualLockedContribution:r(80)}]});expect(p.years.map(y=>y.lockedContribution)).toEqual([r(50),r(50),r(0)]);expect(p.years[0]!.contributionDeferred).toBe(r(30));expect(p.years[2]!.released).toBe(r(100));expect(p.terminalAccessible).toBe(r(150));});
it("inflates expenses and goals from today's money; debt service stays nominal",()=>{const p=projectRetirement({...base,accessible:r(1000),inflationPct:10,goals:[{name:"Goal",age:41,todayCost:r(100),inflationPct:20}],stages:[{...base.stages[0]!,annualDebtService:r(10)}]});expect(p.years[1]!.expenses).toBe(r(110));expect(p.years[1]!.goals).toBe(r(120));expect(p.years[1]!.debtService).toBe(r(10));expect(p.terminalAccessible).toBe(r(519));});
it("reserve breach is distinct from cash-flow failure",()=>{const i={...base,reserveToday:r(20)};const p=projectRetirement(i);expect(p.funded).toBe(true);expect(p.firstReserveBreachAge).toBe(42);expect(requiredAccessible(i,true)).toBe(r(320));});
it("early vs late negative return has different withdrawal outcome",()=>{const s=sequenceStress({...base,accessible:r(500),accessibleReturnPct:10},-30);expect(s.early.terminalAccessible).toBeLessThan(s.late.terminalAccessible);});
it("zero-volatility simulation agrees with deterministic path and is reproducible",()=>{const c={trials:100,seed:42,volatilityPct:0};const a=simulateRetirement(base,c);expect(a.funded).toBe(100);expect(a.percentiles.at(-1)!.p50).toBe(0);expect(simulateRetirement(base,c)).toEqual(a);});
it("seeded nonzero volatility is repeatable and quantiles ordered",()=>{const c={trials:100,seed:17,volatilityPct:20};const a=simulateRetirement({...base,accessible:r(500)},c);expect(simulateRetirement({...base,accessible:r(500)},c)).toEqual(a);for(const p of a.percentiles){expect(p.p10).toBeLessThanOrEqual(p.p50);expect(p.p50).toBeLessThanOrEqual(p.p90);}expect(a.funded).toBeGreaterThanOrEqual(0);expect(a.funded).toBeLessThanOrEqual(100);});
it("rejects invalid timeline and ambiguous contribution destination",()=>{expect(()=>projectRetirement({...base,stages:[{...base.stages[0]!,startAge:41}]})).toThrow();expect(()=>projectRetirement({...base,stages:[{...base.stages[0]!,annualLockedContribution:r(1)}]})).toThrow();expect(()=>projectRetirement(base,[1])).toThrow();});
it("instrument growth uses year-end contribution and preserves basis",()=>{const p=projectRetirementInstrument({balance:r(100),annualContribution:r(100),annualReturnPct:10,years:2,contributionGrowthPct:0});expect(p.terminal).toBe(r(331));expect(p.contributed).toBe(r(200));expect(p.growth).toBe(r(31));});

it("minimum capital boundary agrees with the forward model across rounded growth paths",()=>{
 for(const rate of [-20,-5,0,5,12])for(const inflation of [0,5,10]){
  const i:RetirementInput={...base,accessible:r(0),accessibleReturnPct:rate,inflationPct:inflation,reserveToday:r(30),buckets:[{name:"Locked",balance:r(70),releaseAge:41,annualReturnPct:4}],goals:[{name:"Goal",age:42,todayCost:r(25),inflationPct:6}]};
  for(const reserve of [false,true]){
   const target=requiredAccessible(i,reserve)!;expect(target).not.toBeNull();
   const p=projectRetirement({...i,accessible:target});expect(p.funded).toBe(true);if(reserve)expect(p.reserveMaintained).toBe(true);
   if(target>0){const before=projectRetirement({...i,accessible:r((target-1)/100)});expect(before.funded&&(!reserve||before.reserveMaintained)).toBe(false);}
  }
 }
});
it("earliest final stage searches all possible transition ages and preserves earlier stages",()=>{
 const i:RetirementInput={...base,accessible:r(0),endAge:45,stages:[{...base.stages[0]!,name:"Work",annualNetIncome:r(200)},{...base.stages[0]!,name:"Retire",startAge:43}]};
 expect(earliestFundedFinalStage(i)).toBe(43);
 expect(earliestFundedFinalStage({...i,reserveToday:r(200)})).toBeNull(); // reserve already breached in the first working year
});
it("selected stress age stays inside horizon and preserves the set of annual returns",()=>{
 const s=sequenceStress({...base,accessibleReturnPct:8},-20,41);
 expect(s.earlyReturns).toEqual([8,-20,8]);expect(s.lateReturns).toEqual([8,8,-20]);
 expect(()=>sequenceStress(base,-20,43)).toThrow();
});

it("seeded randomized minimum capital is sufficient and one paise less is not: 500 plans x 2 reserve modes",()=>{
 let seed=1234;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
 for(let k=0;k<500;k++){
  const endAge=43+Math.floor(rng()*12),locked={name:"Test locked",balance:r(Math.floor(rng()*1000)),releaseAge:40+Math.floor(rng()*10),annualReturnPct:Math.floor(rng()*21)-10};
  const i:RetirementInput={...base,endAge,accessible:r(0),accessibleReturnPct:Math.floor(rng()*51)-25,inflationPct:Math.floor(rng()*16)-5,reserveToday:r(Math.floor(rng()*200)),buckets:[locked],contributionBucket:0,stages:[{...base.stages[0]!,annualNetIncome:r(Math.floor(rng()*300)),annualExpenses:r(Math.floor(rng()*300)),annualLockedContribution:r(Math.floor(rng()*100)),incomeGrowthPct:Math.floor(rng()*11)-5}],goals:[{name:"Test goal",age:41,todayCost:r(Math.floor(rng()*500)),inflationPct:Math.floor(rng()*11)}]};
  for(const reserve of [false,true]){
   const target=requiredAccessible(i,reserve);expect(target).not.toBeNull();
   const p=projectRetirement({...i,accessible:target!});expect(p.funded&&(!reserve||p.reserveMaintained)).toBe(true);
   if(target!>0){const before=projectRetirement({...i,accessible:r((target!-1)/100)});expect(before.funded&&(!reserve||before.reserveMaintained)).toBe(false);}
  }
 }
});
