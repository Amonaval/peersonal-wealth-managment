import { expect, it } from "vitest";
import { paise, type Asset, type AssetClassDef, type RecordMeta, type Valuation, type Ownership } from "@wealth/domain";
import { netWorth, resolveWealthLinks, type WealthLinkInput } from "@wealth/engine";
import { allocationTree, allocationLevel } from "./allocationTree";

const date="2026-12-10";
const meta=(id:string):RecordMeta=>({id,version:1,createdAt:date+"T00:00:00Z",updatedAt:date+"T00:00:00Z"});
const cls=(key:string,parentKey?:string):AssetClassDef=>({...meta(key),key,name:key,parentKey,builtIn:true,valuationMethod:"manual",countsTowardsNetWorth:true});
const classes=[cls("property"),cls("residential","property"),cls("flat","residential"),cls("equity"),cls("cash")];
const asset=(id:string,classKey:string):Asset=>({...meta(id),name:id,classKey,currency:"INR",liquidity:"liquid",tags:[]});
const mark=(assetId:string,value:number,asOf=date):Valuation=>({...meta("v-"+assetId),assetId,value:paise(value),asOf,kind:"manual",source:"synthetic"});
function fixture():WealthLinkInput {
  return {
    assets:[asset("direct","property"),asset("house","residential"),asset("flat","flat"),asset("stock","equity"),asset("zero","cash"),asset("unknown","cash"),{...asset("archived","cash"),deletedAt:date},asset("future","cash")],
    valuations:[mark("direct",7000000),mark("house",30000000),mark("flat",5000000),mark("stock",90000),mark("zero",0),mark("archived",999),mark("future",999,"2026-12-11")],
    links:[{...meta("link"),assetId:"stock",accountId:"account",instrumentId:"share"}],
    accounts:[{...meta("account"),name:"Account",provider:"Synthetic",profileId:"p",kind:"demat"}],
    instruments:[{...meta("share"),key:"SHARE",name:"Share",kind:"equity"},{...meta("other"),key:"OTHER",name:"Other",kind:"equity"}],
    events:["share","other"].map(instrumentId=>({...meta(instrumentId),accountId:"account",instrumentId,date,kind:"buy",units:10000000,gross:paise(90000),charges:paise(0),externalId:instrumentId,source:"synthetic",sequence:0})),
    prices:[{...meta("price"),instrumentId:"share",date,price:paise(12000),source:"synthetic mark"},{...meta("other-price"),instrumentId:"other",date,price:paise(30000),source:"synthetic mark"}],
  };
}
function calculate(data=fixture(),ownerships?:Ownership[],profileId?:string) {
  const linked=resolveWealthLinks(data,date);
  const result=netWorth({asOf:date,assets:data.assets,valuations:linked.valuations,liabilities:[],classes,ownerships,profileId});
  return {result,roots:allocationTree(result.lines,classes,data.assets,result.contributions,result.totalAssets)};
}

it("reconciles every level, direct parent assets, linked replacement, explicit zero and exclusions",()=>{
  const {result,roots}=calculate();
  // Independent arithmetic: 70k + 3L + 50k + 10 shares * 120 = 4,21,200 rupees.
  expect(result.totalAssets).toBe(42120000);
  expect(roots.map(n=>[n.id,n.value])).toEqual([["class:property",42000000],["class:equity",120000],["class:cash",0]]);
  const prop=allocationLevel(roots,["class:property"]);
  expect(prop.total).toBe(42000000);
  expect(prop.nodes.map(n=>[n.id,n.value])).toEqual([["class:residential",35000000],["asset:direct",7000000]]);
  const residential=allocationLevel(roots,["class:property","class:residential"]);
  expect(residential.nodes.map(n=>[n.id,n.value])).toEqual([["asset:house",30000000],["class:flat",5000000]]);
  expect(allocationLevel(roots,["class:property","class:residential","class:flat"]).nodes.map(n=>n.id)).toEqual(["asset:flat"]);
  expect(allocationLevel(roots,["class:equity"]).nodes[0]).toMatchObject({id:"asset:stock",value:120000,date});
  expect(allocationLevel(roots,["class:cash"]).nodes.map(n=>n.id)).toEqual(["asset:zero"]);
  expect(allocationLevel(roots,["class:cash"]).sharesValid).toBe(false);
});

it("keeps ownership-scaled contributions and omits unresolved linked holdings",()=>{
  const data=fixture();
  const ownerships:Ownership[]=["p","q"].map(profileId=>({...meta(profileId),subjectType:"asset",subjectId:"stock",profileId,legalBps:5000,economicBps:5000,taxBps:5000}));
  expect(calculate(data,ownerships,"p").roots.map(n=>n.value)).toEqual([60000]);
  data.prices=[];
  const unresolved=calculate(data);
  expect(unresolved.roots.some(n=>n.id==="class:equity")).toBe(false);
  expect(unresolved.result.totalAssets).toBe(42000000);
});
it("suppresses proportional charts for signed contributions and rejects inconsistent totals",()=>{
  const data=fixture();
  data.valuations.push(mark("negative",-1));
  data.assets.push(asset("negative","property"));
  const {roots,result}=calculate(data);
  expect(allocationLevel(roots,[]).sharesValid).toBe(false);
  expect(allocationLevel(roots,["class:property"]).sharesValid).toBe(false);
  expect(()=>allocationTree(result.lines,classes,data.assets,result.contributions,paise(0))).toThrow(/total differs/);
  expect(allocationLevel(roots,["class:property","class:missing"]).trail.map(n=>n.id)).toEqual(["class:property"]);
});
