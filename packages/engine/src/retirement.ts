import { paise,roundPaise,type Paise } from "@wealth/domain";

/** Ages denote the START of a year; endAge is exclusive. All recurring amounts
 * are annual, in today's INR (paise); stage growth runs from the scenario base age.
 * Corpus returns are nominal, after user-assumed taxes/fees. */
export interface RetirementStage {
 name:string;startAge:number;annualNetIncome:Paise;annualExpenses:Paise;
 annualDebtService:Paise;incomeGrowthPct:number;annualLockedContribution:Paise;
}
export interface RetirementBucket {
 name:string;balance:Paise;releaseAge:number;annualReturnPct:number;
}
export interface RetirementGoal {name:string;age:number;todayCost:Paise;inflationPct:number;}
export interface RetirementInput {
 startAge:number;endAge:number;accessible:Paise;reserveToday:Paise;
 inflationPct:number;accessibleReturnPct:number;contributionBucket:number|null;
 stages:RetirementStage[];buckets:RetirementBucket[];goals:RetirementGoal[];
}
export interface RetirementYear {
 age:number;stage:string;income:Paise;expenses:Paise;debtService:Paise;goals:Paise;
 released:Paise;lockedContribution:Paise;contributionDeferred:Paise;
 draw:Paise;unfunded:Paise;accessible:Paise;locked:Paise;total:Paise;
 realTotal:Paise;reserve:Paise;reserveBreached:boolean;
}
const zero=paise(0);
const add=(...ns:number[])=>paise(ns.reduce((a,b)=>a+b,0));
function validAmount(n:number){if(!Number.isSafeInteger(n)||n<0)throw new Error("Amounts must be nonnegative safe integer paise.");}
function int(n:number,min:number,max:number,label:string){if(!Number.isInteger(n)||n<min||n>max)throw new Error(label+" outside allowed range.");}
function pct(n:number,min=-99,max=100){if(!Number.isFinite(n)||n<min||n>max)throw new Error("Rate outside allowed range.");}
function grow(n:Paise,r:number,years:number){return roundPaise(n*Math.pow(1+r/100,years));}
export function validateRetirement(i:RetirementInput){
 int(i.startAge,18,100,"Starting age");int(i.endAge,i.startAge+1,120,"End age");
 [i.accessible,i.reserveToday].forEach(validAmount);pct(i.inflationPct,-10,30);pct(i.accessibleReturnPct);
 if(i.stages.length<1||i.stages.length>12||i.stages[0]?.startAge!==i.startAge)throw new Error("First stage must start at current age; maximum 12 stages.");
 let prior=i.startAge-1;
 for(const s of i.stages){int(s.startAge,prior+1,i.endAge-1,"Stage age");prior=s.startAge;
  if(!s.name.trim())throw new Error("Name every stage.");
  [s.annualNetIncome,s.annualExpenses,s.annualDebtService,s.annualLockedContribution].forEach(validAmount);pct(s.incomeGrowthPct);
 }
 if(i.buckets.length>12||i.goals.length>30)throw new Error("Too many buckets or goals.");
 for(const b of i.buckets){if(!b.name.trim())throw new Error("Name every bucket.");validAmount(b.balance);int(b.releaseAge,i.startAge,120,"Release age");pct(b.annualReturnPct);}
 if(i.contributionBucket!==null)int(i.contributionBucket,0,i.buckets.length-1,"Contribution destination");
 if(i.stages.some(s=>s.annualLockedContribution>0)&&i.contributionBucket===null)throw new Error("Choose a locked contribution destination or set contributions to zero.");
 for(const g of i.goals){if(!g.name.trim())throw new Error("Name every obligation.");int(g.age,i.startAge,i.endAge-1,"Goal age");validAmount(g.todayCost);pct(g.inflationPct,-10,30);}
}
type PreparedYear={age:number;stage:string;income:Paise;expenses:Paise;debtService:Paise;goals:Paise;contribution:Paise;reserve:Paise;inflationFactor:number};
function prepare(i:RetirementInput):PreparedYear[]{
 validateRetirement(i);let stage=0;
 return Array.from({length:i.endAge-i.startAge},(_,n)=>{
  const age=i.startAge+n;
  while(i.stages[stage+1]&&i.stages[stage+1]!.startAge<=age)stage++;
  const s=i.stages[stage]!;
  return {age,stage:s.name,income:grow(s.annualNetIncome,s.incomeGrowthPct,n),expenses:grow(s.annualExpenses,i.inflationPct,n),
   debtService:s.annualDebtService,goals:add(...i.goals.filter(g=>g.age===age).map(g=>grow(g.todayCost,g.inflationPct,n))),
   contribution:s.annualLockedContribution,reserve:grow(i.reserveToday,i.inflationPct,n),inflationFactor:Math.pow(1+i.inflationPct/100,n+1)};
 });
}
interface Projection {years:RetirementYear[];firstShortfallAge:number|null;firstReserveBreachAge:number|null;totalUnfunded:Paise;terminalAccessible:Paise;terminalLocked:Paise;terminalReal:Paise;funded:boolean;reserveMaintained:boolean;}
/** Conservative annual timing: release at start of age, then fund all annual needs,
 * allocate only current-year positive surplus to a still-locked destination, then grow
 * remaining balances. No assumed borrowing, no withdrawals from unavailable buckets,
 * no automatic sale of property, and no retroactive erasure of an unfunded year. */
