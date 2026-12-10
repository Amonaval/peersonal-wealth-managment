import { useEffect, useRef, useState } from "react";
import { Alert, Button, Divider, Group, Modal, Stack, Text, TextInput, Title } from "@mantine/core";
import { Pencil, Plus, Split } from "lucide-react";
import { Money } from "@wealth/ui";
import { db } from "../db";
import { today } from "../wealth";
import { applyBalanceChanges, balanceValue, prepareBalanceChanges, prepareSplit, readBalanceRows, refineStartingBalance, type BalanceChange, type BalanceRow, type SplitPart } from "../balanceUpdates";

export function QuickBalancesButton({label="Update balances",singleKey,variant="light"}:{label?:string;singleKey?:string;variant?:"light"|"subtle"|"filled"|"default"}){
  const [opened,setOpened]=useState(false);
  const [dirty,setDirty]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  function close(){
    if(busy)return;
    if(dirty&&!window.confirm("Discard unsaved balance changes?"))return;
    setOpened(false);setDirty(false);
  }
  return <>
    <Button variant={variant} leftSection={<Pencil size={15}/>} onClick={()=>{setDirty(false);setMessage("");setOpened(true);}}>{label}</Button>
    {message&&<Text role="status" size="sm" c="teal">{message}</Text>}
    <Modal opened={opened} onClose={close} title="Update balances" size="xl" closeOnClickOutside={false} closeOnEscape={!busy} withCloseButton={!busy}>
      {opened&&<BalanceEditor singleKey={singleKey} onDirty={setDirty} onBusy={setBusy} onDone={msg=>{setMessage(msg);setDirty(false);setOpened(false);}} onCancel={close}/>}
    </Modal>
  </>;
}

