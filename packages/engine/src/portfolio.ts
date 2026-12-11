import { paise, UNIT_SCALE, isInvestmentDate, type Paise, type InvestmentEvent, type InvestmentPrice, type HoldingObservation, type Instrument } from "@wealth/domain";
import { replayInvestment, type Position } from "./investment";
import { xirr, type DatedFlow } from "./xirr";

export function latestPrices(prices: InvestmentPrice[], date: string) {
  const result = new Map<string, InvestmentPrice>();
  for (const price of prices) {
    if (price.deletedAt || price.date > date) continue;
    const prior = result.get(price.instrumentId);
    if (!prior || price.date > prior.date ||
        (price.date === prior.date && (price.updatedAt > prior.updatedAt ||
         (price.updatedAt === prior.updatedAt && price.id > prior.id)))) result.set(price.instrumentId, price);
  }
  return result;
}
export function marketValue(units:number,price:Paise):Paise{
  if(!Number.isSafeInteger(units)||units<0||!Number.isSafeInteger(price)||price<0)throw new Error("Invalid units or price.");
  return paise(Number((BigInt(units)*BigInt(price)*2n+BigInt(UNIT_SCALE))/(2n*BigInt(UNIT_SCALE))));
}
export function pricedPosition(position: Position, price: InvestmentPrice | undefined, kind: Instrument["kind"] | undefined, date: string) {
  const value=position.units===0?paise(0):price?marketValue(position.units,price.price):null;
  const stale=position.units>0&&!!price&&(Date.parse(date)-Date.parse(price.date))/86400000>30;
  return {...position,price:price??null,value,stale,unrealised:value===null?null:paise(value-position.cost),kind:kind??"unknown" as const};
}
export function portfolioAnalysis(events:InvestmentEvent[],prices:InvestmentPrice[],instruments:Instrument[],date:string){
  if(!isInvestmentDate(date))throw new Error("Invalid analysis date.");
  const active=events.filter(e=>!e.deletedAt&&e.date<=date);
  const ledger=replayInvestment(active);
  const voided=new Set(active.filter(e=>e.kind==="void").map(e=>e.voidsId));
  const effective=active.filter(e=>e.kind!=="void"&&!voided.has(e.id));
  const marks = latestPrices(prices, date);
  const instrumentKinds = new Map(instruments.map(instrument => [instrument.id, instrument.kind]));
  const rows=ledger.positions.map(p=>pricedPosition(p,marks.get(p.instrumentId),instrumentKinds.get(p.instrumentId),date));
  const sum=(values:number[])=>paise(values.reduce((s,v)=>s+v,0));
  const missing=rows.filter(p=>p.value===null).length;
  const pricedValue=sum(rows.map(p=>p.value??0));
  const realised=sum(rows.map(p=>p.realised)),dividends=sum(rows.map(p=>p.dividends)),fees=sum(rows.map(p=>p.fees));
  const unrealised=missing?null:sum(rows.map(p=>p.unrealised??0));
  // Net cash in paise before converting once per date to the solver's units.
  const grouped = new Map<string, bigint>();
  for (const event of effective) {
    const amount = event.kind === "buy" || event.kind === "opening" ? -event.gross - event.charges
      : event.kind === "sell" ? event.gross - event.charges
      : event.kind === "dividend" ? event.gross
      : event.kind === "fee" ? -event.gross : 0;
    if (amount) grouped.set(event.date, (grouped.get(event.date) ?? 0n) + BigInt(amount));
  }
  if (pricedValue) grouped.set(date, (grouped.get(date) ?? 0n) + BigInt(pricedValue));
  const netFlows: DatedFlow[] = [...grouped].filter(([, amount]) => amount !== 0n)
    .map(([date, amount]) => ({ date, amount: paise(Number(amount)) / 100 }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const opening=effective.some(e=>e.kind==="opening");
  const stale=rows.filter(r=>r.stale).length;
  const irr=!missing&&!stale&&!opening&&netFlows.length>=2?xirr(netFlows):null;
  const exposure=new Map<string,number>();
  const concentration=new Map<string,number>();
  for(const row of rows)if(row.value!==null&&row.value>0){exposure.set(row.kind,(exposure.get(row.kind)??0)+row.value);concentration.set(row.instrumentId,(concentration.get(row.instrumentId)??0)+row.value);}
  const shares=(m:Map<string,number>)=>[...m].map(([key,value])=>({key,value:paise(value),share:pricedValue?value/pricedValue:0})).sort((a,b)=>b.value-a.value);
  return {rows,pricedValue,missing,stale,realised,dividends,fees,unrealised,
    totalGain:unrealised===null?null:paise(realised+unrealised+dividends-fees),irr,opening,flows:netFlows,exposure:shares(exposure),concentration:shares(concentration)};
}
export function reconcileHoldings(events:InvestmentEvent[],observations:HoldingObservation[],date:string){
  const latest=new Map<string,HoldingObservation>();
  for(const o of observations.filter(o=>!o.deletedAt&&o.date<=date).sort((a,b)=>a.date.localeCompare(b.date)||a.updatedAt.localeCompare(b.updatedAt)||a.id.localeCompare(b.id)))latest.set(JSON.stringify([o.accountId,o.instrumentId]),o);
  return [...latest.values()].map(o=>{
    try{
      const p=replayInvestment(events.filter(e=>e.date<=o.date)).positions.find(p=>p.accountId===o.accountId&&p.instrumentId===o.instrumentId);
      const calculated=p?.units??0;
      return {observation:o,calculated,difference:calculated-o.units,error:null as string|null};
    }catch(e){return {observation:o,calculated:null,difference:null,error:(e as Error).message};}
  });
}
