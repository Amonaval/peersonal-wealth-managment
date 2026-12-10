import { paise,roundPaise,isInvestmentDate,type Paise } from "@wealth/domain";
import { loanAmortisation } from "./loan";
import { xirr,type DatedFlow } from "./xirr";

const zero=paise(0);
function money(n:number){if(!Number.isSafeInteger(n)||n<0)throw new Error("Amounts must be nonnegative integer paise.");}
function rate(n:number,min=0,max=100){if(!Number.isFinite(n)||n<min||n>max)throw new Error("Rate outside allowed range.");}
function duration(n:number){if(!Number.isInteger(n)||n<1||n>600)throw new Error("Duration must be 1–600 months.");}
function monthly(annualPct:number){rate(annualPct,-99,100);return Math.expm1(Math.log1p(annualPct/100)/12);}
function growth(value:number,annualPct:number,months:number){return roundPaise(value*Math.pow(1+monthly(annualPct),months));}
const percent=(value:number,pct:number)=>roundPaise(value*pct/100);
const add=(...v:number[])=>paise(v.reduce((s,n)=>s+n,0));
function dateAt(date:string,months:number){
 const d=new Date(date+"T00:00:00Z"),day=d.getUTCDate();
 d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+months);
 const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
 d.setUTCDate(Math.min(day,last));return d.toISOString().slice(0,10);
}

export type PropertyMode="rental"|"own_use"|"keep_sell";
export interface PropertyInput{
 mode:PropertyMode;startDate:string;months:number;
 price:Paise;loan:Paise;loanRatePct:number;loanMonths:number;
 purchaseCosts:Paise;taxBasis:Paise;exitCostPct:number;gainTaxPct:number;
 appreciationPct:number;monthlyRent:Paise;rentGrowthPct:number;vacancyPct:number;
 monthlyUpkeep:Paise;upkeepGrowthPct:number;alternativeReturnPct:number;
 /** Effective assumed tax on positive net rental income; no deductions or statutory rules. */
 rentalTaxPct:number;
}
function sale(value:Paise,basis:Paise,exitPct:number,taxPct:number,debt:Paise){
 const exit=percent(value,exitPct),tax=percent(Math.max(0,value-exit-basis),taxPct);
 return {exit,tax,net:add(value,-exit,-tax,-debt)};
}
/** Equal initial and monthly budgets. Each alternative invests the unused budget;
 * no fictional borrowing at the alternative return. End-of-month contributions. */
