import { resolveWealthLinks } from "@wealth/engine";
import { Repo, type WealthDb } from "@wealth/data";
import { db } from "./db";
export const priceRepo=new Repo(db.investmentPrices);
export const observationRepo=new Repo(db.holdingObservations);
export const linkRepo=new Repo(db.portfolioLinks);
export const portfolioTablesFor=(d:WealthDb)=>[d.investmentAccounts,d.instruments,d.investmentEvents,d.investmentPrices,d.holdingObservations,d.portfolioLinks] as const;
export const portfolioTables=portfolioTablesFor(db);
export async function portfolioData(d=db){
 return d.transaction("r",[...portfolioTablesFor(d),d.assets,d.valuations],async()=>({
 accounts:await d.investmentAccounts.toArray(),instruments:await d.instruments.toArray(),events:await d.investmentEvents.toArray(),
 prices:await d.investmentPrices.toArray(),observations:await d.holdingObservations.toArray(),links:await d.portfolioLinks.toArray(),
 assets:await d.assets.toArray(),valuations:await d.valuations.toArray()
 }));
}
export const linkedValuations = resolveWealthLinks;
