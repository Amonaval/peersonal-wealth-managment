import { useState, type FormEvent } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Button, Group, Modal, Stack, Alert } from "@mantine/core";
import { createInvestmentAccount, createInstrument, editInvestmentAccount, editInstrument, archiveInvestmentAccount, archiveInstrument, restoreInvestmentAccount, restoreInstrument, investmentMetadataTables, investmentReferences, assertInvestmentSelection, appendInvestmentEvents, newId, type EventDraft } from "@wealth/data";
import { formatUnits, parseUnits, parseRupeesString, paise, type InvestmentEventKind, type InvestmentAccount, type Instrument } from "@wealth/domain";
import { replayInvestment } from "@wealth/engine";
import { Card, Field, Money } from "@wealth/ui";
import { db, repos } from "../db";
import { today, wealthTables, assertWealthRange } from "../wealth";
import type { ColumnMapping } from "@wealth/io";

type Selection = {accounts:InvestmentAccount[];instruments:Instrument[]};
function appendReviewedEvents(drafts: EventDraft[], reviewed:Selection) {
  return db.transaction("rw", wealthTables(db), async () => {
    await assertInvestmentSelection(db,reviewed.accounts,reviewed.instruments);
    const result = await appendInvestmentEvents(db, drafts, replayInvestment);
    await assertWealthRange();
    return result;
  });
}

const loadIo=()=>import("@wealth/io");
const money=(s:string)=>{const n=parseRupeesString(s||"0");if(n===null||n<0)throw new Error("Enter a nonnegative amount in rupees.");return n;};
const text=(f:FormData,k:string)=>String(f.get(k)??"").trim();
const required=(f:FormData,k:string)=>{const s=text(f,k);if(!s)throw new Error(k+" is required.");return s;};

