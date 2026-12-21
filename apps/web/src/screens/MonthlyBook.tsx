import { useState,useRef,useEffect,useCallback,type MutableRefObject } from "react";
import { Alert,Button,Checkbox,Group,Modal,Paper,SegmentedControl,Select,SimpleGrid,Stack,Text,TextInput,Title } from "@mantine/core";
import { useLiveQuery } from "dexie-react-hooks";
import { Money } from "@wealth/ui";
import { paise,type Paise,type SnapshotScope } from "@wealth/domain";
import { balanceValue,balanceDate,canConfirmBalance,prepareBalanceChanges } from "../balanceUpdates";
import { captureScope,captureSnapshot,today } from "../wealth";
import { flowKinds,flowLabels,liveBook,monthlyHistory,monthFlows,prepareExpenseBreakdown,prepareMonthlyFlows,readMonthlyBook,saveMonthlyBook,type MonthlyData,type MonthlyKind,type ExpensePart } from "../monthlyBook";
import { historicalColumns,historicalView,validPastMonth,parseSheetAmount,saveSheet,canEditFlow,type CellEdit } from "../sheetModel";
import { SheetTrends } from "../components/SheetTrends";
import { copyMonthCells } from "../sheetCopy";
import { workspacePreference } from "../playground";
import { loadSheetPreferences,persistSheetPreferences,defaultSheetPreferences,type SheetDetail,type SheetOrientation } from "../sheetPreferences";
import { emptyDraftState,stageDraftOperation,undoDraftOperation } from "../sheetDrafts";
import { comparableChange } from "../integrityReview";
import { Registry } from "./Registry";
import { SheetGrid,type GridCell,type GridRow,type SheetGridHandle } from "../components/SheetGrid";

