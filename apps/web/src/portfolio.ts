import { portfolioAnalysis } from "@wealth/engine";
import { Repo } from "@wealth/data";
import { db } from "./db";
export const priceRepo=new Repo(db.investmentPrices);
export const observationRepo=new Repo(db.holdingObservations);
export const linkRepo=new Repo(db.portfolioLinks);
export const portfolioTables=[db.investmentAccounts,db.instruments,db.investmentEvents,db.investmentPrices,db.holdingObservations,db.portfolioLinks] as const;
export async function portfolioData(){
 return db.transaction("r",[...portfolioTables,db.assets,db.valuations],async()=>({
 accounts:await db.investmentAccounts.toArray(),instruments:await db.instruments.toArray(),events:await db.investmentEvents.toArray(),
 prices:await db.investmentPrices.toArray(),observations:await db.holdingObservations.toArray(),links:await db.portfolioLinks.toArray(),
 assets:await db.assets.toArray(),valuations:await db.valuations.toArray()
 }));
}
export function linkedValuations(data:Awaited<ReturnType<typeof portfolioData>>,date:string){
 const active=data.links.filter(l=>!l.deletedAt);
 if(!active.length)return {valuations:data.valuations,issues:[] as string[]};
 const analysis=portfolioAnalysis(data.events,data.prices,data.instruments,date);
 const issues:string[]=[];
 const linked=new Set(active.map(l=>l.assetId));
 const valuations=data.valuations.filter(v=>!linked.has(v.assetId));
 for(const l of active){
   const asset=data.assets.find(a=>a.id===l.assetId);
   if(!asset){issues.push("Linked asset missing: "+l.assetId);continue;}
   if(asset.deletedAt || (asset.acquisitionDate && asset.acquisitionDate>date))continue;
   const account=data.accounts.find(a=>a.id===l.accountId&&!a.deletedAt);
   const instrument=data.instruments.find(i=>i.id===l.instrumentId&&!i.deletedAt);
   if(!account||!instrument||asset.classKey!==instrument.kind){issues.push(asset.name+": invalid linked account, instrument or class.");continue;}
   const row=analysis.rows.find(p=>p.accountId===l.accountId&&p.instrumentId===l.instrumentId);
   if(!row||row.value===null){issues.push(asset.name+": ledger value missing; excluded, not replaced with stale manual balance.");continue;}
   const asOf=row.units===0?date:row.price!.date;
   valuations.push({id:"ledger:"+l.id,assetId:asset.id,asOf,value:row.value,kind:"manual",source:"linked ledger: "+(row.price?.source??"closed position"),version:1,createdAt:l.createdAt,updatedAt:l.updatedAt});
 }
 return {valuations,issues};
}
