import { useState,useRef } from "react";
import { Alert,Button,Checkbox,Group,Modal,Paper,SegmentedControl,Select,Stack,Text,TextInput,Title } from "@mantine/core";
import { useLiveQuery } from "dexie-react-hooks";
import { Money } from "@wealth/ui";
import { paise,type Paise,type SnapshotScope } from "@wealth/domain";
import { balanceValue,prepareBalanceChanges } from "../balanceUpdates";
import { captureScope,captureSnapshot,today } from "../wealth";
import { flowKinds,flowLabels,liveBook,monthlyHistory,monthFlows,prepareMonthlyFlows,readMonthlyBook,saveMonthlyBook,type MonthlyData,type MonthlyKind } from "../monthlyBook";

const value=(n:Paise|null|undefined)=>n==null?<Text size="xs" c="dimmed">—</Text>:<Money value={n}/>;
export function MonthlyBook({onRecords,onFlows}:{onRecords:()=>void;onFlows:()=>void}){
 const data=useLiveQuery(readMonthlyBook);
 const [profile,setProfile]=useState("all"),[detail,setDetail]=useState("category"),[columns,setColumns]=useState<string[]|null>(null);
 const [entryMonth,setEntryMonth]=useState(today().slice(0,7));
 const [customize,setCustomize]=useState(false),[showExtra,setShowExtra]=useState(false),[editing,setEditing]=useState<string|null>(null),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 const saving=useRef(false);
 if(!data)return <Text role="status">Opening monthly wealth book…</Text>;
 const currentMonth=today().slice(0,7),selected=profile==="all"?undefined:profile;
 let n:ReturnType<typeof liveBook>;
 try{n=liveBook(data,selected);}catch{return <Alert color="red">Review your recorded balances before opening the sheet.</Alert>;}
 const history=monthlyHistory(data);
 const classes=new Map(data.wealth.classes.map(c=>[c.key,c.name]));
 const liveScope=captureScope(data.wealth,n);
 const historicalScope=(s:typeof history[number]|undefined):SnapshotScope|undefined=>selected?s?.details?.profiles.find(p=>p.id===selected)?.scope:s?.details?.household;
 const scopes=[liveScope,...history.flatMap(s=>{const scope=historicalScope(s);return scope?[scope]:[];})];
 const accountNames=new Map([...scopes].reverse().flatMap(s=>s.accounts.map(a=>[a.kind+":"+a.id,a.name+(a.kind==="liability"?" (loan)":"")] as const)));
 const keys=detail==="accounts"?[...accountNames.keys()]:[...new Set([...n.allocation.map(a=>a.classKey),...history.flatMap(s=>Object.keys(selected?historicalScope(s)?.byClass??{}:s.byClass))])];
 const shown=keys.filter(k=>columns===null||columns.includes(k));
 const columnName=(k:string)=>detail==="accounts"?accountNames.get(k)??k:classes.get(k)??k;
 const accounts=n.contributions.filter(c=>c.status==="included");
 const known=accounts.length>0;
 const incomplete=n.completeness.unvalued.length+n.completeness.unowned.length+n.portfolioIssues.length;
 const months=[...new Set([currentMonth,...history.map(s=>s.date.slice(0,7)),...data.flows.filter(r=>!r.deletedAt&&r.mode==="actual"&&r.date<=today()).map(r=>r.date.slice(0,7))])].sort().reverse();
 async function capture(){
  if(saving.current)return;saving.current=true;setBusy(true);setMessage("");
  try{await captureSnapshot();setMessage("Today's recorded balances captured.");}catch(e){setMessage((e as Error).message);}finally{saving.current=false;setBusy(false);}
 }
 return <Stack gap="md">
  <div><Title order={2}>Monthly Wealth Book</Title><Text c="dimmed" size="sm">One sheet to review your money each month. Update what you know; keep earlier captures intact.</Text></div>
  <Group justify="space-between" align="end"><Group align="end">
   <Select label="Whose wealth?" value={profile} allowDeselect={false} onChange={v=>{setProfile(v??"all");setColumns(null);}} data={[{value:"all",label:"Family / household"},...data.wealth.profiles.map(p=>({value:p.id,label:p.name}))]}/>
   <SegmentedControl aria-label="Sheet detail" value={detail} onChange={v=>{setDetail(v);setColumns(null);}} data={[{label:"Categories",value:"category"},{label:"Accounts",value:"accounts"}]}/>
  </Group><Group gap="xs"><Button variant="default" onClick={onRecords}>Add asset or loan</Button><Button onClick={()=>{setProfile("all");setColumns(null);setEditing(currentMonth);}}>Update this month</Button></Group></Group>
  <Text size="xs" c="dimmed">Current row uses latest eligible recorded values, which may be older than this month. Past rows use the latest actual capture in each month, not reconstructed balances. — means unavailable, not zero.</Text>
  {incomplete>0&&<Alert color="orange" variant="light">Some current balances are excluded or unassigned. Review records before relying on the total.</Alert>}
  {selected&&<Alert variant="light">Current view uses current economic ownership; saved rows use ownership at capture. Older captures lack profile details. Household income and expenses are not allocated to individuals.</Alert>}
  <Paper withBorder p="md" radius="lg"><Stack gap="sm">
   <Group justify="space-between"><Title order={3} size="h4">Month by month</Title><Group gap="xs">{!selected&&<Button variant="subtle" size="compact-sm" aria-expanded={showExtra} onClick={()=>setShowExtra(x=>!x)}>{showExtra?"Fewer cash-flow columns":"More cash-flow columns"}</Button>}<Button variant="subtle" size="compact-sm" aria-expanded={customize} onClick={()=>setCustomize(x=>!x)}>Columns</Button></Group></Group>
   {customize&&<Group>{keys.map(k=><Checkbox key={k} label={columnName(k)} checked={shown.includes(k)} onChange={e=>setColumns(e.currentTarget.checked?[...shown,k]:shown.filter(x=>x!==k))}/>)}<Button variant="subtle" onClick={()=>setColumns(null)}>Show all</Button></Group>}
   <div className="table-scroll monthly-sheet"><table><thead><tr><th>Month / capture</th>{shown.map(k=><th key={k}>{columnName(k)}</th>)}<th>Total assets</th><th>Total loans</th><th>Net worth</th><th>Change*</th>{!selected&&<><th>Income</th><th>Expenses</th>{showExtra&&<><th>Tax</th><th>Loan payments</th></>}<th>Recorded surplus</th><th>Action</th></>}</tr></thead><tbody>
   {months.map(month=>{
    const live=month===currentMonth,s=history.find(x=>x.date.slice(0,7)===month),previous=history.find(x=>x.date.slice(0,7)===priorMonth(month));
    const scope=live?liveScope:historicalScope(s);
    const totals=live?known?n.netWorth:null:selected?(scope?.accounts.length?scope.netWorth:null):s?.netWorth;
    const debt=live?accounts.some(c=>c.subjectType==="liability")?n.totalLiabilities:null:selected?scope?.accounts.some(a=>a.kind==="liability")?scope.totalLiabilities:null:s?.totalLiabilities;
    const prior=selected?historicalScope(previous):previous;
    const diff=totals!=null&&prior&&(!selected||historicalScope(previous)?.accounts.length)?safeDiff(totals,prior.netWorth):null;
    const flows=selected?null:monthFlows(data.flows,month);
    const surplus=flows&&flowKinds.every(k=>flows[k].value!==null)?safeSurplus(flows.income.value!,flows.expense.value!,flows.tax.value!,flows.debt_payment.value!):null;
    return <tr key={month}><th scope="row">{month}<Text size="xs" c="dimmed">{live?"Live · "+today():s?.date??"No capture"}</Text></th>
     {shown.map(k=><td key={k}>{value(detail==="accounts"?scope?.accounts.find(a=>a.kind+":"+a.id===k)?.value:live?liveScope.byClass[k]:selected?scope?.byClass[k]:s?.byClass[k])}</td>)}
     <td>{value(live?accounts.some(c=>c.subjectType==="asset")?n.totalAssets:null:selected?scope?.accounts.some(a=>a.kind==="asset")?scope.totalAssets:null:s?.totalAssets)}</td><td>{value(debt)}</td><td className="book-total">{value(totals)}</td><td>{value(diff)}</td>
     {flows&&<>{flowKinds.filter(k=>showExtra||k==="income"||k==="expense").map(k=><td key={k}>{value(flows[k].value)}</td>)}<td>{value(surplus)}</td><td><Button size="compact-sm" variant="subtle" onClick={()=>setEditing(month)}>{live?"Update":"Income / expenses"}</Button></td></>}
    </tr>;
   })}
   </tbody></table></div>
   <Text size="xs" c="dimmed">* Difference from previous month's saved capture, when available. Not investment return; incomplete or differently scoped captures can distort changes. Surplus shown only if all four cash-flow amounts are recorded; excludes investing and withdrawals.</Text>
  </Stack></Paper>
  {!selected&&<Group align="end"><TextInput type="month" label="Add / edit past month income & expenses" max={currentMonth} value={entryMonth} onChange={e=>setEntryMonth(e.currentTarget.value)}/><Button variant="default" disabled={!/^\\d{4}-\\d{2}$/.test(entryMonth)||entryMonth>currentMonth} onClick={()=>setEditing(entryMonth)}>Open month</Button><Button variant="light" loading={busy} disabled={!known||history.some(s=>s.date===today())} onClick={()=>void capture()}>{history.some(s=>s.date===today())?"Today's snapshot saved":"Capture today's balances"}</Button><Button variant="subtle" onClick={onFlows}>Detailed income & expenses</Button></Group>}
  {message&&<Text role="status">{message}</Text>}
  <Text size="xs" c="dimmed">Saved captures cannot be rewritten. Capture once a day after reviewing balances. Historical cash-flow totals can be entered independently. Older captures have category totals only; account and profile detail starts with new captures.</Text>
  {editing&&<MonthEditor key={editing} data={data} month={editing} onClose={()=>setEditing(null)} onSaved={count=>{setEditing(null);setMessage(count+" records updated. Capture today's balances when ready.");}} onFlows={onFlows}/>}
 </Stack>;
}
function priorMonth(month:string){const d=new Date(month+"-01T00:00:00Z");d.setUTCMonth(d.getUTCMonth()-1);return d.toISOString().slice(0,7);}
function safeDiff(a:Paise,b:Paise){try{return paise(Number(BigInt(a)-BigInt(b)));}catch{return null;}}
function safeSurplus(income:Paise,...outgo:Paise[]){try{return paise(Number(outgo.reduce((s,v)=>s-BigInt(v),BigInt(income))));}catch{return null;}}
function MonthEditor({data,month,onClose,onSaved,onFlows}:{data:MonthlyData;month:string;onClose:()=>void;onSaved:(n:number)=>void;onFlows:()=>void}){
 const [baseline]=useState(data),[date]=useState(today),[draft,setDraft]=useState<Record<string,string>>({}),[flow,setFlow]=useState<Partial<Record<MonthlyKind,string>>>({}),[review,setReview]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const saving=useRef(false);
 const current=month===date.slice(0,7),rows=current?baseline.balances:[],flows=monthFlows(baseline.flows,month);
 const [extra,setExtra]=useState(false);
 const dirty=Object.values(draft).some(Boolean)||Object.values(flow).some(Boolean);
 const close=()=>{if(!busy&&(!dirty||window.confirm("Discard unsaved changes?")))onClose();};
 function preview(){try{const a=prepareBalanceChanges(rows,draft),b=prepareMonthlyFlows(baseline.flows,month,flow);if(!a.length&&!b.length)throw new Error("No changed amounts.");setError("");setReview(true);}catch(e){setError((e as Error).message);}}
 async function save(){if(saving.current)return;saving.current=true;setBusy(true);try{onSaved(await saveMonthlyBook(date,rows,draft,baseline.flows,flow,month));}catch(e){setError((e as Error).message);}finally{saving.current=false;setBusy(false);}}
 return <Modal opened onClose={close} title={"Update "+month} size="xl" closeOnClickOutside={false} closeOnEscape={!busy} withCloseButton={!busy}><Stack gap="md">
  <Text size="sm" c="dimmed">Household amounts in rupees. Blank leaves a record unchanged; enter 0 to record a known zero. Review before saving; asset balances are new dated observations.</Text>
  {error&&<Alert color="red">{error}</Alert>}
  {current&&<><Title order={3} size="h5">Assets and loans</Title>{rows.map(r=><div className="quick-balance-row" key={r.key}><div><Text fw={550} size="sm">{r.record.name}</Text><Text size="xs" c="dimmed">{r.blocked??(r.kind==="asset"?"Asset":"Loan")}</Text></div><div>{r.blocked?"Review separately":value(balanceValue(r))}</div>{review?<Text>{draft[r.key]||"Unchanged"}</Text>:<TextInput aria-label={"New balance for "+r.record.name} placeholder="No change" inputMode="decimal" disabled={!!r.blocked} value={draft[r.key]??""} onChange={e=>{const v=e.currentTarget.value;setDraft(x=>({...x,[r.key]:v}));}}/>}</div>)}</>}
  <Title order={3} size="h5">Income and expenses</Title><Text size="xs" c="dimmed">Use take-home income or gross income with separately entered tax, never both. Exclude investments and account transfers from living expenses. Detailed entries are read-only here. Enter known zero for tax and loan payments if neither applies, to calculate surplus.</Text>
  <Button variant="subtle" aria-expanded={extra} onClick={()=>setExtra(x=>!x)}>{extra?"Hide tax and loan payments":"Add tax and loan payments (optional)"}</Button>
  {flowKinds.filter(k=>extra||k==="income"||k==="expense"||!!flow[k]).map(k=><div className="quick-balance-row" key={k}><Text fw={550} size="sm">{flowLabels[k]}</Text><div>{value(flows[k].value)}</div>{review?<Text>{flow[k]||"Unchanged"}</Text>:<TextInput aria-label={flowLabels[k]+" total (₹)"} inputMode="decimal" placeholder={flows[k].editable?"No change":"Detailed records"} disabled={!flows[k].editable} value={flow[k]??""} onChange={e=>{const v=e.currentTarget.value;setFlow(x=>({...x,[k]:v}));}}/>}</div>)}
  <Button variant="subtle" disabled={busy} onClick={()=>{if(!dirty||window.confirm("Discard unsaved changes?"))onFlows();}}>Open detailed income & expenses</Button>
  {review?<><Button loading={busy} onClick={()=>void save()}>Confirm and save</Button><Button variant="subtle" disabled={busy} onClick={()=>setReview(false)}>Edit amounts</Button></>:<Button disabled={!dirty} onClick={preview}>Review changes</Button>}
  <Button variant="subtle" disabled={busy} onClick={close}>Cancel</Button>
 </Stack></Modal>;
}
