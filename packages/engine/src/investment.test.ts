import { expect, it } from "vitest";
import { paise, parseUnits, formatUnits, type InvestmentEvent } from "@wealth/domain";
import { replayInvestment } from "./investment";
const event=(id:string,kind:InvestmentEvent["kind"],date:string,qty:string,gross:number,extra:Partial<InvestmentEvent>={}):InvestmentEvent=>({id,externalId:id,kind,date,units:parseUnits(qty),gross:paise(gross),charges:paise(0),accountId:"A",instrumentId:"I",source:"synthetic",sequence:0,version:1,createdAt:"",updatedAt:"",...extra});
it("FIFO partial sale conserves cost and net proceeds",()=>{
 const r=replayInvestment([event("b1","buy","2026-01-01","10",10000,{charges:paise(100)}),event("b2","buy","2026-01-02","5",7500),event("s","sell","2026-02-01","12",24000,{charges:paise(200)})]);
 expect(r.positions[0]).toMatchObject({units:parseUnits("3"),cost:4500,realised:10700});
 expect(r.disposals.reduce((s,x)=>s+x.proceeds,0)).toBe(23800);
 expect(r.disposals.reduce((s,x)=>s+x.cost,0)).toBe(13100);
});
it("transfers preserve acquisition date and basis; splits preserve total cost",()=>{
 const r=replayInvestment([event("b","buy","2026-01-01","10",10000),event("t","transfer","2026-01-02","4",0,{targetAccountId:"B"}),event("sp","split","2026-01-03","0",0,{accountId:"B",ratioNumerator:2,ratioDenominator:1})]);
 const b=r.positions.find(x=>x.accountId==="B");
 expect(b).toMatchObject({units:parseUnits("8"),cost:4000,realised:0});
 expect(b?.lots[0]?.acquired).toBe("2026-01-01");
 expect(r.disposals).toHaveLength(0);
});
it("bonus adds zero book cost and sold positions remain",()=>{
 const r=replayInvestment([event("b","buy","2026-01-01","10",10000),event("bo","bonus","2026-01-02","0",0,{ratioNumerator:1,ratioDenominator:1}),event("s","sell","2026-01-03","20",30000)]);
 expect(r.positions[0]).toMatchObject({units:0,cost:0,realised:20000});
});
it("rejects missing acquisition, ambiguous order and dependent corrections",()=>{
 const b=event("b","buy","2026-01-01","1",100),s=event("s","sell","2026-01-02","1",200);
 expect(()=>replayInvestment([s])).toThrow(/Insufficient/);
 expect(()=>replayInvestment([b,{...b,id:"b2"}])).toThrow(/sequence/);
 expect(()=>replayInvestment([b,s,event("v","void","2026-01-03","0",0,{voidsId:"b"})])).toThrow(/Insufficient/);
 expect(replayInvestment([b,s,event("v","void","2026-01-03","0",0,{voidsId:"s"})]).positions[0]?.units).toBe(parseUnits("1"));
});
it("fixed precision quantity roundtrip",()=>{expect(formatUnits(parseUnits("123.456789"))).toBe("123.456789");expect(formatUnits(parseUnits("10"))).toBe("10");expect(()=>parseUnits("1.1234567")).toThrow();});
