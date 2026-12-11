import { paise, type MonthlyObservation, type Paise, type Snapshot } from "@wealth/domain";

export type HistoricalColumn=Pick<MonthlyObservation,"subjectKey"|"name"|"kind"|"classKey">;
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
/** Validate the same corrected household projection the monthly sheet displays. */
export function validateHistoricalWealth(snapshots: Snapshot[], observations: MonthlyObservation[]) {
  const latest = new Map<string, Snapshot>();
  for (const snapshot of snapshots) {
    if (snapshot.deletedAt) continue;
    const month = snapshot.date.slice(0, 7);
    const previous = latest.get(month);
    if (!previous || previous.date < snapshot.date) latest.set(month, snapshot);
  }
  const grouped = new Map<string, MonthlyObservation[]>();
  for (const row of observations) {
    if (!row.month || row.deletedAt) continue;
    const group = grouped.get(row.month) ?? [];
    group.push(row);
    grouped.set(row.month, group);
  }
  for (const [month, rows] of grouped) {
    try { historicalView(latest.get(month), rows, month); }
    catch (error) { throw new Error("Invalid historical wealth for " + month + ": " + (error as Error).message); }
  }
}
