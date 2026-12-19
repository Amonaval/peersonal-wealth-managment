import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { WealthDb, createRepos, seedDefaults, editProfile, archiveProfile, restoreProfile, createInvestmentAccount, investmentRepos, requireActiveProfile } from "./index";

let db: WealthDb;
let n=0;
beforeEach(async()=>{db=new WealthDb("profile-lifecycle-"+(++n));await db.open();await seedDefaults(db);});
afterEach(async()=>{db.close();await db.delete();});
const spouse=()=>createRepos(db).profiles.create({name:"Synthetic spouse",relation:"spouse"});
const account=(profileId:string)=>({name:"Synthetic account",provider:"Synthetic broker",kind:"demat" as const,profileId});
const own=(profileId:string)=>({profileId,subjectId:"synthetic-asset",subjectType:"asset" as const,legalBps:10000,economicBps:10000,taxBps:10000});
describe("profile lifecycle",()=>{
 it("corrects identity in place, rejects blank names and stale state, preserves self",async()=>{
  const p=await spouse();
  await expect(editProfile(db,p,"   ","spouse")).rejects.toThrow("Name required");
  const updated=await editProfile(db,p," Corrected ","other");
  expect(updated).toMatchObject({id:p.id,createdAt:p.createdAt,name:"Corrected",relation:"other",version:2});
  await expect(editProfile(db,p,"Stale","spouse")).rejects.toThrow();
  await expect(archiveProfile(db,p)).rejects.toThrow("changed since review");
  const self=(await createRepos(db).profiles.list()).find(x=>x.relation==="self")!;
  await expect(archiveProfile(db,self)).rejects.toThrow("self profile");
  await expect(editProfile(db,self,"Me","other")).rejects.toThrow("self profile");
  await expect(editProfile(db,updated,"Me","self")).rejects.toThrow("self profile");
  expect(await editProfile(db,self,"My name","self")).toMatchObject({id:self.id,name:"My name"});
 });
 it("retains archived ownership history, rejects active ownership even on an archived subject",async()=>{
  const p=await spouse(),repos=createRepos(db);
  const assignment=await repos.ownerships.create(own(p.id));
  await expect(archiveProfile(db,p)).rejects.toThrow("active ownership assignment");
  expect(await repos.ownerships.get(assignment.id)).toEqual(assignment);
  await repos.ownerships.remove(assignment.id,assignment);
  const historical=await repos.ownerships.get(assignment.id);
  await archiveProfile(db,p);
  const archived=(await repos.profiles.get(p.id))!;
  expect(archived.deletedAt).toBeTruthy();
  expect(await repos.ownerships.get(assignment.id)).toEqual(historical);
  await expect(requireActiveProfile(db,p.id)).rejects.toThrow("no longer active");
  await expect(createInvestmentAccount(db,account(p.id))).rejects.toThrow("no longer active");
  await restoreProfile(db,archived);
  expect(await repos.profiles.get(p.id)).toMatchObject({id:p.id,deletedAt:null,version:3});
  await expect(restoreProfile(db,archived)).rejects.toThrow("changed since review");
 });
 it("blocks accounts including archived accounts",async()=>{
  const p=await spouse(),a=await createInvestmentAccount(db,account(p.id));
  await expect(archiveProfile(db,p)).rejects.toThrow("investment account");
  await investmentRepos(db).accounts.remove(a.id,a);
  await expect(archiveProfile(db,p)).rejects.toThrow("investment account");
  expect((await db.profiles.get(p.id))?.deletedAt).toBeNull();
 });
 it("archive and concurrent account creation cannot produce an inactive owner reference",async()=>{
  const p=await spouse();
  const results=await Promise.allSettled([archiveProfile(db,p),createInvestmentAccount(db,account(p.id))]);
  expect(results.filter(x=>x.status==="fulfilled")).toHaveLength(1);
  const current=await db.profiles.get(p.id),accounts=await db.investmentAccounts.where("profileId").equals(p.id).toArray();
  expect(!!current?.deletedAt).toBe(accounts.length===0);
 });
 it("archive and concurrent reviewed ownership attachment are serialized",async()=>{
  const p=await spouse();
  const results=await Promise.allSettled([archiveProfile(db,p),db.transaction("rw",[db.profiles,db.ownerships],async()=>{
   await requireActiveProfile(db,p.id);
   await createRepos(db).ownerships.create(own(p.id));
  })]);
  expect(results.filter(x=>x.status==="fulfilled")).toHaveLength(1);
  expect(!!(await db.profiles.get(p.id))?.deletedAt).toBe((await db.ownerships.where("profileId").equals(p.id).count())===0);
 });
});
