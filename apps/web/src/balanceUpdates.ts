import { createRepos, recordState, type WealthDb } from "@wealth/data";
import { isInvestmentDate, parseRupeesString, type Asset, type Liability, type Valuation, type Paise } from "@wealth/domain";
import { latestValuations } from "@wealth/engine";
import { assertWealthRange, wealthTables } from "./wealth";

export type BalanceRow =
  | {key:string;kind:"asset";record:Asset;mark:Valuation|null;blocked:string|null;canSplit:boolean}
  | {key:string;kind:"liability";record:Liability;blocked:string|null;canSplit:false};
export type BalanceChange={row:BalanceRow;value:Paise;confirmUnchanged?:boolean};
export type SplitPart={name:string;value:Paise};

function localDate(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");}
export function balanceValue(row:BalanceRow):Paise|null{return row.kind==="asset"?row.mark?.value??null:row.record.outstanding;}
export function balanceDate(row:BalanceRow){return row.kind==="asset"?row.mark?.asOf??null:row.record.asOf;}
export function canConfirmBalance(row:BalanceRow,date:string){const observed=balanceDate(row);return !row.blocked&&balanceValue(row)!==null&&observed!==null&&observed<date;}
function validateDate(date:string){if(!isInvestmentDate(date)||date!==localDate())throw new Error("The date changed. Reopen balance updates before saving.");}
function validateValue(value:Paise){if(!Number.isSafeInteger(value)||value<0)throw new Error("Enter a valid non-negative amount.");}
const tables=(db:WealthDb)=>[db.assets,db.assetClasses,db.valuations,db.liabilities,db.portfolioLinks,db.ownerships,db.transactions];

async function inspect(db:WealthDb,date:string):Promise<BalanceRow[]> {
  const [assets,classes,marks,debts,links,owners,transactions]=await Promise.all([
    db.assets.toArray(),db.assetClasses.toArray(),db.valuations.toArray(),db.liabilities.toArray(),db.portfolioLinks.toArray(),db.ownerships.toArray(),db.transactions.toArray(),
  ]);
  const latest=latestValuations(marks,date);
  const classesByKey=new Map(classes.map(c=>[c.key,c]));
  function eligible(key:string){
    const visited=new Set<string>();
    while(key){
      const c=classesByKey.get(key);
      if(!c||c.deletedAt||!c.countsTowardsNetWorth||key==="insurance_cover"||visited.has(key))return false;
      visited.add(key);key=c.parentKey??"";
    }
    return true;
  }
  const linked=new Set(links.filter(l=>!l.deletedAt).map(l=>l.assetId));
  const future=new Set(marks.filter(v=>!v.deletedAt&&v.asOf>date).map(v=>v.assetId));
  const owned=new Set(owners.filter(o=>o.subjectType==="asset").map(o=>o.subjectId));
  const transacted=new Set(transactions.map(t=>t.assetId));
  const everLinked=new Set(links.map(l=>l.assetId));
  const rows:BalanceRow[]=[];
  for(const a of assets.filter(a=>!a.deletedAt)){
    const raw=latest.get(a.id);
    const mark=raw&&(!a.acquisitionDate||raw.asOf>=a.acquisitionDate)?raw:null;
    const blocked=linked.has(a.id)?"Linked to investment ledger — update its price there.":!eligible(a.classKey)?"Class is excluded or unavailable.":future.has(a.id)||a.acquisitionDate&&a.acquisitionDate>date?"Review future-dated records first.":null;
    const canSplit=!blocked&&a.tags.includes("quick-setup")&&!a.acquisitionCost&&!a.acquisitionDate&&!a.taxClass&&!owned.has(a.id)&&!transacted.has(a.id)&&!everLinked.has(a.id)&&!!mark&&mark.value>0;
    rows.push({key:"asset:"+a.id,kind:"asset",record:a,mark,blocked,canSplit});
  }
  for(const d of debts.filter(d=>!d.deletedAt))rows.push({key:"liability:"+d.id,kind:"liability",record:d,blocked:d.asOf>date?"Review future-dated loan first.":null,canSplit:false});
  return rows.sort((a,b)=>a.kind===b.kind?a.record.name.localeCompare(b.record.name)||a.key.localeCompare(b.key):a.kind==="asset"?-1:1);
}
export function readBalanceRows(db:WealthDb,date:string){return db.transaction("r",tables(db),()=>inspect(db,date));}

/** Blank is unchanged; zero is explicit. No per-keystroke writes. */
export function prepareBalanceChanges(rows:BalanceRow[],draft:Record<string,string>,confirmed:readonly string[]=[],date=localDate()):BalanceChange[]{
  const selected=new Set(confirmed);
  if(selected.size!==confirmed.length||confirmed.some(key=>!rows.some(row=>row.key===key)))throw new Error("Invalid balance confirmation.");
  const changes:BalanceChange[]=[];
  for(const row of rows){
    const raw=draft[row.key]?.trim();
    if(!raw&&!selected.has(row.key))continue;
    if(row.blocked)throw new Error(row.record.name+": "+row.blocked);
    const value=raw?parseRupeesString(raw):balanceValue(row);
    if(value===null||value<0)throw new Error("Check amount for "+row.record.name+".");
    if(value!==balanceValue(row))changes.push({row,value});
    else if(selected.has(row.key)){if(!canConfirmBalance(row,date))throw new Error("Balance is not eligible for a dated confirmation.");changes.push({row,value,confirmUnchanged:true});}
  }
  return changes;
}
function sameBaseline(a:BalanceRow,b:BalanceRow){
  // Entire persisted records and selected mark: catches restored/replaced data as well as versions.
  return a.kind===b.kind&&recordState(a.record)===recordState(b.record)
    &&(a.kind!=="asset"||b.kind==="asset"&&recordState(a.mark)===recordState(b.mark));
}
function checked(current:Map<string,BalanceRow>,row:BalanceRow){
  const actual=current.get(row.key);
  if(!actual||actual.blocked||!sameBaseline(actual,row))throw new Error("A balance changed since review. Reopen the editor; nothing was saved.");
  return actual;
}
async function appendMark(db:WealthDb,assetId:string,value:Paise,date:string,source:string,kind:Valuation["kind"]="manual"){
  const repos=createRepos(db);
  const saved=await repos.valuations.create({assetId,value,asOf:date,source,kind});
  const latest=latestValuations(await db.valuations.where("assetId").equals(assetId).toArray(),date).get(assetId);
  if(latest?.id!==saved.id)throw new Error("A newer valuation exists. Reopen the editor.");
}

/** One transaction, all-or-nothing. Never edit previous asset marks or create ledger events. */
export async function applyBalanceChanges(db:WealthDb,date:string,changes:BalanceChange[]){
  validateDate(date);
  if(!changes.length)return 0;
  if(new Set(changes.map(c=>c.row.key)).size!==changes.length)throw new Error("Duplicate balance update.");
  return db.transaction("rw",[...new Set([...tables(db),...wealthTables(db)])],async()=>{
    const current=new Map((await inspect(db,date)).map(row=>[row.key,row]));
    for(const c of changes){validateValue(c.value);checked(current,c.row);}
    const repos=createRepos(db);
    let count=0;
    for(const c of changes){
      if(balanceValue(c.row)===c.value&&!c.confirmUnchanged)continue;
      if(c.confirmUnchanged&&(!canConfirmBalance(c.row,date)||balanceValue(c.row)!==c.value))throw new Error("Invalid unchanged balance confirmation.");
      const source=c.confirmUnchanged?"monthly review confirmation":"quick balance update";
      if(c.row.kind==="asset")await appendMark(db,c.row.record.id,c.value,date,source,c.confirmUnchanged?c.row.mark?.kind??"manual":"manual");
      else await repos.liabilities.update(c.row.record.id,{outstanding:c.value,asOf:date,source},c.row.record);
      count++;
    }
    await assertWealthRange(db,date);
    return count;
  });
}

export function prepareSplit(parts:{name:string;amount:string}[],total:Paise):SplitPart[]{
  if(parts.length<2||parts.length>20)throw new Error("Enter 2–20 detailed balances.");
  const result=parts.map(p=>{
    const name=p.name.trim(),value=parseRupeesString(p.amount);
    if(!name||value===null||value<=0)throw new Error("Each part needs a name and positive amount.");
    return {name,value};
  });
  if(new Set(result.map(p=>p.name.toLowerCase())).size!==result.length)throw new Error("Use distinct names.");
  if(result.reduce((s,p)=>s+BigInt(p.value),0n)!==BigInt(total))throw new Error("Parts must add up to the current recorded balance exactly.");
  return result;
}

/** Same-class manual refinement: retain original id and earlier marks as first part.
 * No ownership, transactions, ledger link or acquisition metadata may be silently reallocated.
 */
export async function refineStartingBalance(db:WealthDb,date:string,row:BalanceRow,parts:SplitPart[]){
  validateDate(date);
  if(row.kind!=="asset"||!row.canSplit||!row.mark)throw new Error("This starting balance cannot be split here.");
  return db.transaction("rw",[...new Set([...tables(db),...wealthTables(db)])],async()=>{
    const current=new Map((await inspect(db,date)).map(r=>[r.key,r]));
    const actual=checked(current,row);
    if(actual.kind!=="asset"||!actual.canSplit||!actual.mark)throw new Error("This balance is no longer eligible to split.");
    if(parts.length<2||parts.length>20||parts.some(p=>!p.name.trim()||p.value<=0)||new Set(parts.map(p=>p.name.trim().toLowerCase())).size!==parts.length)throw new Error("Enter distinct positive detailed balances.");
    for(const p of parts)validateValue(p.value);
    if(parts.reduce((s,p)=>s+BigInt(p.value),0n)!==BigInt(actual.mark.value))throw new Error("Parts must equal the existing total.");
    const names=new Set([...current.values()].filter(r=>r.key!==actual.key&&r.kind==="asset"&&r.record.classKey===actual.record.classKey).map(r=>r.record.name.trim().toLowerCase()));
    if(parts.some(p=>names.has(p.name.trim().toLowerCase())))throw new Error("A named balance already exists in this class. Review possible overlap first.");
    const a=actual.record, first=parts[0]!;
    const repos=createRepos(db);
    const note="Split from starting balance '"+a.name+"' on "+date+". Earlier observations on this original record refer to the aggregate, not the first detailed balance.";
    await repos.assets.update(a.id,{name:first.name.trim(),tags:a.tags.filter(t=>t!=="quick-setup").concat("refined-starting-balance"),notes:[a.notes,note].filter(Boolean).join("\n")},a.version);
    await appendMark(db,a.id,first.value,date,"starting balance refinement","estimated");
    for(const part of parts.slice(1)){
      const created=await repos.assets.create({name:part.name.trim(),classKey:a.classKey,currency:"INR",liquidity:a.liquidity,tags:["refined-starting-balance"],notes:"Split from starting balance '"+a.name+"' on "+date+". No acquisition history inferred."});
      await appendMark(db,created.id,part.value,date,"starting balance refinement","estimated");
    }
    await assertWealthRange(db,date);
  });
}
