import { resolveWealthLinks } from "@wealth/engine";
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
export const linkedValuations = resolveWealthLinks;