function run(i:RetirementInput,prepared:PreparedYear[],returns?:number[],initial=i.accessible):Projection{
 let accessible=initial,locked=i.buckets.map(b=>b.balance),firstShortfallAge:number|null=null,firstReserveBreachAge:number|null=null,totalUnfunded=zero;
 const years:RetirementYear[]=[];
 for(const [n,y] of prepared.entries()){
  let released=zero;
  for(const [j,b] of i.buckets.entries())if(b.releaseAge===y.age){released=add(released,locked[j]!);locked[j]=zero;}
  accessible=add(accessible,released);
  const startAvailable=accessible;
  const net=add(y.income,-y.expenses,-y.debtService,-y.goals);
  const need=paise(Math.max(0,-net)),draw=paise(Math.min(startAvailable,need)),unfunded=add(need,-draw);
  if(unfunded>0&&firstShortfallAge===null)firstShortfallAge=y.age;
  totalUnfunded=add(totalUnfunded,unfunded);
  accessible=add(accessible,Math.max(0,net),-draw);
  const dest=i.contributionBucket;
  const contribution=dest!==null&&i.buckets[dest]!.releaseAge>y.age?paise(Math.min(Math.max(0,net),y.contribution)):zero;
  if(dest!==null&&contribution>0){accessible=add(accessible,-contribution);locked[dest]=add(locked[dest]!,contribution);}
  const deferred=add(y.contribution,-contribution);
  const preGrowth=accessible;
  const ret=returns?.[n]??i.accessibleReturnPct;
  // Random lognormal growth factors cannot be negative; a full loss (-100%) is allowed.
  if(!Number.isFinite(ret)||ret< -100)throw new Error("Invalid simulated return.");
  accessible=roundPaise(accessible*(1+ret/100));
  locked=locked.map((b,j)=>i.buckets[j]!.releaseAge>y.age?grow(b,i.buckets[j]!.annualReturnPct,1):zero);
  const totalLocked=add(...locked),total=add(accessible,totalLocked);
  const reserveBreached=preGrowth<y.reserve||accessible<roundPaise(y.reserve*(1+i.inflationPct/100));
  if(reserveBreached&&firstReserveBreachAge===null)firstReserveBreachAge=y.age;
  years.push({age:y.age,stage:y.stage,income:y.income,expenses:y.expenses,debtService:y.debtService,goals:y.goals,released,lockedContribution:contribution,contributionDeferred:deferred,draw,unfunded,accessible,locked:totalLocked,total,realTotal:roundPaise(total/y.inflationFactor),reserve:y.reserve,reserveBreached});
 }
 const end=years.at(-1)!;
 return {years,firstShortfallAge,firstReserveBreachAge,totalUnfunded,terminalAccessible:end.accessible,terminalLocked:end.locked,terminalReal:end.realTotal,funded:firstShortfallAge===null,reserveMaintained:firstReserveBreachAge===null};
}
export function projectRetirement(i:RetirementInput,returns?:number[]):Projection{
 const prepared=prepare(i);
 if(returns&&returns.length!==prepared.length)throw new Error("Return path must match planning horizon.");
 return run(i,prepared,returns);
}
/** Minimum accessible starting capital for this exact deterministic path.
 * Work backwards from zero required terminal balance, allowing reserve constraints
 * separately. Locked releases/contributions are independent of starting accessible
 * capital. Reverse each rounded growth step conservatively in integer paise. */