const value=(n:Paise|null|undefined)=>n==null?<Text size="xs" c="dimmed">—</Text>:<Money value={n}/>;
const cellId=(month:string,key:string)=>month+"|"+key;
const sum=(values:number[])=>paise(Number(values.reduce((a,b)=>a+BigInt(b),0n)));
function priorMonth(month:string){const d=new Date(month+"-01T00:00:00Z");d.setUTCMonth(d.getUTCMonth()-1);return d.toISOString().slice(0,7);}
export function MonthlyBook({initialReview=false,confirmLeave,onRecords,onFlows,onSave}:{initialReview?:boolean;confirmLeave:MutableRefObject<(() => boolean)|null>;onRecords:()=>void;onFlows:(month:string)=>void;onSave?:(edits:readonly CellEdit[])=>void}){
 const [generation,setGeneration]=useState(0);
 const [committed,setCommitted]=useState<MonthlyData|null>(null);
 const live=useLiveQuery(async()=>({generation,data:await readMonthlyBook()}),[generation]);
 const [activeCell,setActiveCell]=useState(false);
 const [formDirty,setFormDirty]=useState(false),[formBusy,setFormBusy]=useState(false);
 const grid=useRef<SheetGridHandle>(null);
 const sheetHost=useRef<HTMLDivElement>(null);
 const sessionDate=useRef(today());
 const [baseline,setBaseline]=useState<MonthlyData|null>(null);
 const [draftState,setDraftState]=useState(emptyDraftState);
 const drafts=draftState.edits,canUndo=draftState.previous!==null;
 const [profile,setProfile]=useState("all");
 const [prefs,setPrefs]=useState(()=>loadSheetPreferences(workspacePreference("wealthos.monthlySheet.v1")));
 const [profileColumns,setProfileColumns]=useState<string[]|null>(null);
 const {detail,orientation,showExtra}=prefs;
 const columns=profile==="all"?prefs.columns[detail]:profileColumns;
 const setDetail=(v:SheetDetail)=>{setPrefs(p=>({...p,detail:v}));setProfileColumns(null);};
 const setOrientation=(v:SheetOrientation)=>setPrefs(p=>({...p,orientation:v}));
 const setColumns=(v:string[]|null)=>{if(profile==="all")setPrefs(p=>({...p,columns:{...p.columns,[detail]:v}}));else setProfileColumns(v);};
 const setShowExtra=(v:boolean)=>setPrefs(p=>({...p,showExtra:v}));
 useEffect(()=>{persistSheetPreferences(workspacePreference("wealthos.monthlySheet.v1"),prefs);},[prefs]);
 const [copyOpen,setCopyOpen]=useState(false),[copyFrom,setCopyFrom]=useState<string|null>(null),[copyTo,setCopyTo]=useState<string|null>(null),[copyOverwrite,setCopyOverwrite]=useState(false);
 const [excludedCopyKeys,setExcludedCopyKeys]=useState<string[]>([]);
 const [entryMonth,setEntryMonth]=useState(""),[addedMonths,setAddedMonths]=useState<string[]>([]);
 const [customize,setCustomize]=useState(false),[editing,setEditing]=useState<{month:string;date:string;baseline:MonthlyData}|null>(null),[message,setMessage]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false),[review,setReview]=useState(false);
 const saving=useRef(false);
 const [createKind,setCreateKind]=useState<"choose"|"asset"|"liability"|null>(null);
 const hasUnsaved=!!drafts.length||activeCell||formDirty||createKind==="asset"||createKind==="liability";
 useEffect(()=>{if(!hasUnsaved)return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue="";};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn);},[hasUnsaved]);
 useEffect(()=>{
  confirmLeave.current=()=>!busy&&!formBusy&&(!hasUnsaved||window.confirm("Discard unsaved sheet changes?"));
  return()=>{confirmLeave.current=null;};
 },[confirmLeave,hasUnsaved,busy,formBusy]);
 const openMonthReview=useCallback(async()=>{
  if(saving.current)return;
  saving.current=true;setBusy(true);setError("");
  try{
   const date=today();
   // A committed in-sheet addition can precede the live query notification.
   const reviewBaseline=await readMonthlyBook(date);
   setEditing({month:date.slice(0,7),date,baseline:reviewBaseline});
  }catch(e){setError((e as Error).message);}
  finally{saving.current=false;setBusy(false);}
 },[]);
 useEffect(()=>{if(initialReview)void openMonthReview();},[initialReview,openMonthReview]);
 const data=baseline??(live?.generation===generation?live.data:committed);
 useEffect(()=>{if(!drafts.length&&!activeCell){if(!canUndo)setBaseline(null);if(review)setReview(false);}},[drafts.length,activeCell,review,canUndo]);
 if(!data)return <Text role="status">Opening monthly wealth book…</Text>;
 const currentMonth=today().slice(0,7),selected=profile==="all"?undefined:profile;
 const history=monthlyHistory(data),meta=historicalColumns(data);
 const captures=new Map(history.map(s=>[s.date.slice(0,7),s]));
 const pastViews=new Map<string,ReturnType<typeof historicalView>>();
 const projectedPast=new Map<string,ReturnType<typeof historicalView>>();
 let n:ReturnType<typeof liveBook>;
 try{n=liveBook(data,selected);}catch{return <Alert color="red">Review recorded balances before opening the sheet.</Alert>;}
 const liveScope=captureScope(data.wealth,n);
 const historicalScope=(s:typeof history[number]|undefined):SnapshotScope|undefined=>selected?s?.details?.profiles.find(p=>p.id===selected)?.scope:s?.details?.household;
 const months=[...new Set([currentMonth,...history.map(s=>s.date.slice(0,7)),...data.observations.flatMap(o=>o.month?[o.month]:[]),...addedMonths,...data.flows.filter(r=>!r.deletedAt&&r.mode==="actual"&&r.date<=today()).map(r=>r.date.slice(0,7))])].filter(m=>m<=currentMonth).sort().reverse();
 const editMap=new Map(drafts.map(d=>[cellId(d.month,d.key),d]));
 function draftValue(month:string,key:string,fallback:Paise|null){const d=editMap.get(cellId(month,key));return d?parseSheetAmount(d.raw):fallback;}
 const relevant=new Set<string>();
 for(const a of liveScope.accounts)relevant.add(detail==="accounts"?a.kind+":"+a.id:a.kind==="asset"?"category:"+a.classKey:"liability:captured-total");
 for(const s of history){if(detail==="category"){for(const k of Object.keys(selected?historicalScope(s)?.byClass??{}:s.byClass))relevant.add("category:"+k);}else for(const a of historicalScope(s)?.accounts??[])relevant.add(a.kind+":"+a.id);}
 if(!selected){
 for(const o of data.observations)if(o.month&&!o.deletedAt)relevant.add(detail==="accounts"?o.subjectKey:o.kind==="liability"?"liability:captured-total":"category:"+o.classKey);
 for(const r of data.balances)if(detail==="accounts"&&!r.blocked)relevant.add(r.key);
 }
 const keys=[...relevant].filter(k=>k!=="liability:captured-total"&&(detail==="accounts"?!k.startsWith("category:"):k.startsWith("category:")));
 const available=[...new Set([...keys,...(customize&&detail==="category"&&!selected?[...meta.keys()].filter(k=>k.startsWith("category:")):[])])];
 const shown=columns===null?keys:columns.filter(k=>keys.includes(k)||detail==="category"&&!selected&&k.startsWith("category:")&&meta.has(k));
 const flowKeys=selected?[]:flowKinds.filter(k=>showExtra||k==="income"||k==="expense").map(k=>"flow:"+k);
 const fields=[...shown,"total:assets","liability:captured-total","total:net","total:change",...flowKeys,...(!selected?["total:surplus"]:[])];
 function label(k:string){return k==="total:assets"?"Total assets":k==="liability:captured-total"?"Total loans":k==="total:net"?"Net worth":k==="total:change"?"Change*":k==="total:surplus"?"Recorded surplus":k.startsWith("flow:")?flowLabels[k.slice(5) as MonthlyKind]:meta.get(k)?.name??k.slice(k.indexOf(":")+1);}
 function original(month:string,key:string):Paise|null{
  const s=captures.get(month);
  if(key.startsWith("flow:"))return monthFlows(data!.flows,month)[key.slice(5) as MonthlyKind].value;
  if(month===currentMonth){
   if(key.startsWith("category:"))return liveScope.byClass[key.slice(9)]??null;
   return liveScope.accounts.find(a=>a.kind+":"+a.id===key)?.value??null;
  }
  if(selected){const scope=historicalScope(s);return key.startsWith("category:")?scope?.byClass[key.slice(9)]??null:scope?.accounts.find(a=>a.kind+":"+a.id===key)?.value??null;}
  const h=pastViews.get(month)!;
  return key.startsWith("category:")?h.byClass[key.slice(9)]??null:key==="liability:captured-total"?h.hasDebt?h.totalLiabilities:null:h.cells.get(key)?.value??null;
 }
 function totals(month:string){
  const s=captures.get(month);
  if(month===currentMonth){
   const lines=liveScope.accounts.map(a=>({...a,value:draftValue(month,a.kind+":"+a.id,a.value)!}));
   if(!selected)for(const r of data!.balances){if(!lines.some(a=>a.kind+":"+a.id===r.key)&&editMap.has(cellId(month,r.key))){const c=meta.get(r.key);if(c)lines.push({id:r.record.id,name:r.record.name,kind:r.kind,classKey:c.classKey,value:draftValue(month,r.key,null)!});}}
   const byClass:Record<string,Paise>={};for(const a of lines.filter(a=>a.kind==="asset"))if(a.classKey)byClass[a.classKey]=sum([byClass[a.classKey]??0,a.value]);
   const assets=lines.filter(a=>a.kind==="asset"),loans=lines.filter(a=>a.kind==="liability");
   const a=assets.length?sum(assets.map(x=>x.value)):null,b=loans.length?sum(loans.map(x=>x.value)):null;
   return {assets:a,debt:b,net:a===null&&b===null?null:sum([a??0,-(b??0)]),byClass};
  }
  if(selected){const scope=historicalScope(s);return {assets:scope?.accounts.some(a=>a.kind==="asset")?scope.totalAssets:null,debt:scope?.accounts.some(a=>a.kind==="liability")?scope.totalLiabilities:null,net:scope?.accounts.length?scope.netWorth:null,byClass:scope?.byClass??{}};}
  const h=projectedPast.get(month)!;
  return {assets:h.hasAssets?h.totalAssets:null,debt:h.hasDebt?h.totalLiabilities:null,net:h.hasAssets||h.hasDebt?h.netWorth:null,byClass:h.byClass};
 }
 let matrix:GridRow[]=[];
 try{
 if(!selected)for(const month of months){
  if(month===currentMonth)continue;
  const s=captures.get(month),base=historicalView(s,data.observations,month);
  pastViews.set(month,base);
  const changes=drafts.filter(d=>d.month===month&&!d.key.startsWith("flow:")).flatMap(d=>{
   const column=base.cells.get(d.key)??meta.get(d.key);
   return column?[{...column,value:parseSheetAmount(d.raw)}]:[];
  });
  projectedPast.set(month,changes.length?historicalView(s,data.observations,month,changes):base);
 }
 const summaries=new Map(months.map(m=>[m,totals(m)]));
 // Compare the projected recorded accounts, not a category total or an unedited capture.
 const period=(month:string):{scope:SnapshotScope|undefined;complete:boolean}=>{
  const s=captures.get(month), t=summaries.get(month);
  if(!t||t.net===null)return {scope:undefined,complete:false};
  if(month===currentMonth)return {
   scope:{...liveScope,netWorth:t.net,totalAssets:t.assets??paise(0),totalLiabilities:t.debt??paise(0),byClass:t.byClass,
    accounts:liveScope.accounts.map(a=>({...a,value:draftValue(month,a.kind+":"+a.id,a.value)!}))},
   complete:n.completeness.ratio===1&&!n.completeness.unowned.length&&!n.completeness.stale.length&&!n.completeness.staleLiabilities.length&&!n.portfolioIssues.length
  };
  if(selected)return {scope:undefined,complete:false};
  const h=projectedPast.get(month);
  if(!h||h.categoryOverrides.size||h.totalDebt||s&&s.completeness!==1)return {scope:undefined,complete:false};
  return {scope:{accounts:[...h.cells.values()].flatMap(c=>c.kind==="category"?[]:[{id:c.subjectKey.slice(c.kind.length+1),kind:c.kind,name:c.name,classKey:c.classKey,value:c.value}]),
   totalAssets:h.totalAssets,totalLiabilities:h.totalLiabilities,netWorth:h.netWorth,byClass:h.byClass},complete:true};
 };
 matrix=months.map(month=>{
  const t=summaries.get(month)!,s=captures.get(month),past=month!==currentMonth;
  const h=projectedPast.get(month);
  const corrected=past&&(data!.observations.some(o=>o.month===month)||drafts.some(d=>d.month===month&&!d.key.startsWith("flow:")));
  const current=period(month),previous=period(priorMonth(month));
  const change=comparableChange(current.scope,previous.scope,current.complete,previous.complete);
  const note=(past?!selected&&corrected?"Reported / revised":s?s.date:"Not recorded":"Live · "+today())+(change===null?" · Change unavailable":"");
  return {id:month,label:month,note,cells:fields.map(key=>{
   let v:Paise|null=null,editable=false;
   if(key==="total:assets")v=t.assets;
   else if(key==="liability:captured-total"){v=t.debt;editable=!selected&&past;}
   else if(key==="total:net")v=t.net;
   else if(key==="total:change")v=change;
   else if(key==="total:surplus"){const a=flowKinds.map(k=>draftValue(month,"flow:"+k,original(month,"flow:"+k)));v=a.every(x=>x!==null)?sum([a[0]!,-a[1]!,-a[2]!,-a[3]!]):null;}
   else if(key.startsWith("flow:")){v=draftValue(month,key,original(month,key));editable=!selected&&canEditFlow(data!,month,key);}
   else if(key.startsWith("category:")){v=t.byClass[key.slice(9)]??null;editable=!selected&&past&&meta.has(key);}
   else {v=draftValue(month,key,original(month,key));const c=h?.cells.get(key)??meta.get(key);
    if(past&&h&&((c?.kind==="asset"&&h.categoryOverrides.has(c.classKey!))||(c?.kind==="liability"&&h.totalDebt)))v=null;
    editable=!selected&&(past?!!c&&!(c.kind==="asset"&&h?.categoryOverrides.has(c.classKey!))&&!(c.kind==="liability"&&h?.totalDebt)&&!data!.wealth.portfolio.links.some(l=>!l.deletedAt&&"asset:"+l.assetId===key):data!.balances.some(r=>r.key===key&&!r.blocked));}
   return {month,key,value:v,editable,label:month+" "+label(key)} as GridCell;
  })};
 });
 }catch(e){return <Alert color="red">{(e as Error).message}{canUndo&&<Button variant="subtle" onClick={undo}>Undo last draft change</Button>}<Button variant="subtle" onClick={discard}>Discard draft</Button></Alert>;}
 const originalRows=matrix;
 const currentRow=originalRows.find(r=>r.id===currentMonth),previousRow=originalRows.find(r=>r.id===priorMonth(currentMonth));
 const netNow=currentRow?.cells.find(c=>c.key==="total:net")?.value,netBefore=previousRow?.cells.find(c=>c.key==="total:net")?.value,monthChange=currentRow?.cells.find(c=>c.key==="total:change")?.value;

 const copyPreview=copyFrom&&copyTo&&copyFrom!==copyTo?copyMonthCells(originalRows,copyFrom,copyTo,copyOverwrite).filter(c=>{
  if(editMap.has(cellId(c.month,c.key)))return false;
  // Account view copies individual loans. The displayed loan subtotal can overlap those accounts.
  if(detail==="accounts"&&c.key==="liability:captured-total")return false;
  return !drafts.some(d=>{
   if(d.month!==c.month)return false;
   const column=pastViews.get(d.month)?.cells.get(d.key)??meta.get(d.key);
   return c.key==="liability:captured-total"?column?.kind==="liability":column?.kind==="asset"&&c.key==="category:"+column.classKey;
  });
 }):[];
 const selectedCopy=copyPreview.filter(c=>!excludedCopyKeys.includes(c.key));
 function jumpMonth(month:string){if(grid.current?.flush()===false)return;requestAnimationFrame(()=>{const target=sheetHost.current?.querySelector<HTMLElement>('[data-sheet-month="'+month+'"]');target?.scrollIntoView({block:"nearest",inline:"center"});target?.focus({preventScroll:true});});}
 const headers=orientation==="months"?fields.map(label):months;
 if(orientation==="assets")matrix=fields.map((key,i)=>({id:key,label:label(key),cells:originalRows.map(r=>r.cells[i]!)}));
 function beginEdit(){
  if(!baseline){setBaseline(data!);sessionDate.current=today();}
  setActiveCell(true);
 }
 function queue(changes:CellEdit[]){
  if(!baseline){setBaseline(data!);sessionDate.current=today();}
  setDraftState(old=>stageDraftOperation(old,changes,original));setError("");setMessage("");
 }
 function undo(){grid.current?.cancel();setActiveCell(false);setDraftState(undoDraftOperation);setReview(false);setError("");setMessage("Last draft change undone. Nothing was saved.");}
 function discard(){grid.current?.cancel();setActiveCell(false);setDraftState(emptyDraftState());setBaseline(null);setReview(false);setError("");}
 function leave(action:()=>void){if((!drafts.length&&!activeCell)||window.confirm("Discard unsaved sheet changes?")){discard();action();}}
 async function save(){if(saving.current)return;saving.current=true;setBusy(true);setError("");try{const result=await saveSheet(data!,sessionDate.current,drafts);setCommitted(result.data);setGeneration(g=>g+1);discard();setMessage(result.count+" changes saved.");onSave?.(drafts);}catch(e){setError((e as Error).message);setReview(false);}finally{saving.current=false;setBusy(false);}}
 async function capture(){if(saving.current)return;saving.current=true;setBusy(true);try{await captureSnapshot();setMessage("Today's recorded balances captured.");}catch(e){setError((e as Error).message);}finally{saving.current=false;setBusy(false);}}
 const dirty=new Set(drafts.map(d=>cellId(d.month,d.key)));
 return <Stack gap="md">
 <div><Title order={2}>Monthly Wealth Book</Title><Text size="sm" c="dimmed">Maintain your money in one sheet. Double-click a cell or use its pencil; tap on mobile. Enter applies a draft, Tab moves to the next editable cell.</Text></div>
 {!selected&&<Paper withBorder p="md" radius="lg" component="section" aria-label="Monthly review summary"><Stack gap="sm">
 <Group justify="space-between" align="start"><div><Title order={3} size="h4">This month at a glance</Title><Text size="sm" c="dimmed">{currentMonth} · {drafts.length?"Unsaved sheet preview":"Household recorded balances"} as of {today()}</Text></div><Button disabled={hasUnsaved||busy||formBusy} onClick={()=>void openMonthReview()}>Update this month</Button></Group>
 <SimpleGrid cols={{base:1,sm:3}} spacing="sm">
 <div><Text size="sm" c="dimmed">Previous month ({priorMonth(currentMonth)})</Text><Title order={4} data-testid="review-prior">{netBefore==null?"Not recorded":<Money value={netBefore}/>}</Title></div>
 <div><Text size="sm" c="dimmed">{drafts.length?"Projected net worth (draft)":"Current recorded net worth"}</Text><Title order={4} data-testid="review-current">{netNow==null?"Not recorded":<Money value={netNow}/>}</Title></div>
 <div><Text size="sm" c="dimmed">Comparable change</Text><Title order={4} data-testid="review-change">{monthChange==null?"Unavailable":<Money value={monthChange}/>}</Title></div>
 </SimpleGrid>
 <Text size="sm" c="dimmed">{monthChange==null?"A change needs matching recorded accounts in consecutive months, without missing, stale or incompatible balances. ":"Change in recorded wealth is not investment return. "}Update only amounts you know. Blank leaves them unchanged.</Text>
 <Group gap="xs"><Button variant="light" size="sm" loading={busy} disabled={hasUnsaved||formBusy||!liveScope.accounts.length||history.some(s=>s.date===today())} onClick={()=>void capture()}>{history.some(s=>s.date===today())?"Today's snapshot saved":"Capture today's balances"}</Button><Text size="xs" c="dimmed">Optional: keep a dated record for future comparisons.</Text></Group>
 </Stack></Paper>}
 <Group align="end" justify="space-between"><Group align="end"><Select label="Whose wealth?" value={profile} allowDeselect={false} onChange={v=>leave(()=>{setProfile(v??"all");setProfileColumns(null);})} data={[{value:"all",label:"Family / household"},...data.wealth.profiles.map(p=>({value:p.id,label:p.name}))]}/><SegmentedControl aria-label="Sheet detail" value={detail} onChange={v=>{if(grid.current?.flush()!==false&&(v==="category"||v==="accounts"))setDetail(v);}} data={[{label:"Categories",value:"category"},{label:"Accounts",value:"accounts"}]}/></Group><Group gap="xs">{!selected&&<Button variant="light" disabled={busy||review||months.length<2} onClick={()=>{if(grid.current?.flush()===false)return;setCopyFrom(months[1]??null);setCopyTo(months[0]??null);setCopyOverwrite(false);setExcludedCopyKeys([]);setCopyOpen(true);}}>Copy month</Button>}<Button variant="default" disabled={hasUnsaved||busy||!!selected} onClick={()=>setCreateKind("choose")}>Add asset or loan</Button></Group></Group>
 {selected&&<Text size="sm" c="dimmed">Individual views are read-only. Historical profiles retain original captured shares; household corrections are not assigned to individuals.</Text>}
 {!selected&&<Text size="xs" c="dimmed">Use Accounts to edit today's individual balances. Past category totals override account sums for that category, never add to them. Blank is unknown or unchanged; zero is explicit.</Text>}
 {message&&<Alert color="teal" role="status" withCloseButton onClose={()=>setMessage("")}>{message}</Alert>}
 <Paper withBorder p="md" radius="lg"><Stack gap="sm"><Group justify="space-between"><SegmentedControl size="xs" aria-label="Sheet orientation" value={orientation} onChange={v=>{if(grid.current?.flush()!==false&&(v==="months"||v==="assets"))setOrientation(v);}} data={[{label:"Months as rows",value:"months"},{label:"Assets as rows",value:"assets"}]}/><Group gap="xs">{!selected&&<Button variant="subtle" size="compact-sm" onClick={()=>{if(grid.current?.flush()!==false)setShowExtra(!showExtra);}}>{showExtra?"Fewer columns":"More cash-flow columns"}</Button>}<Button variant="subtle" size="compact-sm" onClick={()=>{if(grid.current?.flush()!==false)setCustomize(v=>!v);}}>Columns</Button></Group></Group>
 {customize&&<Group>{available.map(k=><Checkbox key={k} label={label(k)} checked={shown.includes(k)} onChange={e=>{if(grid.current?.flush()!==false)setColumns(e.currentTarget.checked?[...shown,k]:shown.filter(x=>x!==k));}}/>)}<Button variant="subtle" onClick={()=>{if(grid.current?.flush()!==false)setColumns(null);}}>Default columns</Button><Button variant="subtle" onClick={()=>{if(grid.current?.flush()!==false){setPrefs(defaultSheetPreferences());setProfileColumns(null);}}}>Reset sheet layout</Button></Group>}
 {error&&<Alert color="red" role="alert" title="Changes not saved" withCloseButton onClose={()=>setError("")}>{error}</Alert>}
 <div ref={sheetHost}><SheetGrid ref={grid} onBeginEdit={beginEdit} onActiveChange={setActiveCell} headers={headers} rows={matrix} onEdit={queue} dirty={dirty} onError={setError} disabled={busy||review}/></div>
 <Text size="xs" c="dimmed">* Change compares matching recorded account identities in consecutive months, including account-level corrections and drafts. Category overrides, profile history and missing or stale live balances cannot establish comparable coverage. Matching records do not prove all household money is recorded. Recorded balance change is not investment return. Past edits do not alter original captures. Paste an Excel range starting at an editable cell; blanks leave values unchanged.</Text>
 {!selected&&<><Text size="xs" c="dimmed">Surplus needs income, living expenses, additional tax and loan payments (record 0 only when known).</Text>{originalRows.filter(r=>r.id===currentMonth).map(r=>{
  const missing=flowKinds.filter(k=>draftValue(r.id,"flow:"+k,original(r.id,"flow:"+k))===null);
  return missing.length?<Text key={r.id} size="xs" c="dimmed">{r.id} · Surplus needs {missing.map(k=>flowLabels[k]).join(", ")}</Text>:null;
 })}<details><summary>Reporting coverage by month</summary>{originalRows.map(r=>{
  const missing=flowKinds.filter(k=>draftValue(r.id,"flow:"+k,original(r.id,"flow:"+k))===null);
  return <Text key={r.id} size="xs">{r.id} · {r.note}{missing.length?" · Surplus needs "+missing.map(k=>flowLabels[k]).join(", "):" · Surplus inputs recorded"}</Text>;
 })}</details></>}
 {(drafts.length>0||activeCell||canUndo)&&<Group justify="space-between" className="sheet-save"><Text size="sm" fw={600}>{drafts.length} unsaved cells{activeCell?" · editing":""}</Text><Group gap="xs"><Button variant="subtle" onClick={undo} disabled={!canUndo||busy||review||activeCell}>Undo last draft change</Button><Button variant="subtle" onClick={discard} disabled={busy}>Discard</Button><Button data-sheet-flush onClick={()=>{if(grid.current?.flush()!==false)setReview(true);}} disabled={busy||(!drafts.length&&!activeCell)}>Review & save</Button></Group></Group>}
 </Stack></Paper>
 <SheetTrends rows={originalRows} fields={fields.map(key=>({key,label:label(key)}))} onMonth={jumpMonth}/>
 {!selected&&<Group align="end"><TextInput type="month" label="Add a past month" max={priorMonth(currentMonth)} value={entryMonth} onChange={e=>setEntryMonth(e.currentTarget.value)}/><Button variant="default" disabled={!validPastMonth(entryMonth)} onClick={()=>{setAddedMonths(x=>[...new Set([...x,entryMonth])]);setCopyFrom(months.find(m=>m<entryMonth)??null);setCopyTo(entryMonth);setCopyOverwrite(false);setExcludedCopyKeys([]);setCopyOpen(months.some(m=>m<entryMonth));setEntryMonth("");}}>Add month</Button><Button variant="subtle" onClick={()=>onFlows(currentMonth)}>Detailed income & expenses</Button></Group>}
 {copyOpen&&<Modal opened onClose={()=>setCopyOpen(false)} title="Reuse monthly balances"><Stack>
 <Text size="sm" c="dimmed">Copy known balances from any visible month. Only editable asset and loan cells in this view are eligible. Existing drafts are protected; income, expenses and calculated totals are excluded. Copying creates drafts, not transactions.</Text>
 <Select label="Copy from" data={months.map(m=>({value:m,label:m}))} value={copyFrom} onChange={v=>{setCopyFrom(v);if(v===copyTo)setCopyTo(null);setExcludedCopyKeys([]);}}/>
 <Select label="Copy to" data={months.filter(m=>m!==copyFrom).map(m=>({value:m,label:m}))} value={copyTo} onChange={v=>{setCopyTo(v);setExcludedCopyKeys([]);}}/>
 <Checkbox label="Replace saved balances too (keeps unsaved edits)" checked={copyOverwrite} onChange={e=>{setCopyOverwrite(e.currentTarget.checked);setExcludedCopyKeys([]);}}/>
 <Text size="sm">{copyPreview.length} balances to copy. {selectedCopy.length} selected. Review the values and update anything that changed before saving.</Text>
 <Group gap="xs"><Button variant="subtle" size="compact-sm" disabled={!copyPreview.length||selectedCopy.length===copyPreview.length} onClick={()=>setExcludedCopyKeys([])}>Select all</Button><Button variant="subtle" size="compact-sm" disabled={!selectedCopy.length} onClick={()=>setExcludedCopyKeys(copyPreview.map(c=>c.key))}>Deselect all</Button></Group>
 <Text size="xs" c="dimmed">The source uses displayed values, including unsaved edits. Equal values, protected drafts, read-only cells and hidden columns are not copied.</Text>
 <Stack gap="xs" style={{maxHeight:"min(42vh,360px)",overflowY:"auto"}}>
 {copyPreview.map(c=><Group key={c.key} justify="space-between" align="start"><Checkbox label={label(c.key)} checked={!excludedCopyKeys.includes(c.key)} onChange={e=>{const checked=e.currentTarget.checked;setExcludedCopyKeys(old=>checked?old.filter(k=>k!==c.key):[...new Set([...old,c.key])]);}}/><Group gap={6} wrap="nowrap">{value(originalRows.find(r=>r.id===c.month)?.cells.find(cell=>cell.key===c.key)?.value)}<Text component="span" size="xs">→</Text><Money value={parseSheetAmount(c.raw)}/></Group></Group>)}
 {!copyPreview.length&&<Text size="sm" c="dimmed">No eligible changed balances in this view. Check the selected months or use Accounts for current individual balances.</Text>}
 </Stack>
 <Button disabled={!selectedCopy.length} onClick={()=>{queue(selectedCopy);setCopyOpen(false);}}>Copy to sheet</Button><Button variant="subtle" onClick={()=>setCopyOpen(false)}>Cancel copy</Button>
 </Stack></Modal>}
 {review&&drafts.length>0&&<Modal opened onClose={()=>{if(!busy)setReview(false);}} title="Review sheet changes" size="lg" closeOnClickOutside={false}><Stack><Text size="sm" c="dimmed">Past months are separate historical observations. Current account updates append valuations or update loan balances. All changes save together.</Text>{drafts.map(d=><Group key={cellId(d.month,d.key)} justify="space-between"><Text size="sm">{d.month} · {label(d.key)}</Text><Group gap={6} wrap="nowrap">{value(original(d.month,d.key))}<Text component="span" size="sm">→</Text>{value(parseSheetAmount(d.raw))}</Group></Group>)}<Button loading={busy} onClick={()=>void save()}>Confirm and save</Button><Button variant="subtle" disabled={busy} onClick={()=>setReview(false)}>Continue editing</Button></Stack></Modal>}
 {createKind==="choose"&&<Modal opened title="Add to your wealth book" onClose={()=>setCreateKind(null)}><Stack><Text size="sm">Add a current record without leaving your sheet. Save or discard any sheet drafts first.</Text><Button onClick={()=>setCreateKind("asset")}>Add asset</Button><Button variant="default" onClick={()=>setCreateKind("liability")}>Add loan</Button><Button variant="subtle" onClick={()=>{setCreateKind(null);onRecords();}}>Open full registry</Button></Stack></Modal>}
 {(createKind==="asset"||createKind==="liability")&&<Registry key={createKind} createOnly={createKind} onCreateBusy={setFormBusy} onCreateDone={saved=>{setCreateKind(null);if(saved){setMessage("Record added. Check Accounts or Columns if it is hidden by your layout.");}}}/>}
 {editing&&<MonthEditor {...editing} onClose={()=>setEditing(null)} onSaved={count=>{setEditing(null);setMessage(count+" records updated.");}} onFlows={onFlows} onDirtyChange={setFormDirty} onBusyChange={setFormBusy}/>}
 </Stack>;
}
function MonthEditor({baseline,month,date,onClose,onSaved,onFlows,onDirtyChange,onBusyChange}:{baseline:MonthlyData;month:string;date:string;onClose:()=>void;onSaved:(n:number)=>void;onFlows:(month:string)=>void;onDirtyChange:(dirty:boolean)=>void;onBusyChange:(busy:boolean)=>void}){
 const [draft,setDraft]=useState<Record<string,string>>({}),[flow,setFlow]=useState<Partial<Record<MonthlyKind,string>>>({}),[review,setReview]=useState<{balances:ReturnType<typeof prepareBalanceChanges>;flows:ReturnType<typeof prepareMonthlyFlows>;parts:ReturnType<typeof prepareExpenseBreakdown>}|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const saving=useRef(false);
 const current=month===date.slice(0,7),rows=current?baseline.balances:[],flows=monthFlows(baseline.flows,month,date);
 const [extra,setExtra]=useState(false),[showFlows,setShowFlows]=useState(false);
 const [search,setSearch]=useState("");
 const [confirmed,setConfirmed]=useState<string[]>([]),[expenseParts,setExpenseParts]=useState<ExpensePart[]>([]);
 const eligible=rows.filter(r=>canConfirmBalance(r,date)&&!draft[r.key]?.trim());
 const visibleRows=rows.filter(r=>r.record.name.toLowerCase().includes(search.trim().toLowerCase()));
 const dirty=Object.values(draft).some(Boolean)||Object.values(flow).some(Boolean)||confirmed.length>0||expenseParts.length>0;
 useEffect(()=>{onDirtyChange(dirty);return()=>onDirtyChange(false);},[dirty,onDirtyChange]);
 useEffect(()=>{onBusyChange(busy);return()=>onBusyChange(false);},[busy,onBusyChange]);
 const close=()=>{if(!busy&&(!dirty||window.confirm("Discard unsaved changes?")))onClose();};
 function preview(){try{const a=prepareBalanceChanges(rows,draft,confirmed,date),parts=prepareExpenseBreakdown(expenseParts,flows.expense,flow.expense),b=prepareMonthlyFlows(baseline.flows,month,parts.length?{...flow,expense:undefined}:flow);if(!a.length&&!b.length&&!parts.length)throw new Error("No changed amounts.");setError("");setReview({balances:a,flows:b,parts});}catch(e){setError((e as Error).message);}}
 async function save(){if(saving.current)return;saving.current=true;setBusy(true);try{onSaved(await saveMonthlyBook(date,rows,draft,baseline.flows,flow,month,confirmed,expenseParts));}catch(e){setError((e as Error).message);}finally{saving.current=false;setBusy(false);}}
 return <Modal opened onClose={close} title={"Update "+month} size="xl" closeOnClickOutside={false} closeOnEscape={!busy} withCloseButton={!busy}><Stack gap="md">
  <Text size="sm" c="dimmed">Household amounts in rupees. Blank leaves a record unchanged; enter 0 to record a known zero. Review before saving; asset balances are new dated observations.</Text>
  {error&&<Alert color="red" role="alert">{error}</Alert>}
  {review?<Stack gap="sm">
  <Title order={3} size="h5">Review only your changes</Title>
  <Text size="sm" c="dimmed">All other records stay unchanged. Known zero is saved as zero; confirmed amounts get today's date.</Text>
  {review.balances.map(c=><div className="quick-balance-row" key={c.row.key}><Text fw={600} size="sm">{c.row.record.name}{c.confirmUnchanged?" · Confirmed unchanged":""}</Text><div><Text size="xs" c="dimmed">Before</Text>{value(balanceValue(c.row))}</div><div><Text size="xs" c="dimmed">After</Text>{value(c.value)}</div></div>)}
  {review.flows.map(f=><div className="quick-balance-row" key={f.kind}><Text fw={600} size="sm">{flowLabels[f.kind]} · Actual</Text><div><Text size="xs" c="dimmed">Before</Text>{value(flows[f.kind].value)}</div><div><Text size="xs" c="dimmed">After</Text>{value(f.amount)}</div></div>)}
  {review.parts.length>0&&<><Text fw={600} size="sm">Living expenses breakdown (actual)</Text><Group justify="space-between"><Text size="sm">Previously recorded total</Text>{value(flows.expense.value)}</Group>{review.parts.map(p=><Group key={p.category} justify="space-between"><Text>{p.category}</Text>{value(p.amount)}</Group>)}<Group justify="space-between"><Text fw={600}>New total</Text>{value(sum(review.parts.map(p=>p.amount)))}</Group></>}
  </Stack>:<>
  {current&&<><Title order={3} size="h5">Assets and loans</Title><Text size="xs" c="dimmed">Missing amounts need entry. Confirm an unchanged older balance only if you reviewed it today; this records a dated observation, not a money movement.</Text><Group><Button variant="light" size="xs" disabled={!eligible.length} onClick={()=>setConfirmed(eligible.map(r=>r.key))}>Confirm all unchanged known balances</Button><Button variant="subtle" size="xs" disabled={!confirmed.length} onClick={()=>setConfirmed([])}>Clear confirmations</Button></Group>{rows.length>5&&<TextInput label="Find a balance" value={search} onChange={e=>setSearch(e.currentTarget.value)}/>}
  {rows.length===0&&<Text size="sm">No recorded balances yet. You can still record actual income or expenses below.</Text>}{rows.length>0&&!visibleRows.length&&<Text size="sm" c="dimmed">No matching balance.</Text>}{visibleRows.map(r=><div className="quick-balance-row" key={r.key}><div><Text fw={550} size="sm">{r.record.name}</Text><Text size="xs" c="dimmed">{r.blocked??(balanceDate(r)?"Recorded "+balanceDate(r):"Not recorded")}</Text></div><div>{r.blocked?"Review separately":value(balanceValue(r))}</div><Stack gap={4}><TextInput aria-label={"New balance for "+r.record.name} placeholder="No change" inputMode="decimal" disabled={!!r.blocked} value={draft[r.key]??""} onChange={e=>{const v=e.currentTarget.value;setDraft(x=>({...x,[r.key]:v}));setConfirmed(old=>old.filter(k=>k!==r.key));}}/>{canConfirmBalance(r,date)&&!draft[r.key]?.trim()&&<Checkbox size="xs" label={"Confirm unchanged "+r.record.name} checked={confirmed.includes(r.key)} onChange={e=>{const checked=e.currentTarget.checked;setConfirmed(old=>checked?[...new Set([...old,r.key])]:old.filter(k=>k!==r.key));}}/>}</Stack></div>)}</>}
  <Button variant="light" aria-expanded={showFlows} onClick={()=>setShowFlows(v=>!v)}>{showFlows?"Hide income & expenses":Object.values(flow).some(Boolean)||expenseParts.length?"Income & expenses (drafted)":"Income & expenses (optional)"}</Button>
  {showFlows&&<><Title order={3} size="h5">Income and expenses</Title><Text size="xs" c="dimmed">Use take-home income or gross income with separately entered tax, never both. Exclude investments and account transfers from living expenses. Detailed entries are read-only here. Enter known zero for tax and loan payments if neither applies, to calculate surplus.</Text>
  <Button variant="subtle" aria-expanded={extra} onClick={()=>setExtra(x=>!x)}>{extra?"Hide tax and loan payments":"Add tax and loan payments (optional)"}</Button>
  {flowKinds.filter(k=>extra||k==="income"||k==="expense"||!!flow[k]).map(k=><div className="quick-balance-row" key={k}><Text fw={550} size="sm">{flowLabels[k]}</Text><div>{value(flows[k].value)}</div><TextInput aria-label={flowLabels[k]+" total (₹)"} inputMode="decimal" placeholder={flows[k].editable?"No change":"Detailed records"} disabled={!flows[k].editable} value={flow[k]??""} onChange={e=>{const v=e.currentTarget.value;setFlow(x=>({...x,[k]:v}));}}/></div>)}
  <details open={expenseParts.length?true:undefined}><summary>Living expense categories (optional)</summary><Stack gap="xs" mt="xs">
  <Text size="xs" c="dimmed">Use categories instead of a single living expenses total, not in addition to it. When a total exists, the breakdown must match it or the new total you explicitly enter.</Text>
  {!flows.expense.editable?<>{flows.expense.rows.filter(r=>r.date<=date).map(r=><Group key={r.id} justify="space-between"><Text size="sm">{r.category}</Text><Money value={r.amount}/></Group>)}<Text size="xs">Edit detailed records in Income & expenses.</Text></>:<>
  {expenseParts.map((part,i)=><Group key={i} align="end" wrap="wrap"><TextInput label={"Expense category "+(i+1)} value={part.category} onChange={e=>{const category=e.currentTarget.value;setExpenseParts(old=>old.map((p,j)=>i===j?{...p,category}:p));}}/><TextInput label={"Category amount "+(i+1)+" (₹)"} inputMode="decimal" value={part.raw} onChange={e=>{const raw=e.currentTarget.value;setExpenseParts(old=>old.map((p,j)=>i===j?{...p,raw}:p));}}/><Button variant="subtle" onClick={()=>setExpenseParts(old=>old.filter((_,j)=>i!==j))}>Remove category {i+1}</Button></Group>)}
  <Button variant="light" disabled={expenseParts.length>=20} onClick={()=>setExpenseParts(old=>[...old,{category:"",raw:""}])}>Add expense category</Button>
  </>}
  </Stack></details>
  <Button variant="subtle" disabled={busy} onClick={()=>onFlows(month)}>Open detailed income & expenses</Button></>}</>}
  {review?<><Button loading={busy} onClick={()=>void save()}>Confirm and save</Button><Button variant="subtle" disabled={busy} onClick={()=>setReview(null)}>Edit amounts</Button></>:<Button disabled={!dirty} onClick={preview}>Review changes</Button>}
  <Button variant="subtle" disabled={busy} onClick={close}>Cancel</Button>
 </Stack></Modal>;
}
