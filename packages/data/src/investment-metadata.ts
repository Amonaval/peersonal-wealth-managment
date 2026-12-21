import type { InvestmentAccount, Instrument, RecordMeta } from "@wealth/domain";
import type { WealthDb } from "./db";
import { Repo, recordState, systemClock, type Clock, type NewRecord } from "./repo";
import { requireActiveProfile } from "./profiles";

export type AccountFields = Pick<InvestmentAccount,"name"|"provider"|"profileId"|"kind">;
export type InstrumentFields = Pick<Instrument,"name"|"key"|"isin"|"kind">;

export function investmentMetadataTables(db:WealthDb) {
  return [db.profiles,db.investmentAccounts,db.instruments,db.investmentEvents,db.investmentPrices,db.holdingObservations,db.portfolioLinks];
}

/** One reference projection for the editor and its transactional guard. Include tombstones and transfer targets. */
export async function investmentReferences(db:WealthDb) {
  const [events,prices,observations,links]=await Promise.all([
    db.investmentEvents.toArray(),db.investmentPrices.toArray(),db.holdingObservations.toArray(),db.portfolioLinks.toArray(),
  ]);
  const accounts=new Set<string>(),instruments=new Set<string>();
  for(const event of events){accounts.add(event.accountId);if(event.targetAccountId)accounts.add(event.targetAccountId);instruments.add(event.instrumentId);}
  for(const price of prices)instruments.add(price.instrumentId);
  for(const row of [...observations,...links]){accounts.add(row.accountId);instruments.add(row.instrumentId);}
  return {accounts,instruments,events};
}

function required(value:string,label:string){const trimmed=value.trim();if(!trimmed)throw new Error(label+" is required.");return trimmed;}
export function accountFields(draft:AccountFields):AccountFields {
  if(!["demat","mutual_fund","other"].includes(draft.kind))throw new Error("Choose a valid account type.");
  return {name:required(draft.name,"Account name"),provider:required(draft.provider,"Provider"),profileId:draft.profileId,kind:draft.kind};
}
function instrumentIdentity(draft:InstrumentFields):InstrumentFields {
  const key=required(draft.key,"Symbol or unique key").toUpperCase(),isin=draft.isin?.trim().toUpperCase()||undefined;
  if(isin&&!/^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(isin))throw new Error("Enter a valid 12-character ISIN.");
  if(!["equity","etf","mutual_fund"].includes(draft.kind))throw new Error("Choose a valid instrument type.");
  return {name:required(draft.name,"Instrument name"),key:isin||key,isin,kind:draft.kind};
}
async function ensureUniqueKey(db:WealthDb,key:string,id?:string){
  const existing=await db.instruments.where("key").equals(key).first();
  if(existing&&existing.id!==id)throw new Error("This symbol or ISIN is already registered, including archived instruments.");
}
function checked<T extends RecordMeta>(current:T|undefined,reviewed:T,archived=false):T{
  if(!current||!!current.deletedAt!==archived||recordState(current)!==recordState(reviewed))throw new Error("Record changed since review. Reopen the editor; nothing was saved.");
  return current;
}

/** Recheck reviewed metadata in the same write transaction as recording/importing an event or quote. */
export async function assertInvestmentSelection(db:WealthDb,accounts:InvestmentAccount[],instruments:Instrument[]){
  for(const a of accounts)checked(await db.investmentAccounts.get(a.id),a);
  for(const i of instruments)checked(await db.instruments.get(i.id),i);
}

export async function createInstrument(db:WealthDb,draft:NewRecord<Instrument>,clock:Clock=systemClock){
  const fields=instrumentIdentity(draft);
  return db.transaction("rw",db.instruments,async()=>{
    await ensureUniqueKey(db,fields.key);
    return new Repo(db.instruments,clock).create({...fields,...(draft.id?{id:draft.id}:{})});
  });
}
export async function editInvestmentAccount(db:WealthDb,reviewed:InvestmentAccount,draft:AccountFields,clock:Clock=systemClock){
  const fields=accountFields(draft);
  return db.transaction("rw",investmentMetadataTables(db),async()=>{
    const current=checked(await db.investmentAccounts.get(reviewed.id),reviewed);
    await requireActiveProfile(db,fields.profileId);
    if((fields.profileId!==current.profileId||fields.kind!==current.kind)&&(await investmentReferences(db)).accounts.has(current.id))throw new Error("Owner and account type are locked because this account has financial history.");
    return new Repo(db.investmentAccounts,clock).update(current.id,fields,reviewed);
  });
}
export async function editInstrument(db:WealthDb,reviewed:Instrument,draft:InstrumentFields,clock:Clock=systemClock){
  return db.transaction("rw",investmentMetadataTables(db),async()=>{
    const current=checked(await db.instruments.get(reviewed.id),reviewed);
    const changed=draft.key.trim()!==current.key|| (draft.isin?.trim()||undefined)!==(current.isin||undefined)||draft.kind!==current.kind;
    if(changed&&(await investmentReferences(db)).instruments.has(current.id))throw new Error("Symbol, ISIN and instrument type are locked because this instrument has financial history.");
    // A name-only edit must preserve even legacy noncanonical identifiers exactly.
    const fields=changed?instrumentIdentity(draft):{name:required(draft.name,"Instrument name")};
    if("key" in fields)await ensureUniqueKey(db,fields.key,current.id);
    return new Repo(db.instruments,clock).update(current.id,fields,reviewed);
  });
}
export async function archiveInvestmentAccount(db:WealthDb,reviewed:InvestmentAccount,clock:Clock=systemClock){
  return db.transaction("rw",investmentMetadataTables(db),async()=>{
    const current=checked(await db.investmentAccounts.get(reviewed.id),reviewed);
    if((await investmentReferences(db)).accounts.has(current.id))throw new Error("This account has financial history (transactions, statements or wealth links) and cannot be archived.");
    await new Repo(db.investmentAccounts,clock).remove(current.id,reviewed);
  });
}
export async function archiveInstrument(db:WealthDb,reviewed:Instrument,clock:Clock=systemClock){
  return db.transaction("rw",investmentMetadataTables(db),async()=>{
    const current=checked(await db.instruments.get(reviewed.id),reviewed);
    if((await investmentReferences(db)).instruments.has(current.id))throw new Error("This instrument has financial history (transactions, prices, statements or wealth links) and cannot be archived.");
    await new Repo(db.instruments,clock).remove(current.id,reviewed);
  });
}
export async function restoreInvestmentAccount(db:WealthDb,reviewed:InvestmentAccount,clock:Clock=systemClock){
  return db.transaction("rw",investmentMetadataTables(db),async()=>{
    const current=checked(await db.investmentAccounts.get(reviewed.id),reviewed,true);
    if((await investmentReferences(db)).accounts.has(current.id))throw new Error("This archived account has financial history. It cannot be restored through unused-record maintenance.");
    await requireActiveProfile(db,current.profileId);
    await new Repo(db.investmentAccounts,clock).restore(current.id,reviewed);
  });
}
export async function restoreInstrument(db:WealthDb,reviewed:Instrument,clock:Clock=systemClock){
  return db.transaction("rw",investmentMetadataTables(db),async()=>{
    const current=checked(await db.instruments.get(reviewed.id),reviewed,true);
    if((await investmentReferences(db)).instruments.has(current.id))throw new Error("This archived instrument has financial history. It cannot be restored through unused-record maintenance.");
    await ensureUniqueKey(db,current.key,current.id);
    await new Repo(db.instruments,clock).restore(current.id,reviewed);
  });
}
