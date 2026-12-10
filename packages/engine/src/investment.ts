import { paise, isInvestmentDate, type InvestmentEvent, type Paise } from "@wealth/domain";

export interface AcquisitionLot {
  eventId: string;
  acquired: string;
  sequence: number;
  units: number;
  cost: Paise;
}
export interface Position {
  accountId: string;
  instrumentId: string;
  lots: AcquisitionLot[];
  units: number;
  cost: Paise;
  realised: Paise;
  dividends: Paise;
  fees: Paise;
}
export interface Disposal {
  eventId: string;
  acquisitionEventId: string;
  acquired: string;
  sold: string;
  units: number;
  cost: Paise;
  proceeds: Paise;
}
export interface LedgerResult { positions: Position[]; disposals: Disposal[]; }
const validInt = (n:number) => Number.isSafeInteger(n) && n>=0;
function proportion(value:number, part:number, whole:number):Paise {
  if (whole<=0) throw new Error("Invalid allocation denominator.");
  return paise(Number((BigInt(value)*BigInt(part)*2n+BigInt(whole))/(2n*BigInt(whole))));
}
function scaleUnits(units:number,n:number,d:number):number {
  const a=BigInt(units)*BigInt(n);
  if(a%BigInt(d)!==0n) throw new Error("Corporate action requires fractional-unit adjustment; not supported.");
  const result=Number(a/BigInt(d));
  if(!validInt(result)) throw new Error("Unit overflow.");
  return result;
}
/** FIFO replay. All monetary inputs are nonnegative; direction follows event kind. No tax rates assumed. */
export function replayInvestment(events: InvestmentEvent[]): LedgerResult {
  const active=events.filter(e=>!e.deletedAt);
  const byId=new Map(active.map(e=>[e.id,e]));
  if(byId.size!==active.length)throw new Error("Duplicate ledger record ID.");
  const orderKeys=new Set<string>();
  const voided=new Set<string>();
  for(const e of active) if(e.kind==="void"){
    if(!isInvestmentDate(e.date)||e.units||e.gross||e.charges)throw new Error("Invalid correction fields.");
    const target=byId.get(e.voidsId??"");
    if(!target||e.date<target.date||target.kind==="void"||target.accountId!==e.accountId||target.instrumentId!==e.instrumentId||voided.has(target.id))throw new Error("Invalid correction reference.");
    voided.add(target.id);
  }
  const map=new Map<string,Position>(), disposals:Disposal[]=[];
  const get=(a:string,i:string)=>{const key=JSON.stringify([a,i]);let p=map.get(key);if(!p){p={accountId:a,instrumentId:i,lots:[],units:0,cost:paise(0),realised:paise(0),dividends:paise(0),fees:paise(0)};map.set(key,p);}return p;};
  const refresh=(p:Position)=>{p.lots.sort((a,b)=>a.acquired.localeCompare(b.acquired)||a.sequence-b.sequence||a.eventId.localeCompare(b.eventId));p.units=p.lots.reduce((s,l)=>s+l.units,0);if(!validInt(p.units))throw new Error("Unit overflow.");p.cost=paise(p.lots.reduce((s,l)=>s+l.cost,0));};
  const take=(p:Position,units:number)=>{
    if(units<=0||units>p.units)throw new Error("Insufficient holdings; add earlier acquisition history.");
    const result:AcquisitionLot[]=[];let left=units;
    while(left>0){const lot=p.lots[0]!;const qty=Math.min(left,lot.units);const cost=proportion(lot.cost,qty,lot.units);result.push({...lot,units:qty,cost});lot.units-=qty;lot.cost=paise(lot.cost-cost);left-=qty;if(!lot.units)p.lots.shift();}
    refresh(p);return result;
  };
  const sorted=active.filter(e=>e.kind!=="void"&&!voided.has(e.id)).sort((a,b)=>a.date.localeCompare(b.date)||a.sequence-b.sequence||a.id.localeCompare(b.id));
  for(const e of sorted){
    try{
      if(!isInvestmentDate(e.date)||!validInt(e.units)||!validInt(e.gross)||!validInt(e.charges)||!validInt(e.sequence))throw new Error("Invalid date, units, money or sequence.");
      const orderKey=JSON.stringify([e.accountId,e.instrumentId,e.date,e.sequence]);
      if(orderKeys.has(orderKey))throw new Error("Use a distinct same-day sequence for each event in this position.");
      orderKeys.add(orderKey);
      if(e.kind==="transfer"){const destKey=JSON.stringify([e.targetAccountId,e.instrumentId,e.date,e.sequence]);if(orderKeys.has(destKey))throw new Error("Transfer sequence conflicts with destination event.");orderKeys.add(destKey);}
      const p=get(e.accountId,e.instrumentId);
      switch(e.kind){
        case "buy": case "opening":
          if(!e.units)throw new Error("Positive acquisition quantity required.");
          p.lots.push({eventId:e.id,acquired:e.date,sequence:e.sequence,units:e.units,cost:paise(e.gross+e.charges)});break;
        case "sell":{
          if(e.charges>e.gross)throw new Error("Sale charges exceed gross proceeds.");
          const lots=take(p,e.units);let remaining=paise(e.gross-e.charges),units=e.units;
          for(const l of lots){const proceeds=proportion(remaining,l.units,units);remaining=paise(remaining-proceeds);units-=l.units;p.realised=paise(p.realised+proceeds-l.cost);disposals.push({eventId:e.id,acquisitionEventId:l.eventId,acquired:l.acquired,sold:e.date,units:l.units,cost:l.cost,proceeds});}break;
        }
        case "transfer":{
          if(!e.targetAccountId||e.targetAccountId===e.accountId||e.gross||e.charges)throw new Error("Transfer must have a distinct destination and no cash effect.");
          const dest=get(e.targetAccountId,e.instrumentId);dest.lots.push(...take(p,e.units));refresh(dest);break;
        }
        case "split": case "bonus":{
          const n=e.ratioNumerator??0,d=e.ratioDenominator??0;
          if(!validInt(n)||!validInt(d)||!n||!d||!p.units||e.units||e.gross||e.charges)throw new Error("Invalid corporate action ratio or fields.");
          if(e.kind==="split")for(const l of p.lots)l.units=scaleUnits(l.units,n,d);
          else p.lots.push({eventId:e.id,acquired:e.date,sequence:e.sequence,units:scaleUnits(p.units,n,d),cost:paise(0)});
          break;
        }
        case "dividend": if(e.units||e.charges)throw new Error("Dividend requires zero units and charges.");p.dividends=paise(p.dividends+e.gross);break;
        case "fee": if(e.units||e.charges)throw new Error("Standalone fee requires zero units and charges.");p.fees=paise(p.fees+e.gross);break;
        default: throw new Error("Unsupported event.");
      }
      refresh(p);
    }catch(err){throw new Error("Event "+e.externalId+" ("+e.date+"): "+(err as Error).message);}
  }
  return {positions:[...map.values()],disposals};
}
