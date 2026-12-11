import { isInvestmentDate,paise,parseRupeesString,type MonthlyObservation,type Paise,type Snapshot } from "@wealth/domain";
import { latestValuations } from "@wealth/engine";
import { db,repos } from "./db";
import { today } from "./wealth";
import { saveMonthlyBook,readMonthlyBook,type MonthlyData,type MonthlyKind,flowKinds,monthFlows } from "./monthlyBook";

export type HistoricalColumn=Pick<MonthlyObservation,"subjectKey"|"name"|"kind"|"classKey">;
export type CellEdit={month:string;key:string;raw:string};
export type HistoricalCell=HistoricalColumn&{value:Paise};
export function latestObservations(rows:MonthlyObservation[],month:string){
 const all=rows.filter(r=>r.month===month&&!r.deletedAt);
 const superseded=new Set(all.flatMap(r=>r.supersedesId?[r.supersedesId]:[]));
 const result=new Map<string,MonthlyObservation>();
 for(const r of all.filter(r=>!superseded.has(r.id))){if(result.has(r.subjectKey))throw new Error("Conflicting historical revisions.");result.set(r.subjectKey,r);}
 return result;
}
export function historicalView(snapshot:Snapshot|undefined,observations:MonthlyObservation[],month:string,drafts:HistoricalCell[]=[]){
 const cells=new Map<string,HistoricalCell>();
 if(snapshot?.details){
  for(const a of snapshot.details.household.accounts){const key=a.kind+":"+a.id;cells.set(key,{subjectKey:key,name:a.name,kind:a.kind,classKey:a.classKey,value:a.value});}
 }else if(snapshot){
  for(const [k,v] of Object.entries(snapshot.byClass))cells.set("category:"+k,{subjectKey:"category:"+k,name:k,kind:"category",classKey:k,value:v});
  cells.set("liability:captured-total",{subjectKey:"liability:captured-total",name:"Captured total loans",kind:"liability",value:snapshot.totalLiabilities});
 }
 for(const a of latestObservations(observations,month).values())cells.set(a.subjectKey,a);
 for(const a of drafts)cells.set(a.subjectKey,a);
 const classes=new Map<string,bigint>();let debt=0n;
 const categoryOverrides=new Map([...cells.values()].filter(a=>a.kind==="category").map(a=>[a.classKey!,BigInt(a.value)]));
 const totalDebt=cells.get("liability:captured-total");
 for(const a of cells.values()){
  if(a.kind==="liability"){if(a.subjectKey!=="liability:captured-total")debt+=BigInt(a.value);}
  else if(a.kind==="asset"&&!categoryOverrides.has(a.classKey!))classes.set(a.classKey!,(classes.get(a.classKey!)??0n)+BigInt(a.value));
 }
 for(const [k,v] of categoryOverrides)classes.set(k,v);
 if(totalDebt)debt=BigInt(totalDebt.value);
 const totalAssets=paise(Number([...classes.values()].reduce((s,v)=>s+v,0n)));
 const totalLiabilities=paise(Number(debt));
 return {cells,byClass:Object.fromEntries([...classes].map(([k,v])=>[k,paise(Number(v))])),totalAssets,totalLiabilities,netWorth:paise(Number(BigInt(totalAssets)-debt)),hasAssets:classes.size>0,hasDebt:totalDebt!==undefined||[...cells.values()].some(a=>a.kind==="liability"),categoryOverrides,totalDebt:!!totalDebt};
}
export function validPastMonth(month:string,date=today()){return /^\d{4}-\d{2}$/.test(month)&&isInvestmentDate(month+"-01")&&month<date.slice(0,7);}
export function parseSheetAmount(raw:string){const v=parseRupeesString(raw);if(!raw.trim()||v===null||v<0)throw new Error("Enter a nonnegative rupee amount with at most two decimals.");return v;}
export function pasteRectangle(text:string){
 if(text.length>100000)throw new Error("Paste at most 100 KB.");
 const rows=text.replace(/\r\n/g,"\n").replace(/\r/g,"\n").replace(/\n$/,"").split("\n").map(r=>r.split("\t"));
 if(!rows.length||rows.length*rows[0]!.length>1000||rows.some(r=>r.length!==rows[0]!.length))throw new Error("Paste a rectangular range of at most 1,000 cells.");
 return rows;
}
export function historicalColumns(data:MonthlyData):Map<string,HistoricalColumn>{
 const columns=new Map<string,HistoricalColumn>();
 for(const c of data.wealth.classes.filter(c=>!c.deletedAt&&c.countsTowardsNetWorth&&!c.parentKey))columns.set("category:"+c.key,{subjectKey:"category:"+c.key,name:c.name,kind:"category",classKey:c.key});
 for(const s of data.wealth.snapshots)for(const a of s.details?.household.accounts??[]){const key=a.kind+":"+a.id;columns.set(key,{subjectKey:key,name:a.name,kind:a.kind,classKey:a.classKey});}
 for(const a of data.observations)if(a.month&&!a.deletedAt)columns.set(a.subjectKey,{subjectKey:a.subjectKey,name:a.name,kind:a.kind,classKey:a.classKey});
 const classes=new Map(data.wealth.classes.map(c=>[c.key,c]));
 for(const row of data.balances){
  if(row.kind==="liability"){columns.set(row.key,{subjectKey:row.key,name:row.record.name,kind:"liability"});continue;}
  let cls=classes.get(row.record.classKey);const seen=new Set<string>();
  while(cls?.parentKey&&!seen.has(cls.key)){seen.add(cls.key);cls=classes.get(cls.parentKey);}
  if(cls?.countsTowardsNetWorth&&!cls.deletedAt&&!cls.parentKey&&!row.blocked)columns.set(row.key,{subjectKey:row.key,name:row.record.name,kind:"asset",classKey:cls.key});
 }
 columns.set("liability:captured-total",{subjectKey:"liability:captured-total",name:"Total loans",kind:"liability"});
 return columns;
}
/** Historical household edits are isolated from the live registry and ledger. */
export async function saveSheet(data:MonthlyData,date:string,edits:CellEdit[]){
 if(date!==today())throw new Error("Date changed; reopen the sheet.");
 if(new Set(edits.map(e=>e.month+":"+e.key)).size!==edits.length)throw new Error("Duplicate edited cell.");
 const columns=historicalColumns(data);
 const grouped=new Map<string,CellEdit[]>();
 for(const e of edits){parseSheetAmount(e.raw);if(e.month!==date.slice(0,7)&&!validPastMonth(e.month,date))throw new Error("Invalid reporting month.");grouped.set(e.month,[...(grouped.get(e.month)??[]),e]);}
 return db.transaction("rw",db.tables,async()=>{
  const fresh=await db.monthlyObservations.toArray();
  const snapshots=await repos.snapshots.list();
  const links=await db.portfolioLinks.toArray();
  let count=0;
  for(const [month,items] of grouped){
   const captured=(list:Snapshot[])=>list.filter(s=>!s.deletedAt&&s.date.slice(0,7)===month).sort((a,b)=>b.date.localeCompare(a.date))[0];
   const snapshot=captured(data.wealth.snapshots);
   const base=month===date.slice(0,7)?null:historicalView(snapshot,data.observations,month);
   const balanceDraft:Record<string,string>={},flowDraft:Partial<Record<MonthlyKind,string>>={};
   const historical:HistoricalCell[]=[];
   for(const e of items){
    if(e.key.startsWith("flow:")){const k=e.key.slice(5) as MonthlyKind;if(!flowKinds.includes(k))throw new Error("Invalid cash-flow cell.");flowDraft[k]=e.raw;continue;}
    if(month===date.slice(0,7)){
      if(!data.balances.some(r=>r.key===e.key&&!r.blocked))throw new Error("Choose an individual editable account.");
      balanceDraft[e.key]=e.raw;continue;
    }
    const col=base?.cells.get(e.key)??columns.get(e.key);if(!col)throw new Error("Unknown historical column.");
    if(col.kind==="asset"&&links.some(l=>!l.deletedAt&&"asset:"+l.assetId===e.key))throw new Error("Linked holdings cannot be manually revised here.");
    const {subjectKey,name,kind,classKey}=col;
    historical.push({subjectKey,name,kind,classKey,value:parseSheetAmount(e.raw)});
   }
   if(historical.length){
    const savedSnapshot=captured(snapshots);
    if(JSON.stringify(savedSnapshot)!==JSON.stringify(snapshot))throw new Error("Historical capture changed. Discard drafts and reopen.");
    const old=latestObservations(data.observations,month),now=latestObservations(fresh,month);
    if(JSON.stringify([...old].sort(([a],[b])=>a.localeCompare(b)))!==JSON.stringify([...now].sort(([a],[b])=>a.localeCompare(b))))throw new Error("Historical records changed. Discard drafts and reopen.");
    const view=historicalView(savedSnapshot,fresh,month,historical);
    for(const cell of historical){
      if(cell.kind==="asset"&&view.categoryOverrides.has(cell.classKey!))throw new Error("This month has a category total. Edit that total instead of adding overlapping accounts.");
      if(cell.kind==="liability"&&cell.subjectKey!=="liability:captured-total"&&view.totalDebt)throw new Error("This month has a total loan balance. Edit that total instead.");
      const prev=now.get(cell.subjectKey);
      if(prev?.value===cell.value)continue;
      await repos.monthlyObservations.create({month,subjectKey:cell.subjectKey,name:cell.name,kind:cell.kind,classKey:cell.classKey,value:cell.value,supersedesId:prev?.id});count++;
    }
   }
   if(Object.keys(balanceDraft).length||Object.keys(flowDraft).length)count+=await saveMonthlyBook(date,month===date.slice(0,7)?data.balances:[],balanceDraft,data.flows,flowDraft,month);
  }
  const persistedObservations=await db.monthlyObservations.toArray();
  const persistedFlows=await db.cashFlowRecords.toArray();
  const persistedMarks=latestValuations(await db.valuations.toArray(),date);
  const persistedLoans=new Map((await db.liabilities.toArray()).filter(r=>!r.deletedAt).map(r=>[r.id,r]));
  for(const e of edits){
   const expected=parseSheetAmount(e.raw);
   let actual:Paise|null|undefined;
   if(e.key.startsWith("flow:"))actual=monthFlows(persistedFlows,e.month)[e.key.slice(5) as MonthlyKind]?.value;
   else if(e.month===date.slice(0,7)){
    actual=e.key.startsWith("asset:")?persistedMarks.get(e.key.slice(6))?.value:persistedLoans.get(e.key.slice(10))?.outstanding;
   }else actual=latestObservations(persistedObservations,e.month).get(e.key)?.value;
   if(actual!==expected)throw new Error("Could not verify "+e.month+" · "+(columns.get(e.key)?.name??e.key.replace("flow:",""))+". No changes committed. Your edits are retained.");
  }
  return {count,data:await readMonthlyBook()};
 });
}
export function canEditFlow(data:MonthlyData,month:string,key:string){const kind=key.slice(5) as MonthlyKind;return flowKinds.includes(kind)&&monthFlows(data.flows,month)[kind].editable;}