export function requiredAccessible(i:RetirementInput,includeReserve=false):Paise|null{
 try{
  const prepared=prepare(i);
  const locked=i.buckets.map(b=>b.balance);
  const flows=prepared.map(y=>{
   let released=zero;
   for(const [j,b] of i.buckets.entries())if(b.releaseAge===y.age){released=add(released,locked[j]!);locked[j]=zero;}
   const net=add(y.income,-y.expenses,-y.debtService,-y.goals);
   const dest=i.contributionBucket;
   const contribution=dest!==null&&i.buckets[dest]!.releaseAge>y.age?paise(Math.min(Math.max(0,net),y.contribution)):zero;
   if(dest!==null)locked[dest]=add(locked[dest]!,contribution);
   for(const [j,b] of i.buckets.entries())if(b.releaseAge>y.age)locked[j]=grow(locked[j]!,b.annualReturnPct,1);
   return {released,net,contribution,reserve:y.reserve};
  });
  let required=zero;
  const factor=1+i.accessibleReturnPct/100;
  for(const y of [...flows].reverse()){
   const reserve=includeReserve?y.reserve:zero;
   const endNeed=Math.max(required,includeReserve?roundPaise(reserve*(1+i.inflationPct/100)):0);
   // Rounded nonnegative balance must meet endNeed; correct boundary by a paise
   // (or several at very small factors) rather than trust floating point inversion.
   let pre=paise(Math.max(0,Math.ceil((endNeed-.5)/factor)));
   while(roundPaise(pre*factor)<endNeed)pre=add(pre,1);
   while(pre>0&&roundPaise((pre-1)*factor)>=endNeed)pre=add(pre,-1);
   pre=paise(Math.max(pre,reserve));
   required=paise(Math.max(0,add(pre,-y.released,-y.net,y.contribution)));
  }
  // The inverse constrains funding from below. The forward projection also
  // checks that all reported balances fit the supported money range.
  const projected = run(i,prepared,undefined,required);
  return projected.funded && (!includeReserve || projected.reserveMaintained) ? required : null;
 }catch(e){if(e instanceof RangeError)return null;throw e;}
}
/** Same compounded product, reverse return order: isolates sequence effect. */
export function sequenceStress(i:RetirementInput,shockPct:number,shockAge=i.startAge){
 validateRetirement(i);pct(shockPct,-99,0);int(shockAge,i.startAge,i.endAge-1,"Shock age");const n=i.endAge-i.startAge;
 const base=Array.from({length:n},()=>i.accessibleReturnPct);
 const early=[...base],late=[...base];early[shockAge-i.startAge]=shockPct;late[n-1]=shockPct;
 return {early:projectRetirement(i,early),late:projectRetirement(i,late),earlyReturns:early,lateReturns:late};
}
function random(seed:number){let s=seed>>>0;return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return (s+.5)/4294967296;};}
function normal(r:()=>number){return Math.sqrt(-2*Math.log(r()))*Math.cos(2*Math.PI*r());}
function quantile(values:number[],q:number):Paise{
 const sorted=[...values].sort((a,b)=>a-b);return paise(sorted[Math.floor(q*(sorted.length-1))]!);
}
export interface SimulationConfig{trials:number;seed:number;volatilityPct:number;}
/** IID lognormal accessible return factors: E[factor]=1+assumed return.
 * volatilityPct is the standard deviation of log gross return, not annual
 * arithmetic return volatility. Locked instruments and inflation deterministic.
 * Reproducible model frequency, NOT real-world forecast probability. */