export function analyseProperty(i:PropertyInput){
 if(!isInvestmentDate(i.startDate))throw new Error("Invalid scenario start date.");
 duration(i.months);duration(i.loanMonths);
 [i.price,i.loan,i.purchaseCosts,i.taxBasis,i.monthlyRent,i.monthlyUpkeep].forEach(money);
 if(!i.price||i.loan>i.price)throw new Error("Property value must be positive and debt cannot exceed it.");
 [i.loanRatePct,i.exitCostPct,i.gainTaxPct,i.vacancyPct,i.rentalTaxPct].forEach(v=>rate(v));
 [i.appreciationPct,i.rentGrowthPct,i.upkeepGrowthPct,i.alternativeReturnPct].forEach(v=>monthly(v));
 const keep=i.mode==="keep_sell";
 const basis=keep?i.taxBasis:add(i.price,i.purchaseCosts);
 const immediateSale=sale(i.price,basis,i.exitCostPct,i.gainTaxPct,i.loan);
 const initialProperty=keep?immediateSale.net:add(i.price,i.purchaseCosts,-i.loan);
 const initialBudget=paise(keep?Math.max(0,-initialProperty):Math.max(0,initialProperty));
 let propertySide=keep?initialBudget:add(initialBudget,-initialProperty),alternativeSide=keep?add(initialBudget,initialProperty):initialBudget;
 // For keep/sell, the alternative receives sale proceeds; a shortfall is funded equally.
 const schedule=i.loan>0?loanAmortisation(i.loan,i.loanRatePct,i.loanMonths):null;
 const ar=monthly(i.alternativeReturnPct);
 let rentTotal=zero,upkeepTotal=zero,interestTotal=zero,principalTotal=zero,rentalTaxTotal=zero,netCarry=zero,contributions=initialBudget;
 const flows:DatedFlow[]=[{date:i.startDate,amount:-initialProperty/100}];
 const rows:{month:number;propertyValue:Paise;debt:Paise;propertyWealth:Paise;alternativeWealth:Paise;monthlyCashCost:Paise}[]=[];
 const record=(month:number,value:Paise,debt:Paise,cost:Paise)=>{
  const liquidation=sale(value,basis,i.exitCostPct,i.gainTaxPct,debt);
  rows.push({month,propertyValue:value,debt,propertyWealth:add(liquidation.net,propertySide),alternativeWealth:alternativeSide,monthlyCashCost:cost});
 };
 record(0,i.price,i.loan,zero);
 let peakCashCost=zero;
 for(let m=1;m<=i.months;m++){
  const loan=schedule?.rows[m-1],payment=loan?.payment??zero,debt=loan?.balance??zero;
  const rent=growth(i.monthlyRent,i.rentGrowthPct,m-1),upkeep=growth(i.monthlyUpkeep,i.upkeepGrowthPct,m-1);
  const collected=i.mode==="own_use"?zero:percent(rent,100-i.vacancyPct);
  const rentalTax=percent(Math.max(0,collected-upkeep),i.rentalTaxPct);
  const propertyCost=add(payment,upkeep,rentalTax,-collected);
  const alternativeCost=i.mode==="own_use"?rent:zero;
  const budget=paise(Math.max(0,propertyCost,alternativeCost));
  propertySide=add(roundPaise(propertySide*(1+ar)),budget,-propertyCost);
  alternativeSide=add(roundPaise(alternativeSide*(1+ar)),budget,-alternativeCost);
  contributions=add(contributions,budget);
  rentTotal=add(rentTotal,collected);upkeepTotal=add(upkeepTotal,upkeep);rentalTaxTotal=add(rentalTaxTotal,rentalTax);
  interestTotal=add(interestTotal,loan?.interest??zero);principalTotal=add(principalTotal,loan?.principal??zero);
  netCarry=add(netCarry,propertyCost);peakCashCost=paise(Math.max(peakCashCost,propertyCost));
  flows.push({date:dateAt(i.startDate,m),amount:-propertyCost/100});
  record(m,growth(i.price,i.appreciationPct,m),debt,propertyCost);
 }
 const end=rows.at(-1)!;
 const liquidation=sale(end.propertyValue,basis,i.exitCostPct,i.gainTaxPct,end.debt);
 flows.push({date:dateAt(i.startDate,i.months),amount:liquidation.net/100});
 // Rental/keep return on equity is a dated cash-flow return; owner-use is not an investment yield.
 const grouped=new Map<string,number>();for(const flow of flows)grouped.set(flow.date,(grouped.get(flow.date)??0)+flow.amount);
 const irr=i.mode!=="own_use"&&initialProperty>0?xirr([...grouped].map(([date,amount])=>({date,amount}))):null;
 return {rows,initialProperty,immediateSale,liquidation,emi:schedule?.emi??zero,interestTotal,principalTotal,rentTotal,upkeepTotal,rentalTaxTotal,
  netCarry,peakCashCost,contributions,propertySide,alternativeSide,propertyWealth:end.propertyWealth,alternativeWealth:end.alternativeWealth,
  difference:add(end.propertyWealth,-end.alternativeWealth),grossRentalYield:i.mode==="own_use"?null:i.monthlyRent*12/i.price,
  netFirstYearRentalYield:i.mode==="own_use"?null:(i.monthlyRent*(1-i.vacancyPct/100)-i.monthlyUpkeep)*12/i.price,irr};
}

export interface PrepayInput{balance:Paise;prepayment:Paise;ratePct:number;remainingMonths:number;months:number;alternativeReturnPct:number;}
/** Compare retaining the loan vs prepaying now, keeping the original EMI.
 * Invest released payment capacity, and deduct residual debt in both alternatives. */
export function comparePrepayment(i:PrepayInput){
 money(i.balance);money(i.prepayment);duration(i.remainingMonths);duration(i.months);rate(i.ratePct);const r=monthly(i.alternativeReturnPct);
 if(i.balance<=0||i.prepayment>i.balance)throw new Error("Prepayment must not exceed positive outstanding debt.");
 const baseline=loanAmortisation(i.balance,i.ratePct,i.remainingMonths);
 let bal=add(i.balance,-i.prepayment),investKeep=i.prepayment,investPrepay=zero,interestKeep=zero,interestPrepay=zero,payoffMonth=bal===0?0:null as number|null;
 const rows:{month:number;keep:Paise;prepay:Paise;keepDebt:Paise;prepayDebt:Paise}[]=[{month:0,keep:add(investKeep,-i.balance),prepay:paise(-bal),keepDebt:i.balance,prepayDebt:bal}];
 for(let m=1;m<=i.months;m++){
  const b=baseline.rows[m-1],basePay=b?.payment??zero,baseDebt=b?.balance??zero;
  const interest=roundPaise(bal*(i.ratePct/100/12));
  const payment=paise(Math.min(bal+interest,m===i.remainingMonths?bal+interest:baseline.emi));
  bal=add(bal,interest,-payment);if(bal===0&&payoffMonth===null)payoffMonth=m;
  interestKeep=add(interestKeep,b?.interest??zero);interestPrepay=add(interestPrepay,interest);
  const budget=paise(Math.max(basePay,payment));
  investKeep=add(roundPaise(investKeep*(1+r)),budget,-basePay);
  investPrepay=add(roundPaise(investPrepay*(1+r)),budget,-payment);
  rows.push({month:m,keep:add(investKeep,-baseDebt),prepay:add(investPrepay,-bal),keepDebt:baseDebt,prepayDebt:bal});
 }
 const end=rows.at(-1)!;
 return {rows,emi:baseline.emi,payoffMonth,interestSaved:add(interestKeep,-interestPrepay),difference:add(end.prepay,-end.keep),keepWealth:end.keep,prepayWealth:end.prepay};
}

