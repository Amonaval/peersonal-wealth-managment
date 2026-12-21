import { afterEach, beforeEach, expect, it } from "vitest";
import { WealthDb, createRepos, seedDefaults, Repo, createInvestmentAccount, createInstrument, editInvestmentAccount, editInstrument, archiveInvestmentAccount, archiveInstrument, restoreInvestmentAccount, restoreInstrument, appendInvestmentEvents, assertInvestmentSelection, type EventDraft } from "./index";
import { paise } from "@wealth/domain";
let db:WealthDb,n=0,owner:string;
beforeEach(async()=>{db=new WealthDb("metadata-"+(++n));await db.open();await seedDefaults(db);owner=(await db.profiles.toArray())[0]!.id;});
afterEach(async()=>{db.close();await db.delete();});
const account=()=>createInvestmentAccount(db,{name:"Account",provider:"Provider",profileId:owner,kind:"demat"});
const instrument=(key="TEST")=>createInstrument(db,{name:"Instrument",key,kind:"equity"});
const event=(accountId:string,instrumentId:string):EventDraft=>({accountId,instrumentId,date:"2026-12-11",kind:"buy",units:1000000,gross:paise(1000),charges:paise(0),externalId:"test",source:"synthetic",sequence:0});
it("edits all unused fields, preserves identity, validates blanks, ISIN and reserved keys",async()=>{
 const a=await account(),i=await instrument(),other=await createRepos(db).profiles.create({name:"Other",relation:"other"});
 await expect(editInvestmentAccount(db,a,{...a,name:" "})).rejects.toThrow("required");
 const updated=await editInvestmentAccount(db,a,{...a,name:"Corrected",provider:"Other",profileId:other.id,kind:"other"});
 expect(updated).toMatchObject({id:a.id,version:2,profileId:other.id,kind:"other",name:"Corrected"});
 await expect(editInvestmentAccount(db,a,{...a,name:"Stale"})).rejects.toThrow("changed since review");
 await expect(editInstrument(db,i,{...i,isin:"invalid"})).rejects.toThrow("ISIN");
 const ext=await instrument("RESERVED");await archiveInstrument(db,ext);
 await expect(editInstrument(db,i,{...i,key:"reserved"})).rejects.toThrow("already registered");
 await expect(createInstrument(db,{name:"Duplicate",kind:"equity",key:"reserved"})).rejects.toThrow("already registered");
 const changed=await editInstrument(db,i,{...i,key:"new",isin:"INE000000001",kind:"etf"});
 expect(changed).toMatchObject({id:i.id,key:"INE000000001",isin:"INE000000001",kind:"etf",version:2});
 const removed=await editInstrument(db,changed,{...changed,key:"NEW",isin:""});
 expect(removed.key).toBe("NEW");expect(removed.isin).toBeUndefined();
});
it("archives unused records, preserves ID/key and version; archived account still protects profile",async()=>{
 const a=await account(),i=await instrument();
 await archiveInvestmentAccount(db,a);await archiveInstrument(db,i);
 const aa=(await db.investmentAccounts.get(a.id))!,ii=(await db.instruments.get(i.id))!;
 expect(aa.deletedAt).toBeTruthy();expect(ii.deletedAt).toBeTruthy();
 await expect(editInstrument(db,i,{...i,name:"Stale"})).rejects.toThrow("changed since review");
 await expect(appendInvestmentEvents(db,[event(a.id,i.id)],()=>undefined)).rejects.toThrow("Unknown account or instrument");
 await restoreInvestmentAccount(db,aa);await restoreInstrument(db,ii);
 expect(await db.investmentAccounts.get(a.id)).toMatchObject({id:a.id,version:3,deletedAt:null});
 expect(await db.instruments.get(i.id)).toMatchObject({id:i.id,key:i.key,version:3,deletedAt:null});
 await expect(restoreInstrument(db,ii)).rejects.toThrow("changed since review");
});
it("locks identity for all ledger history, including transfer targets and voids, but allows display correction",async()=>{
 const a=await account(),target=await account(),i=await instrument(),repos=new Repo(db.investmentEvents);
 const buy=await repos.create(event(a.id,i.id));
 await repos.create({...event(a.id,i.id),kind:"transfer",targetAccountId:target.id,externalId:"transfer"});
 await repos.create({...event(a.id,i.id),kind:"void",voidsId:buy.id,externalId:"void"});
 await repos.remove(buy.id,buy);
 const before=await db.investmentEvents.toArray();
 await expect(archiveInvestmentAccount(db,target)).rejects.toThrow("financial history");
 await expect(editInvestmentAccount(db,target,{...target,kind:"other"})).rejects.toThrow("locked");
 await expect(archiveInstrument(db,i)).rejects.toThrow("financial history");
 await expect(editInstrument(db,i,{...i,key:"DIFFERENT"})).rejects.toThrow("locked");
 await editInvestmentAccount(db,a,{...a,name:"Renamed",provider:"New Provider"});
 await editInstrument(db,i,{...i,name:"Renamed security"});
 expect(await db.investmentEvents.toArray()).toEqual(before);
});
it("protects price-only instruments, statement observations and archived links",async()=>{
 const a=await account(),i=await instrument(),priceOnly=await instrument("PRICE"),linked=await instrument("LINK");
 await new Repo(db.investmentPrices).create({instrumentId:priceOnly.id,date:"2026-12-11",price:paise(100),source:"manual"});
 await new Repo(db.holdingObservations).create({accountId:a.id,instrumentId:i.id,date:"2026-12-11",units:0,source:"statement"});
 const repo=new Repo(db.portfolioLinks),link=await repo.create({assetId:"synthetic",accountId:a.id,instrumentId:linked.id});await repo.remove(link.id,link);
 for(const rec of [i,priceOnly,linked]){
  await expect(archiveInstrument(db,rec)).rejects.toThrow("financial history");
  await expect(editInstrument(db,rec,{...rec,kind:"etf"})).rejects.toThrow("locked");
 }
 await expect(archiveInvestmentAccount(db,a)).rejects.toThrow("financial history");
});
it("serializes archive against reference creation",async()=>{
 const a=await account(),i=await instrument();
 const outcomes=await Promise.allSettled([archiveInstrument(db,i),appendInvestmentEvents(db,[event(a.id,i.id)],()=>undefined)]);
 expect(outcomes.filter(x=>x.status==="fulfilled")).toHaveLength(1);
 expect(!!(await db.instruments.get(i.id))?.deletedAt).toBe((await db.investmentEvents.count())===0);
});
it("rejects stale reviewed transaction/import identity even when record remains active",async()=>{
 const a=await account(),i=await instrument();
 await editInstrument(db,i,{...i,key:"CORRECTED"});
 await expect(db.transaction("rw",[db.investmentAccounts,db.instruments,db.investmentEvents],async()=>{
  await assertInvestmentSelection(db,[a],[i]);
  await appendInvestmentEvents(db,[event(a.id,i.id)],()=>undefined);
 })).rejects.toThrow("changed since review");
 expect(await db.investmentEvents.count()).toBe(0);
});


it("does not restore legacy archived metadata that has financial references",async()=>{
 const a=await account(),i=await instrument();
 await new Repo(db.investmentEvents).create(event(a.id,i.id));
 await new Repo(db.investmentAccounts).remove(a.id,a);await new Repo(db.instruments).remove(i.id,i);
 await expect(restoreInvestmentAccount(db,(await db.investmentAccounts.get(a.id))!)).rejects.toThrow("financial history");
 await expect(restoreInstrument(db,(await db.instruments.get(i.id))!)).rejects.toThrow("financial history");
});
