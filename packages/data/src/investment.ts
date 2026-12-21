import { Repo, newId, systemClock, type NewRecord, type Clock } from "./repo";
import type { WealthDb } from "./db";
import { accountFields } from "./investment-metadata";
import { requireActiveProfile } from "./profiles";
import type { InvestmentAccount, InvestmentEvent } from "@wealth/domain";

export function investmentRepos(db:WealthDb,clock:Clock=systemClock){
  return {accounts:new Repo(db.investmentAccounts,clock),instruments:new Repo(db.instruments,clock)};
}
/** Owner validity and account creation share one write transaction. */
export async function createInvestmentAccount(db: WealthDb, draft: NewRecord<InvestmentAccount>, clock: Clock = systemClock) {
  return db.transaction("rw", [db.profiles, db.investmentAccounts], async () => {
    await requireActiveProfile(db, draft.profileId);
    return investmentRepos(db, clock).accounts.create({...draft,...accountFields(draft)});
  });
}
export type EventDraft = NewRecord<InvestmentEvent>;
/** Validator supplied by the caller (pure engine), avoiding a persistence-to-engine dependency. */
export type LedgerValidator = (events:InvestmentEvent[])=>unknown;
export async function appendInvestmentEvents(db:WealthDb,drafts:EventDraft[],validate:LedgerValidator,clock:Clock=systemClock){
  return db.transaction("rw",[db.investmentAccounts,db.instruments,db.investmentEvents],async()=>{
    const existing=await db.investmentEvents.toArray();
    if(!drafts.length)throw new Error("No investment events to append.");
    const accounts=new Map((await db.investmentAccounts.toArray()).filter(a=>!a.deletedAt).map(a=>[a.id,a]));
    const instruments=new Set((await db.instruments.toArray()).filter(a=>!a.deletedAt).map(a=>a.id));
    const keys=new Set(existing.map(e=>JSON.stringify([e.accountId,e.externalId])));
    const result:InvestmentEvent[]=[];
    for(const d of drafts){
      const account=accounts.get(d.accountId);
      if(!account||!instruments.has(d.instrumentId))throw new Error("Unknown account or instrument.");
      if(!d.externalId.trim()||!d.source.trim())throw new Error("Event ID and source are required.");
      const key=JSON.stringify([d.accountId,d.externalId]);
      if(keys.has(key))throw new Error("Duplicate event ID: "+d.externalId);
      keys.add(key);
      if(d.kind==="transfer"){
        const target=accounts.get(d.targetAccountId??"");
        if(!target||target.profileId!==account.profileId)throw new Error("Transfer requires two accounts of the same owner.");
      }
      const ts=clock.now().toISOString();
      result.push({...d,id:d.id??newId(clock),version:1,createdAt:ts,updatedAt:ts,deletedAt:null});
    }
    validate([...existing,...result]);
    await db.investmentEvents.bulkAdd(result);
    return result;
  });
}