export function simulateRetirement(i:RetirementInput,c:SimulationConfig){
 const prepared=prepare(i);int(c.trials,100,2000,"Trials");int(c.seed,0,4294967295,"Seed");pct(c.volatilityPct,0,60);
 const rng=random(c.seed),sigma=c.volatilityPct/100,mu=Math.log1p(i.accessibleReturnPct/100)-sigma*sigma/2;
 let funded=0,reserveMaintained=0,fundedWithReserve=0;
 const byYear=prepared.map(()=>[] as number[]),shortfalls:Record<string,number>={};
 for(let j=0;j<c.trials;j++){
  const path=prepared.map(()=>100*Math.expm1(mu+sigma*normal(rng)));
  const p=run(i,prepared,path);
  if(p.funded)funded++;if(p.reserveMaintained)reserveMaintained++;if(p.funded&&p.reserveMaintained)fundedWithReserve++;
  if(p.firstShortfallAge!==null)shortfalls[p.firstShortfallAge]=(shortfalls[p.firstShortfallAge]??0)+1;
  p.years.forEach((y,k)=>byYear[k]!.push(y.realTotal));
 }
 return {trials:c.trials,seed:c.seed,volatilityPct:c.volatilityPct,funded,reserveMaintained,fundedWithReserve,
  fundedFraction:funded/c.trials,firstShortfalls:shortfalls,
  percentiles:prepared.map((y,k)=>({age:y.age,p10:quantile(byYear[k]!,.1),p50:quantile(byYear[k]!,.5),p90:quantile(byYear[k]!,.9)}))};
}
/** Generic deterministic instrument accumulation. Contributions at year end; no
 * statutory EPF/PPF/NPS limits, exemptions, mandatory annuities or rate guarantees. */
export function projectRetirementInstrument(i:{balance:Paise;annualContribution:Paise;annualReturnPct:number;years:number;contributionGrowthPct:number}){
 [i.balance,i.annualContribution].forEach(validAmount);pct(i.annualReturnPct);pct(i.contributionGrowthPct);int(i.years,1,80,"Years");
 let balance=i.balance,contributed=zero;
 const rows=[{year:0,balance,contributed}];
 for(let y=1;y<=i.years;y++){const c=grow(i.annualContribution,i.contributionGrowthPct,y-1);balance=add(grow(balance,i.annualReturnPct,1),c);contributed=add(contributed,c);rows.push({year:y,balance,contributed});}
 return {rows,terminal:balance,contributed,growth:add(balance,-i.balance,-contributed)};
}

/** Search every feasible final-stage start age, not a binary search: cash flows
 * need not be monotonic when the final stage has income or changed expenses.
 * Earlier stages, goals, bucket release ages and assumptions are unchanged. */
export function earliestFundedFinalStage(i:RetirementInput,includeReserve=true){
 validateRetirement(i);
 if(i.stages.length<2)return null;
 const last=i.stages.at(-1)!;
 const earliest=i.stages.at(-2)!.startAge+1;
 for(let age=earliest;age<i.endAge;age++){
  const p=projectRetirement({...i,stages:[...i.stages.slice(0,-1),{...last,startAge:age}]});
  if(p.funded&&(!includeReserve||p.reserveMaintained))return age;
 }
 return null;
}
