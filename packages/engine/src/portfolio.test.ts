import { expect,it } from "vitest";
import { paise,parseUnits,type InvestmentEvent,type InvestmentPrice,type HoldingObservation } from "@wealth/domain";
import { marketValue,portfolioAnalysis,reconcileHoldings } from "./portfolio";
const meta={version:1,createdAt:"2025-01-01T00:00:00Z",updatedAt:"2025-01-01T00:00:00Z"};
const buy:InvestmentEvent={...meta,id:"b",externalId:"b",accountId:"a",instrumentId:"i",kind:"buy",date:"2025-01-01",units:parseUnits("10"),gross:paise(100000),charges:paise(0),sequence:1,source:"test"};
const price:InvestmentPrice={...meta,id:"p",instrumentId:"i",date:"2026-01-01",price:paise(12000),source:"test"};
it("values fixed precision units and calculates lifetime gain and XIRR",()=>{
 expect(marketValue(parseUnits("1.234567"),paise(10000))).toBe(12346);
 const p=portfolioAnalysis([buy],[price],[],"2026-01-01");
 expect(p.pricedValue).toBe(120000);expect(p.unrealised).toBe(20000);expect(p.totalGain).toBe(20000);expect(p.irr?.rate).toBeCloseTo(.2);
});
it("does not pretend missing or stale prices are current complete returns",()=>{
 const p=portfolioAnalysis([buy],[price],[],"2025-12-31");expect(p.missing).toBe(1);expect(p.unrealised).toBeNull();expect(p.irr).toBeNull();
 expect(portfolioAnalysis([buy],[price],[],"2026-03-01").irr).toBeNull();
 expect(portfolioAnalysis([{...buy,kind:"opening"}],[price],[],"2026-01-01").irr).toBeNull();
});
it("retains realised gain from a closed position without a market quote",()=>{
 const sell:InvestmentEvent={...buy,id:"s",externalId:"s",kind:"sell",date:"2026-01-01",gross:paise(125000)};
 const p=portfolioAnalysis([buy,sell],[],[],"2026-01-01");
 expect(p.realised).toBe(25000);expect(p.totalGain).toBe(25000);expect(p.missing).toBe(0);expect(p.irr?.rate).toBeCloseTo(.25);
});
it("reconciles independent closing quantities on their actual dates",()=>{
 const o:HoldingObservation={...meta,id:"o",accountId:"a",instrumentId:"i",date:"2025-06-01",units:parseUnits("9"),source:"statement"};
 const s:InvestmentEvent={...buy,id:"s",externalId:"s",kind:"sell",date:"2025-07-01",units:parseUnits("1"),gross:paise(12000)};
 const result=reconcileHoldings([buy,s],[o],"2026-01-01")[0]!;
 expect(result.calculated).toBe(parseUnits("10"));expect(result.difference).toBe(parseUnits("1"));
});

it("nets exact same-date paise before considering cash-flow sign changes", () => {
  const events: InvestmentEvent[] = [
    buy,
    { ...buy, id: "fee", externalId: "fee", date: "2025-06-01", units: 0, kind: "fee", gross: paise(3), sequence: 1 },
    { ...buy, id: "d1", externalId: "d1", date: "2025-06-01", units: 0, kind: "dividend", gross: paise(1), sequence: 2 },
    { ...buy, id: "d2", externalId: "d2", date: "2025-06-01", units: 0, kind: "dividend", gross: paise(2), sequence: 3 },
  ];
  const p = portfolioAnalysis(events, [price], [], "2026-01-01");
  expect(p.flows).toEqual([{ date: buy.date, amount: -1000 }, { date: price.date, amount: 1200 }]);
  expect(p.irr?.rate).toBeCloseTo(.2, 12);
});
