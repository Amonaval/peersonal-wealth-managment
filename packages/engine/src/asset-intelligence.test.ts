import { describe,it,expect } from "vitest";
import { fromRupees as r } from "@wealth/domain";
import { analyseProperty,comparePrepayment,compareMetals,projectFixedIncome,type PropertyInput } from "./asset-intelligence";
const base:PropertyInput={mode:"rental",startDate:"2026-01-01",months:12,price:r(1000000),loan:r(0),loanRatePct:0,loanMonths:12,purchaseCosts:r(0),taxBasis:r(1000000),exitCostPct:0,gainTaxPct:0,appreciationPct:0,monthlyRent:r(0),rentGrowthPct:0,vacancyPct:0,monthlyUpkeep:r(0),upkeepGrowthPct:0,alternativeReturnPct:0,rentalTaxPct:0};
describe("property decisions",()=>{
 it("equal budget and zero growth produces a tie",()=>{const p=analyseProperty(base);expect(p.propertyWealth).toBe(r(1000000));expect(p.alternativeWealth).toBe(r(1000000));expect(p.difference).toBe(0);});
 it("loan principal is not an expense at liquidation",()=>{const p=analyseProperty({...base,loan:r(600000)});expect(p.principalTotal).toBe(r(600000));expect(p.interestTotal).toBe(0);expect(p.rows.at(-1)?.debt).toBe(0);expect(p.difference).toBe(0);});
 it("buy versus rent invests unspent housing budget",()=>{const p=analyseProperty({...base,mode:"own_use",monthlyRent:r(10000)});expect(p.propertySide).toBe(r(120000));expect(p.difference).toBe(r(120000));expect(p.irr).toBeNull();});
 it("rental vacancy, upkeep and tax reduce income",()=>{const p=analyseProperty({...base,monthlyRent:r(10000),vacancyPct:20,monthlyUpkeep:r(2000),rentalTaxPct:25});expect(p.rentTotal).toBe(r(96000));expect(p.rentalTaxTotal).toBe(r(18000));expect(p.difference).toBe(r(54000));});
 it("keep vs sell uses forgone current net sale proceeds, not historical cost",()=>{const p=analyseProperty({...base,mode:"keep_sell",taxBasis:r(500000),exitCostPct:2,gainTaxPct:10});expect(p.immediateSale.net).toBe(r(932000));expect(p.alternativeWealth).toBe(r(932000));expect(p.difference).toBe(0);});
 it("negative initial sale proceeds are an equal-budget shortfall",()=>{const p=analyseProperty({...base,mode:"keep_sell",loan:r(1000000),exitCostPct:10});expect(p.rows[0]?.propertyWealth).toBe(0);expect(p.rows[0]?.alternativeWealth).toBe(0);expect(p.difference).toBe(0);});
 it("rejects invalid dates, overleveraging and unbounded horizons",()=>{expect(()=>analyseProperty({...base,startDate:"2026-02-30"})).toThrow();expect(()=>analyseProperty({...base,loan:r(1100000)})).toThrow();expect(()=>analyseProperty({...base,months:601})).toThrow();});
});
describe("prepayment",()=>{
 it("zero interest and zero return tie even after early payoff",()=>{const p=comparePrepayment({balance:r(120000),prepayment:r(60000),ratePct:0,remainingMonths:12,months:12,alternativeReturnPct:0});expect(p.payoffMonth).toBe(6);expect(p.difference).toBe(0);});
 it("at zero alternative return, positive interest saving equals incremental wealth",()=>{const p=comparePrepayment({balance:r(120000),prepayment:r(60000),ratePct:12,remainingMonths:12,months:12,alternativeReturnPct:0});expect(p.interestSaved).toBeGreaterThan(0);expect(p.difference).toBe(p.interestSaved);});
});
describe("precious metals",()=>{
 const vehicle={label:"test",entryCostPct:10,annualDragPct:0,exitCostPct:0,gainTaxPct:0,couponPct:0,couponTaxPct:0};
 it("markup is a cost against the all-in budget",()=>{const v=compareMetals(r(110000),12,0,[vehicle])[0]!;expect(v.exposure).toBe(r(100000));expect(v.entryCost).toBe(r(10000));expect(v.terminal).toBe(r(100000));expect(v.breakEvenGrowthPct).toBeCloseTo(10);});
 it("applies tax only on positive gain and keeps coupons separate",()=>{const v=compareMetals(r(100000),12,20,[{...vehicle,entryCostPct:0,gainTaxPct:25,couponPct:2,couponTaxPct:50}])[0]!;expect(v.tax).toBe(r(5000));expect(v.coupon).toBe(r(1000));expect(v.terminal).toBe(r(116000));});
});
describe("fixed income",()=>{
 const fd={principal:r(100000),annualRatePct:8,months:12,compoundsPerYear:4 as const,taxPct:25,inflationPct:0,mode:"cumulative" as const};
 it("quarterly compounding uses net periodic interest",()=>{const p=projectFixedIncome(fd);expect(p.terminal/100).toBeCloseTo(100000*Math.pow(1.015,4),1);expect(p.tax).toBeGreaterThan(0);});
 it("payout does not compound and partial periods prorate",()=>{const p=projectFixedIncome({...fd,mode:"payout",months:5});expect(p.principalAtMaturity).toBe(r(100000));expect(p.payout).toBe(r(2500));expect(p.terminal).toBe(r(102500));});
});