export function Investments(){
  const data=useLiveQuery(()=>db.transaction("r",investmentMetadataTables(db),async()=>{
    const allAccounts=await db.investmentAccounts.toArray(),allInstruments=await db.instruments.toArray();
    const references=await investmentReferences(db);
    return {allAccounts,allInstruments,accounts:allAccounts.filter(a=>!a.deletedAt),instruments:allInstruments.filter(i=>!i.deletedAt),profiles:await repos.profiles.list(),events:references.events,references};
  }));
  const [account,setAccount]=useState("");
  const [instrument,setInstrument]=useState("");
  const [kind,setKind]=useState<InvestmentEventKind>("buy");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const [file,setFile]=useState<{name:string;rows:string[][];mapping:ColumnMapping}|null>(null);
  const [preview,setPreview]=useState<{drafts:EventDraft[];errors:string[];reviewed:Selection}|null>(null);
  const [filter,setFilter]=useState("");
  type MetadataRecord={type:"account";record:InvestmentAccount}|{type:"instrument";record:Instrument};
  const [editor,setEditor]=useState<(MetadataRecord&{locked:boolean;action:"edit"|"archive"})|null>(null);
  const [showArchivedAccounts,setShowArchivedAccounts]=useState(false),[showArchivedInstruments,setShowArchivedInstruments]=useState(false);
  const [metadataError,setMetadataError]=useState("");
  if(!data)return <p>Loading…</p>;
  const archivedAccounts=data.allAccounts.filter(a=>a.deletedAt),archivedInstruments=data.allInstruments.filter(i=>i.deletedAt);
  const activeAccount=data.accounts.some(a=>a.id===account)?account:"",activeInstrument=data.instruments.some(i=>i.id===instrument)?instrument:"";
  function reviewSelection(drafts:EventDraft[]):Selection {
    const ids=new Set(drafts.flatMap(d=>[d.accountId,...(d.targetAccountId?[d.targetAccountId]:[])]));
    const instrumentIds=new Set(drafts.map(d=>d.instrumentId));
    const reviewed={accounts:data!.accounts.filter(a=>ids.has(a.id)),instruments:data!.instruments.filter(i=>instrumentIds.has(i.id))};
    if(reviewed.accounts.length!==ids.size||reviewed.instruments.length!==instrumentIds.size)throw new Error("Select active account and instrument again.");
    return reviewed;
  }
  function beginMetadata(item:MetadataRecord,action:"edit"|"archive"){
    setMessage("");setError("");setMetadataError("");
    setEditor({...item,action,locked:item.type==="account"?data!.references.accounts.has(item.record.id):data!.references.instruments.has(item.record.id)});
  }
  async function metadataAction(action:()=>Promise<unknown>,success:string){
    setBusy(true);setMessage("");setError("");setMetadataError("");
    try{await action();setEditor(null);setPreview(null);setMessage(success);}
    catch(e){if(editor)setMetadataError((e as Error).message);else setError((e as Error).message);}
    finally{setBusy(false);}
  }
  async function saveMetadata(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(!editor)return;const f=new FormData(e.currentTarget);
    await metadataAction(async()=>{
      if(editor.type==="account"){const a=editor.record;await editInvestmentAccount(db,a,{name:required(f,"name"),provider:required(f,"provider"),profileId:editor.locked?a.profileId:required(f,"profile"),kind:editor.locked?a.kind:text(f,"kind") as InvestmentAccount["kind"]});}
      else {const i=editor.record;await editInstrument(db,i,{name:required(f,"name"),key:editor.locked?i.key:required(f,"key"),isin:editor.locked?i.isin:text(f,"isin"),kind:editor.locked?i.kind:text(f,"kind") as Instrument["kind"]});}
    },"Record updated.");
  }
  async function confirmArchive(){
    if(!editor)return;
    await metadataAction(async()=>{
      if(editor.type==="account"){await archiveInvestmentAccount(db,editor.record);if(account===editor.record.id)setAccount("");}
      else {await archiveInstrument(db,editor.record);if(instrument===editor.record.id)setInstrument("");}
    },"Record archived.");
  }
  const accountKinds=<><option value="demat">Demat</option><option value="mutual_fund">Mutual fund</option><option value="other">Other</option></>;
  const instrumentKinds=<><option value="equity">Equity</option><option value="etf">ETF</option><option value="mutual_fund">Mutual fund</option></>;
  const ownerOptions=data.profiles.map(p=><option key={p.id} value={p.id}>{p.name}</option>);
  const accounts=new Map(data.allAccounts.map(a=>[a.id,a.name])), instruments=new Map(data.allInstruments.map(a=>[a.id,a.name]));
  let ledger:ReturnType<typeof replayInvestment>|null=null, ledgerError="";
  try{ledger=replayInvestment(data.events);}catch(e){ledgerError=(e as Error).message;}
  async function run(fn:()=>Promise<void>,msg:string){
    setBusy(true);setError("");setMessage("");
    try{await fn();setMessage(msg);}catch(e){setError((e as Error).message);}finally{setBusy(false);}
  }
  async function addAccount(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const form=e.currentTarget,f=new FormData(form);
    await run(async()=>{const profileId=required(f,"profile");
      const a=await createInvestmentAccount(db,{name:required(f,"name"),provider:required(f,"provider"),profileId,kind:text(f,"kind") as InvestmentAccount["kind"]});setAccount(a.id);setPreview(null);form.reset();},"Account created.");
  }
  async function addInstrument(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const form=e.currentTarget,f=new FormData(form);
    await run(async()=>{const i=await createInstrument(db,{key:required(f,"key"),isin:text(f,"isin"),name:required(f,"name"),kind:text(f,"kind") as Instrument["kind"]});setInstrument(i.id);setPreview(null);form.reset();},"Instrument registered.");
  }
  async function record(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const form=e.currentTarget,f=new FormData(form);
    await run(async()=>{
      if(!activeAccount||!activeInstrument)throw new Error("Select an account and instrument.");
      const date=required(f,"date");if(date>today())throw new Error("Future events are not supported.");
      const draft:EventDraft={accountId:account,instrumentId:instrument,kind,date,units:parseUnits(text(f,"quantity")||"0"),gross:money(text(f,"gross")),charges:money(text(f,"charges")),externalId:text(f,"externalId")||newId(),source:required(f,"source"),sequence:Number(text(f,"sequence")||"0")};
      if(kind==="transfer")draft.targetAccountId=required(f,"target");
      if(kind==="split"||kind==="bonus"){draft.ratioNumerator=Number(required(f,"numerator"));draft.ratioDenominator=Number(required(f,"denominator"));}
      await appendReviewedEvents([draft],reviewSelection([draft]));form.reset();setPreview(null);
    },"Event recorded.");
  }
  async function readFile(input:File){
    await run(async()=>{const io=await loadIo();if(input.size>10_000_000)throw new Error("File exceeds 10 MB.");const rows=await io.readInvestmentFile(input.name,new Uint8Array(await input.arrayBuffer()));setFile({name:input.name,rows,mapping:{...io.DEFAULT_MAPPING}});setPreview(null);},"File loaded. Map columns and preview.");
  }
  async function makePreview(){
    await run(async()=>{if(!file||!activeAccount||!activeInstrument)throw new Error("Select account and instrument first.");const io=await loadIo();const p=io.previewInvestmentRows(file.rows,file.mapping,account,instrument,file.name);
      const errors=[...p.errors];const keys=new Set(data?.events.map(e=>JSON.stringify([e.accountId,e.externalId]))??[]);
      for(const d of p.drafts){if(keys.has(JSON.stringify([d.accountId,d.externalId])))errors.push("Duplicate ID: "+d.externalId);if(d.date>today())errors.push("Future event: "+d.externalId);}
      if(!errors.length){try{replayInvestment([...(data?.events??[]),...p.drafts.map((d,i)=>({...d,id:"preview-"+i,version:1,createdAt:"",updatedAt:""}))]);}catch(e){errors.push((e as Error).message);}}
      setPreview({...p,errors,reviewed:reviewSelection(p.drafts)});},"Preview prepared. Nothing has been written.");
  }
  async function apply(){
    await run(async()=>{if(!preview||preview.errors.length||!preview.drafts.length)throw new Error("Resolve preview errors first.");await appendReviewedEvents(preview.drafts,preview.reviewed);setFile(null);setPreview(null);},"Investment file applied atomically.");
  }
  async function template(){
    await run(async()=>{const io=await loadIo();const url=URL.createObjectURL(new Blob([io.investmentTemplate()],{type:"text/csv"}));const a=document.createElement("a");a.href=url;a.download="investment-example.csv";a.click();URL.revokeObjectURL(url);},"Synthetic example downloaded.");
  }
  async function voidEvent(id:string){
    if(!window.confirm("Append a correction voiding this event? Later dependent events may prevent it."))return;
    await run(async()=>{const e=data?.events.find(x=>x.id===id);if(!e)throw new Error("Event not found.");const draft:EventDraft={accountId:e.accountId,instrumentId:e.instrumentId,kind:"void",date:today(),units:0,gross:paise(0),charges:paise(0),sequence:0,externalId:newId(),source:"user correction",voidsId:id};await appendReviewedEvents([draft],reviewSelection([draft]));setPreview(null);},"Correction appended.");
  }
  return <>
    <h2>Investment ledger</h2><p className="muted">Record complete transaction history or opening lots. Ledger balances change the manual wealth dashboard only through explicit links in Portfolio intelligence. Do not add the two totals together.</p>
    {message&&<p role="status">{message}</p>}{(error||ledgerError)&&<p role="alert">{error||ledgerError}</p>}
    <div className="detail-grid">
      <Card title="Investment accounts">
        {!data.accounts.length&&<p className="muted">No active investment accounts.</p>}
        <Stack gap="xs">{data.accounts.map(a=><Group key={a.id} className="metadata-record" justify="space-between" wrap="wrap"><span>{a.name} · {a.provider} · {data.profiles.find(p=>p.id===a.profileId)?.name??"Unknown owner"}</span><Group gap="xs"><Button variant="subtle" size="compact-sm" aria-label={"Edit account "+a.name} disabled={busy} onClick={()=>beginMetadata({type:"account",record:a},"edit")}>Edit</Button><Button variant="subtle" size="compact-sm" color="red" aria-label={"Archive account "+a.name} disabled={busy} onClick={()=>beginMetadata({type:"account",record:a},"archive")}>Archive</Button></Group></Group>)}</Stack>
        <form className="form-grid" onSubmit={addAccount}><Field label="Account name"><input name="name" required/></Field><Field label="Provider"><input name="provider" required/></Field><Field label="Owner"><select name="profile">{ownerOptions}</select></Field><Field label="Account type"><select name="kind">{accountKinds}</select></Field><button className="btn" disabled={busy}>Add account</button></form>
        {!!archivedAccounts.length&&<Button variant="subtle" size="sm" aria-expanded={showArchivedAccounts} onClick={()=>setShowArchivedAccounts(v=>!v)}>{showArchivedAccounts?"Hide archived accounts":"Show archived accounts ("+archivedAccounts.length+")"}</Button>}
        {showArchivedAccounts&&archivedAccounts.map(a=><Group key={a.id} className="metadata-record" justify="space-between"><span>{a.name} · Archived</span><Button variant="subtle" size="compact-sm" aria-label={"Restore account "+a.name} disabled={busy} onClick={()=>void metadataAction(()=>restoreInvestmentAccount(db,a),"Account restored.")}>Restore</Button></Group>)}
      </Card>
      <Card title="Instruments">
        {!data.instruments.length&&<p className="muted">No active instruments.</p>}
        <Stack gap="xs">{data.instruments.map(i=><Group key={i.id} className="metadata-record" justify="space-between" wrap="wrap"><span>{i.name} · {i.key}</span><Group gap="xs"><Button variant="subtle" size="compact-sm" aria-label={"Edit instrument "+i.name} disabled={busy} onClick={()=>beginMetadata({type:"instrument",record:i},"edit")}>Edit</Button><Button variant="subtle" color="red" size="compact-sm" aria-label={"Archive instrument "+i.name} disabled={busy} onClick={()=>beginMetadata({type:"instrument",record:i},"archive")}>Archive</Button></Group></Group>)}</Stack>
        <form className="form-grid" onSubmit={addInstrument}><Field label="Instrument name"><input name="name" required/></Field><Field label="Symbol or unique key"><input name="key" required/></Field><Field label="ISIN (optional)"><input name="isin"/></Field><Field label="Instrument type"><select name="kind">{instrumentKinds}</select></Field><button className="btn" disabled={busy}>Add instrument</button></form>
        {!!archivedInstruments.length&&<Button variant="subtle" size="sm" aria-expanded={showArchivedInstruments} onClick={()=>setShowArchivedInstruments(v=>!v)}>{showArchivedInstruments?"Hide archived instruments":"Show archived instruments ("+archivedInstruments.length+")"}</Button>}
        {showArchivedInstruments&&archivedInstruments.map(i=><Group key={i.id} className="metadata-record" justify="space-between"><span>{i.name} · Archived</span><Button variant="subtle" size="compact-sm" aria-label={"Restore instrument "+i.name} disabled={busy} onClick={()=>void metadataAction(()=>restoreInstrument(db,i),"Instrument restored.")}>Restore</Button></Group>)}
      </Card>
    </div>
    <Modal opened={!!editor} onClose={()=>{if(!busy){setEditor(null);setMetadataError("");}}} title={editor?(editor.action==="edit"?"Edit ":"Archive ")+editor.type:""} closeOnClickOutside={!busy} closeOnEscape={!busy}>
      {editor?.action==="edit"&&<form key={editor.record.id} onSubmit={saveMetadata}><Stack>
        {editor.type==="account"?<>
          <Field label="Account name"><input name="name" defaultValue={editor.record.name} required/></Field>
          <Field label="Provider"><input name="provider" defaultValue={editor.record.provider} required/></Field>
          <Field label="Owner"><select name="profile" defaultValue={editor.record.profileId} disabled={editor.locked}>{ownerOptions}</select></Field>
          <Field label="Account type"><select name="kind" defaultValue={editor.record.kind} disabled={editor.locked}>{accountKinds}</select></Field>
        </>:<>
          <Field label="Instrument name"><input name="name" defaultValue={editor.record.name} required/></Field>
          <Field label="Symbol or unique key"><input name="key" defaultValue={editor.record.key} disabled={editor.locked} required/></Field>
          <Field label="ISIN (optional)"><input name="isin" defaultValue={editor.record.isin??""} disabled={editor.locked}/></Field>
          <Field label="Instrument type"><select name="kind" defaultValue={editor.record.kind} disabled={editor.locked}>{instrumentKinds}</select></Field>
        </>}
        {editor.locked&&<p className="muted">{editor.type==="account"?"Owner and account type":"Symbol, ISIN and instrument type"} are locked because this record has financial history. Display corrections do not change that history.</p>}
        {metadataError&&<Alert color="red" role="alert">{metadataError}</Alert>}
        <Group justify="flex-end"><Button variant="default" disabled={busy} onClick={()=>{setEditor(null);setMetadataError("");}}>Cancel</Button><Button type="submit" loading={busy}>Save changes</Button></Group>
      </Stack></form>}
      {editor?.action==="archive"&&<Stack><p>Archive {editor.record.name}? Only records without financial history can be archived. Archived records disappear from active selections and can be restored later.</p>
        {metadataError&&<Alert color="red" role="alert">{metadataError}</Alert>}
        <Group justify="flex-end"><Button variant="default" disabled={busy} onClick={()=>{setEditor(null);setMetadataError("");}}>Cancel</Button><Button color="red" loading={busy} onClick={()=>void confirmArchive()}>Archive {editor.type}</Button></Group></Stack>}
    </Modal>
    <Card title="Record or import transactions">
      <div className="row"><Field label="Ledger account"><select value={activeAccount} onChange={e=>{setAccount(e.target.value);setPreview(null);}}><option value="">Select account</option>{data.accounts.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></Field><Field label="Ledger instrument"><select value={activeInstrument} onChange={e=>{setInstrument(e.target.value);setPreview(null);}}><option value="">Select instrument</option>{data.instruments.map(i=><option key={i.id} value={i.id}>{i.name}</option>)}</select></Field></div>
      <form onSubmit={record} aria-label="Record investment" className="form-grid">
        <Field label="Event kind"><select value={kind} onChange={e=>setKind(e.target.value as InvestmentEventKind)}>{["buy","sell","opening","dividend","fee","split","bonus","transfer"].map(k=><option key={k}>{k}</option>)}</select></Field>
        <Field label={kind==="opening"?"Original acquisition date":"Event date"}><input name="date" type="date" max={today()} defaultValue={today()} required/></Field>
        {["buy","sell","opening","transfer"].includes(kind)&&<Field label="Quantity"><input name="quantity" required inputMode="decimal"/></Field>}
        {["buy","sell","opening","dividend","fee"].includes(kind)&&<Field label="Gross amount (₹)"><input name="gross" required inputMode="decimal"/></Field>}
        {["buy","sell","opening"].includes(kind)&&<Field label="Charges (₹)"><input name="charges" defaultValue="0" inputMode="decimal"/></Field>}
        {kind==="transfer"&&<Field label="Destination account"><select name="target" required><option value="">Select destination</option>{data.accounts.filter(a=>a.id!==account).map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>}
        {["split","bonus"].includes(kind)&&<><Field label="New units numerator"><input name="numerator" type="number" min="1" required/></Field><Field label={kind==="split"?"Old units denominator":"Existing units denominator"}><input name="denominator" type="number" min="1" required/></Field></>}
        <Field label="Same-day sequence (unique per position)"><input name="sequence" type="number" min="0" defaultValue="0" required/></Field><Field label="External trade ID (optional)"><input name="externalId"/></Field><Field label="Source"><input name="source" defaultValue="user" required/></Field><button className="btn" disabled={busy||!activeAccount||!activeInstrument}>Record event</button>
      </form>
      <hr/><h3>CSV / XLSX import</h3><p className="muted">One selected account and instrument per file. Sequence orders same-day events; use distinct values, including at transfer destinations. Map seven columns; gross and charges are positive rupees. Only buys, sells, openings, dividends and fees are supported in files. Stable trade IDs are mandatory.</p>
      <div className="row"><button className="btn secondary" disabled={busy} onClick={template}>Download example CSV</button><label className="field">Choose file<input type="file" accept=".csv,.xlsx" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)void readFile(f);e.target.value="";}}/></label></div>
      {file&&<><p>{file.name} · {Math.max(0,file.rows.length-1)} data rows</p><div className="form-grid">{Object.keys(file.mapping).map(k=><Field key={k} label={k}><select value={file.mapping[k as keyof ColumnMapping]} onChange={e=>{setFile({...file,mapping:{...file.mapping,[k]:e.target.value}});setPreview(null);}}><option value="">Choose column</option>{(file.rows[0]??[]).map((h,i)=><option key={i} value={h.trim()}>{h}</option>)}</select></Field>)}</div><button className="btn" disabled={busy||!activeAccount||!activeInstrument} onClick={makePreview}>Preview import</button></>}
      {preview&&<><p>{preview.drafts.length} parsed rows · {preview.errors.length} errors</p><ul>{preview.errors.slice(0,30).map((e,i)=><li key={i}>{e}</li>)}</ul><div className="table-scroll"><table><thead><tr><th>Trade ID</th><th>Date</th><th>Kind</th><th>Units</th><th>Gross</th></tr></thead><tbody>{preview.drafts.slice(0,20).map(d=><tr key={d.externalId}><td>{d.externalId}</td><td>{d.date}</td><td>{d.kind}</td><td>{formatUnits(d.units)}</td><td><Money value={d.gross}/></td></tr>)}</tbody></table></div><button className="btn" disabled={busy||!!preview.errors.length||!preview.drafts.length} onClick={apply}>Apply all valid rows</button></>}
    </Card>
    <Card title="Positions and acquisition lots"><p className="muted">FIFO book cost including acquisition charges. Sold positions retain realised history. No market prices or tax liability calculated.</p><div className="table-scroll"><table><thead><tr><th>Account</th><th>Instrument</th><th>Units</th><th>Remaining cost</th><th>Realised P&amp;L</th><th>Dividends</th><th>Standalone fees</th></tr></thead><tbody>{ledger?.positions.map(p=><tr key={p.accountId+":"+p.instrumentId}><td>{accounts.get(p.accountId)}</td><td>{instruments.get(p.instrumentId)}</td><td>{formatUnits(p.units)}</td><td><Money value={p.cost}/></td><td><Money value={p.realised}/></td><td><Money value={p.dividends}/></td><td><Money value={p.fees}/></td></tr>)}</tbody></table></div>
    {ledger?.positions.filter(p=>p.lots.length).map(p=><details key={p.accountId+":"+p.instrumentId}><summary>{accounts.get(p.accountId)} · {instruments.get(p.instrumentId)} — open lots</summary><ul>{p.lots.map((l,i)=><li key={l.eventId+":"+i}>{l.acquired} · {formatUnits(l.units)} units · <Money value={l.cost}/></li>)}</ul></details>)}
    <details><summary>Disposal history ({ledger?.disposals.length??0})</summary><div className="table-scroll"><table><thead><tr><th>Acquired</th><th>Sold</th><th>Units</th><th>Cost</th><th>Net proceeds</th></tr></thead><tbody>{ledger?.disposals.map((d,i)=><tr key={d.eventId+":"+i}><td>{d.acquired}</td><td>{d.sold}</td><td>{formatUnits(d.units)}</td><td><Money value={d.cost}/></td><td><Money value={d.proceeds}/></td></tr>)}</tbody></table></div></details></Card>
    <Card title="Append-only event history"><Field label="Filter event history"><input value={filter} onChange={e=>setFilter(e.target.value)}/></Field><div className="table-scroll"><table><thead><tr><th>Date</th><th>Account / instrument</th><th>Kind</th><th>Trade ID</th><th>Units</th><th>Gross</th><th>Source</th><th>Correction</th></tr></thead><tbody>{[...data.events].sort((a,b)=>b.date.localeCompare(a.date)||b.sequence-a.sequence).filter(e=>[e.externalId,e.kind,accounts.get(e.accountId),instruments.get(e.instrumentId)].join(" ").toLowerCase().includes(filter.toLowerCase())).map(e=><tr key={e.id}><td>{e.date}</td><td>{accounts.get(e.accountId)} / {instruments.get(e.instrumentId)}</td><td>{e.kind}{e.targetAccountId?" → "+accounts.get(e.targetAccountId):""}{e.voidsId?" (correction)":""}</td><td>{e.externalId}</td><td>{formatUnits(e.units)}</td><td><Money value={e.gross}/></td><td>{e.source}</td><td>{e.kind!=="void"&&!data.events.some(v=>v.kind==="void"&&v.voidsId===e.id)&&<button className="btn secondary" disabled={busy} onClick={()=>void voidEvent(e.id)}>Void event</button>}</td></tr>)}</tbody></table></div></Card>
  </>;
}