export interface MetalInput{label:string;entryCostPct:number;annualDragPct:number;exitCostPct:number;gainTaxPct:number;couponPct:number;couponTaxPct:number;}
/** Same all-in budget; entry charge is a markup on metal exposure. Annual drag is applied
 * multiplicatively to spot growth; coupons on initial exposure are paid yearly, not reinvested. */
export function compareMetals(budget:Paise,months:number,spotGrowthPct:number,vehicles:MetalInput[]){
 money(budget);duration(months);monthly(spotGrowthPct);if(!budget)throw new Error("Positive budget required.");
 return vehicles.map(v=>{
  [v.entryCostPct,v.annualDragPct,v.exitCostPct,v.gainTaxPct,v.couponPct,v.couponTaxPct].forEach(n=>rate(n));
  const exposure=roundPaise(budget/(1+v.entryCostPct/100));
  const entryCost=add(budget,-exposure);
  const gross=growth(exposure,spotGrowthPct,months);
  const marked=roundPaise(gross*Math.pow(1-v.annualDragPct/100,months/12));
  const exitCost=percent(marked,v.exitCostPct),saleBeforeTax=add(marked,-exitCost);
  const tax=percent(Math.max(0,saleBeforeTax-budget),v.gainTaxPct);
  const coupon=roundPaise(exposure*v.couponPct/100*Math.floor(months/12)*(1-v.couponTaxPct/100));
  const terminal=add(saleBeforeTax,-tax,coupon);
  const factor=Math.pow(1-v.annualDragPct/100,months/12)*(1-v.exitCostPct/100);
  const breakeven=factor>0&&exposure>0? (Math.pow(Math.max(0,budget-coupon)/(exposure*factor),12/months)-1)*100:null;
  return {...v,exposure,entryCost,exitCost,tax,coupon,terminal,gain:add(terminal,-budget),annualised:Math.pow(terminal/budget,12/months)-1,breakEvenGrowthPct:breakeven};
 });
}

export interface FixedIncomeInput{principal:Paise;annualRatePct:number;months:number;compoundsPerYear:1|2|4|12;taxPct:number;inflationPct:number;mode:"cumulative"|"payout";}
/** Illustrative nominal deposit rate. Tax is assumed deducted from interest at each
 * compounding interval; no TDS, statutory deductions, early-withdrawal penalty or issuer default. */
export function projectFixedIncome(i:FixedIncomeInput){
 money(i.principal);if(!i.principal)throw new Error("Positive principal required.");
 duration(i.months);rate(i.annualRatePct);rate(i.taxPct);monthly(i.inflationPct);
 if(![1,2,4,12].includes(i.compoundsPerYear))throw new Error("Invalid compounding frequency.");
 const interval=12/i.compoundsPerYear;
 let balance=i.principal,interest=zero,tax=zero,payout=zero;
 const rows:{month:number;balance:Paise;netPayout:Paise;total:Paise}[]=[{month:0,balance,netPayout:payout,total:balance}];
 for(let start=0;start<i.months;start+=interval){
  const span=Math.min(interval,i.months-start);
  const gross=roundPaise(balance*i.annualRatePct/100*span/12),withheld=percent(gross,i.taxPct),net=add(gross,-withheld);
  interest=add(interest,gross);tax=add(tax,withheld);
  if(i.mode==="cumulative")balance=add(balance,net);else payout=add(payout,net);
  rows.push({month:start+span,balance,netPayout:payout,total:add(balance,payout)});
 }
 const terminal=add(balance,payout),realValue=roundPaise(terminal/Math.pow(1+i.inflationPct/100,i.months/12));
 return {rows,interest,tax,netInterest:add(interest,-tax),terminal,realValue,principalAtMaturity:balance,payout,
  annualised:Math.pow(terminal/i.principal,12/i.months)-1};
}