function BalanceEditor({singleKey,onDirty,onBusy,onDone,onCancel}:{singleKey?:string;onDirty:(v:boolean)=>void;onBusy:(v:boolean)=>void;onDone:(msg:string)=>void;onCancel:()=>void}){
  const [date]=useState(today);
  const [rows,setRows]=useState<BalanceRow[]|null>(null);
  const [draft,setDraft]=useState<Record<string,string>>({});
  const [search,setSearch]=useState("");
  const [review,setReview]=useState<BalanceChange[]|null>(null);
  const [split,setSplit]=useState<BalanceRow|null>(null);
  const [parts,setParts]=useState([{name:"",amount:""},{name:"",amount:""}]);
  const [splitReview,setSplitReview]=useState<SplitPart[]|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const saving=useRef(false);
  useEffect(()=>{let active=true;readBalanceRows(db,date).then(v=>{if(active)setRows(singleKey?v.filter(r=>r.key===singleKey):v);}).catch(()=>{if(active)setError("Could not load your recorded balances. Close and try again.");});return ()=>{active=false;};},[date,singleKey]);
  const hasDraft=Object.values(draft).some(v=>v.trim()!=="");
  function change(key:string,value:string){setDraft(old=>({...old,[key]:value}));setError("");onDirty(true);}
  function preview(){
    try{const changes=prepareBalanceChanges(rows??[],draft);if(!changes.length){setError("No changed amounts. Blank fields leave balances unchanged.");return;}setError("");setReview(changes);}
    catch(e){setError((e as Error).message);}
  }
  async function save(){
    if(saving.current||!review)return;
    saving.current=true;setBusy(true);onBusy(true);setError("");
    try{const count=await applyBalanceChanges(db,date,review);onDone(count+" balance"+(count===1?"":"s")+" updated.");}
    catch(e){setError((e as Error).message);}
    finally{saving.current=false;setBusy(false);onBusy(false);}
  }
  function startSplit(row:BalanceRow){setSplit(row);setParts([{name:"",amount:""},{name:"",amount:""}]);setSplitReview(null);setError("");onDirty(true);}
  function editPart(i:number,key:"name"|"amount",value:string){setParts(old=>old.map((p,index)=>index===i?{...p,[key]:value}:p));setError("");}
  function previewSplit(){
    if(!split)return;
    try{setSplitReview(prepareSplit(parts,balanceValue(split)!));setError("");}catch(e){setError((e as Error).message);}
  }
  async function saveSplit(){
    if(saving.current||!split||!splitReview)return;
    saving.current=true;setBusy(true);onBusy(true);setError("");
    try{await refineStartingBalance(db,date,split,splitReview);onDone("Starting balance split. Total unchanged.");}
    catch(e){setError((e as Error).message);}
    finally{saving.current=false;setBusy(false);onBusy(false);}
  }
  const visible=(rows??[]).filter(r=>r.record.name.toLowerCase().includes(search.toLowerCase()));
  return <Stack gap="md">
    {error&&<Alert color="red" role="alert">{error}</Alert>}
    {split?<Stack gap="sm">
      <Title order={3} size="h4">Split {split.record.name}</Title>
      <Text size="sm">Current balance: <Money value={balanceValue(split)!}/>. Enter the detailed amounts that make up this total. They must add up exactly.</Text>
      <Text size="xs" c="dimmed">Same asset class only. The first part keeps the original record and its earlier aggregate observations; other parts start today. No purchase history or ledger entries are created.</Text>
      {splitReview?<><Divider/>{splitReview.map((p,i)=><Group key={i} justify="space-between"><Text>{p.name}</Text><Money value={p.value}/></Group>)}<Text fw={600}>Total unchanged: <Money value={balanceValue(split)!}/></Text><Button loading={busy} onClick={()=>void saveSplit()}>Confirm split</Button><Button variant="subtle" disabled={busy} onClick={()=>setSplitReview(null)}>Edit parts</Button></>:<>
        {parts.map((p,i)=><Group key={i} grow align="end"><TextInput label={"Part "+(i+1)+" name"} value={p.name} onChange={e=>editPart(i,"name",e.currentTarget.value)}/><TextInput label={"Part "+(i+1)+" amount (₹)"} inputMode="decimal" value={p.amount} onChange={e=>editPart(i,"amount",e.currentTarget.value)}/>{i>=2&&<Button variant="subtle" onClick={()=>setParts(old=>old.filter((_,index)=>index!==i))}>Remove</Button>}</Group>)}
        {parts.length<20&&<Button variant="subtle" leftSection={<Plus size={16}/>} onClick={()=>setParts(old=>[...old,{name:"",amount:""}])}>Add another part</Button>}
        <Button onClick={previewSplit}>Review split</Button>
      </>}
      <Button variant="subtle" disabled={busy} onClick={()=>{if(window.confirm("Discard split draft?")){setSplit(null);setSplitReview(null);setError("");onDirty(hasDraft);}}}>Back to balances</Button>
    </Stack>:review?<Stack gap="sm">
      <Title order={3} size="h4">Review {review.length} change{review.length===1?"":"s"}</Title>
      <Text size="sm" c="dimmed">New asset observations are dated {date}. Loan updates replace the latest outstanding amount; saved snapshots are unchanged.</Text>
      {review.map(c=><div className="quick-balance-row" key={c.row.key}><Text fw={600} size="sm">{c.row.record.name}</Text><div><Text size="xs" c="dimmed">Before</Text>{balanceValue(c.row)===null?"Not recorded":<Money value={balanceValue(c.row)!}/>}</div><div><Text size="xs" c="dimmed">After</Text><Money value={c.value}/></div></div>)}
      <Button loading={busy} onClick={()=>void save()}>Confirm and save changes</Button>
      <Button variant="subtle" disabled={busy} onClick={()=>{setReview(null);setError("");}}>Edit amounts</Button>
    </Stack>:<>
      <Text size="sm" c="dimmed">Change only the amounts you know. Blank means no change; 0 means a known zero. All updates are dated {date} and saved together after review.</Text>
      {!rows&&!error&&<Text role="status">Loading balances…</Text>}
      {rows?.length===0&&<Text>No recorded balances to update. Add an asset or loan first.</Text>}
      {rows&&rows.length>0&&<>
        {!singleKey&&rows.length>5&&<TextInput label="Find a balance" value={search} onChange={e=>setSearch(e.currentTarget.value)}/>}
        <div className="quick-balance-row quick-balance-header"><span>Record</span><span>Current balance</span><span>New amount (₹)</span></div>
        {visible.map(row=><div className="quick-balance-row" key={row.key}>
          <div><Text fw={600} size="sm">{row.record.name}</Text><Text size="xs" c="dimmed">{row.kind==="asset"?"Asset":"Loan"}{row.blocked?" · "+row.blocked:""}</Text>
            {row.canSplit&&!hasDraft&&<Button variant="subtle" size="compact-xs" leftSection={<Split size={13}/>} onClick={()=>startSplit(row)}>Split starting balance</Button>}
          </div>
          <div><Text size="xs" c="dimmed" hiddenFrom="sm">Current</Text>{row.blocked?"Review separately":balanceValue(row)===null?"Not recorded":<Money value={balanceValue(row)!}/>}</div>
          <TextInput aria-label={"New balance for "+row.record.name} inputMode="decimal" placeholder="No change" value={draft[row.key]??""} disabled={!!row.blocked} onChange={e=>change(row.key,e.currentTarget.value)}/>
        </div>)}
        <Button disabled={!hasDraft} onClick={preview}>Review changes</Button>
      </>}
    </>}
    <Button variant="subtle" disabled={busy} onClick={onCancel}>Cancel</Button>
  </Stack>;
}
