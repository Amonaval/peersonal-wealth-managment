import { Button, Drawer, Group, Alert } from "@mantine/core";
import { Plus } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { formatRupeesDecimal, parseRupeesString, type Asset, type Liability, type Liquidity, type LiabilityKind, type ValuationKind, type Paise } from "@wealth/domain";
import { Card, Field, Money } from "@wealth/ui";
import { db, repos } from "../db";
import { QuickBalancesButton } from "../components/QuickBalances";
import { today, wealthData, wealthTables, assertWealthRange } from "../wealth";
import { startingBalanceOverlaps } from "../integrityReview";
import { recordState } from "@wealth/data";

function amount(raw: FormDataEntryValue | null, required = true): Paise | null {
  if (!required && !String(raw ?? "").trim()) return null;
  const value = parseRupeesString(String(raw ?? ""));
  if (value === null || value < 0) throw new Error("Enter a non-negative amount with at most two decimal places.");
  return value;
}
function nameOf(f: FormData, key = "name") {
  const name = String(f.get(key) ?? "").trim();
  if (!name) throw new Error("Name/source cannot be blank.");
  return name;
}
function dateOf(f: FormData, key = "asOf") {
  const d = String(f.get(key) ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !Number.isFinite(Date.parse(d)) || new Date(d).toISOString().slice(0,10) !== d || d > today()) throw new Error("Enter a valid date no later than today.");
  return d;
}
const kinds: [LiabilityKind,string][] = [["home_loan","Home loan"],["vehicle_loan","Vehicle loan"],["personal_loan","Personal loan"],["credit_card","Credit card"],["education_loan","Education loan"],["other","Other"]];
const moneyInput = (v?: Paise | null) => v == null ? "" : formatRupeesDecimal(v);

export function Registry({onImport,createOnly,onCreateDone,onCreateBusy}:{onImport?:()=>void;createOnly?:"asset"|"liability";onCreateDone?:(saved:boolean)=>void;onCreateBusy?:(busy:boolean)=>void}={}) {
  const data = useLiveQuery(wealthData);
  const [assetOpen,setAssetOpen]=useState(createOnly==="asset");
  const [newClass,setNewClass]=useState("");
  const [separateBalance,setSeparateBalance]=useState<string|null>(null);
  const [liabilityOpen,setLiabilityOpen]=useState(createOnly==="liability");
  const [assetEdit, setAssetEdit] = useState<Asset | null>(null);
  const [liabilityEdit, setLiabilityEdit] = useState<Liability | null>(null);
  const [historyId, setHistoryId] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [archived, setArchived] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  useEffect(()=>{onCreateBusy?.(busy);return()=>onCreateBusy?.(false);},[busy,onCreateBusy]);
  if (!data) return <p>Loading…</p>;
  const classes = data.classes.filter(c => !c.deletedAt && c.countsTowardsNetWorth);
  const startingOverlaps = startingBalanceOverlaps(data.assets, data.classes, newClass || classes[0]?.key || "");
  const history = data.valuations.filter(v => v.assetId === historyId && !v.deletedAt).sort((a,b) => b.asOf.localeCompare(a.asOf) || b.updatedAt.localeCompare(a.updatedAt) || b.version-a.version || b.id.localeCompare(a.id));
  const historyLinked = data.portfolio.links.some(link=>link.assetId===historyId&&!link.deletedAt);
  const latest = (id:string) => data.valuations.filter(v => v.assetId === id && !v.deletedAt && v.asOf <= today()).sort((a,b) => b.asOf.localeCompare(a.asOf) || b.updatedAt.localeCompare(a.updatedAt) || b.version-a.version || b.id.localeCompare(a.id))[0];
  async function run(task: () => Promise<void>, success: string) {
    setBusy(true);setError("");setMsg("");
    try {await task();setMsg(success);}
    catch(e) {setError((e as Error).message);}
    finally {setBusy(false);}
  }
  async function saveAsset(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget; const f = new FormData(form);
    await run(async () => {
      const classKey = String(f.get("classKey"));
      const acquisitionDate = f.get("acquisitionDate") ? dateOf(f,"acquisitionDate") : null;
      const fields = {name:nameOf(f), classKey, liquidity:String(f.get("liquidity")) as Liquidity, acquisitionDate, acquisitionCost:amount(f.get("cost"),false), tags:String(f.get("tags")??"").split(",").map(t=>t.trim()).filter(Boolean), notes:String(f.get("notes")??"").trim() || null};
      await db.transaction("rw", wealthTables(db), async () => {
        const cls = await db.assetClasses.where("key").equals(classKey).first();
        if (!cls || cls.deletedAt || !cls.countsTowardsNetWorth) throw new Error("Choose an active investment asset class.");
        if (assetEdit) {
          const link = await db.portfolioLinks.where("assetId").equals(assetEdit.id).first();
          if (link && !link.deletedAt && classKey !== assetEdit.classKey) throw new Error("Unlink the portfolio position before changing the asset class.");
          await repos.assets.update(assetEdit.id, fields, assetEdit);
        }
        else {
          const overlaps = startingBalanceOverlaps(await db.assets.toArray(), await db.assetClasses.toArray(), classKey);
          if (overlaps.length && separateBalance !== recordState(overlaps)) {
            throw new Error("Review possible overlap with a starting balance before adding this asset. Nothing was saved.");
          }
          const v = amount(f.get("value"))!;
          const asOf = dateOf(f);
          const source = nameOf(f,"source");
          if (acquisitionDate && acquisitionDate > asOf) throw new Error("Valuation cannot precede acquisition.");
          const a = await repos.assets.create({...fields,currency:"INR"});
          await repos.valuations.create({assetId:a.id,value:v,asOf,kind:"manual",source});
        }
        await assertWealthRange();
      });
      setAssetEdit(null);setAssetOpen(false);form.reset();if(createOnly)onCreateDone?.(true);
    },assetEdit ? "Asset updated." : "Asset and valuation saved.");
  }
  async function saveLiability(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();const form=e.currentTarget;const f=new FormData(form);
    await run(async () => {
      const raw=String(f.get("rate")??"");
      const rate=raw.trim() ? Number(raw) : null;
      if(rate !== null && (!Number.isFinite(rate) || rate < 0 || rate > 100)) throw new Error("Interest rate must be between 0 and 100.");
      const fields={name:nameOf(f),kind:String(f.get("kind")) as LiabilityKind,outstanding:amount(f.get("outstanding"))!,asOf:dateOf(f),annualRatePct:rate,source:nameOf(f,"source"),notes:String(f.get("notes")??"").trim()||null};
      await db.transaction("rw", wealthTables(db), async () => {
        if(liabilityEdit) await repos.liabilities.update(liabilityEdit.id,fields,liabilityEdit);
        else await repos.liabilities.create(fields);
        await assertWealthRange();
      });
      setLiabilityEdit(null);setLiabilityOpen(false);form.reset();if(createOnly)onCreateDone?.(true);
    },"Liability saved.");
  }
  async function addValuation(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();const form=e.currentTarget;const f=new FormData(form);
    await run(async()=>{
      const value=amount(f.get("value"))!, asOf=dateOf(f), source=nameOf(f,"source"), kind=String(f.get("kind")) as ValuationKind;
      await db.transaction("rw",wealthTables(db),async()=>{
        const a=await db.assets.get(historyId);
        if(!a || a.deletedAt) throw new Error("Restore the asset before recording a valuation.");
        const link=await db.portfolioLinks.where("assetId").equals(a.id).first();
        if(link&&!link.deletedAt)throw new Error("Update this linked holding in Portfolio intelligence.");
        if(a.acquisitionDate && asOf<a.acquisitionDate) throw new Error("Valuation cannot precede acquisition.");
        await repos.valuations.create({assetId:historyId,value,asOf,source,kind});
        await assertWealthRange();
      });form.reset();
    },"Valuation recorded; earlier values are retained.");
  }
  async function addClass(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();const form=e.currentTarget;const f=new FormData(form);
    await run(async()=>{
      const name=nameOf(f), key="custom_"+name.toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"");
      if(key==="custom_") throw new Error("Include letters or numbers in the category name.");
      await repos.assetClasses.create({key,name,builtIn:false,valuationMethod:"manual",countsTowardsNetWorth:true});form.reset();
    },"Custom category created.");
  }
  const assetDrawer=<Drawer opened={assetOpen} onClose={()=>{if(!busy){setAssetOpen(false);setAssetEdit(null);if(createOnly)onCreateDone?.(false);}}} position="right" size="lg" title={assetEdit?"Edit asset":"Add asset"}><p className="muted">Record the asset details and its dated valuation.</p>{error&&<Alert color="red" mb="md">{error}</Alert>}
      <form key={assetEdit?.id ?? "new"} aria-label={assetEdit ? "Edit asset" : "Add asset"} onSubmit={saveAsset}>
        <div className="form-grid">
          <Field label="Name"><input required name="name" aria-label="Asset name" defaultValue={assetEdit?.name}/></Field>
          <Field label="Class"><select name="classKey" aria-label="Asset class" defaultValue={assetEdit?.classKey||newClass||classes[0]?.key||""} onChange={e=>{setNewClass(e.currentTarget.value);setSeparateBalance(null);}}>{classes.map(c=><option key={c.key} value={c.key}>{c.name}</option>)}</select></Field>
          <Field label="Liquidity"><select name="liquidity" defaultValue={assetEdit?.liquidity ?? "liquid"}><option value="liquid">Liquid</option><option value="semi_liquid">Semi-liquid</option><option value="illiquid">Illiquid</option></select></Field>
          <Field label="Acquired on (optional)"><input name="acquisitionDate" type="date" max={today()} defaultValue={assetEdit?.acquisitionDate ?? ""}/></Field>
          <Field label="Acquisition cost (₹, optional)"><input name="cost" inputMode="decimal" defaultValue={moneyInput(assetEdit?.acquisitionCost)}/></Field>
          <Field label="Tags (comma-separated)"><input name="tags" defaultValue={assetEdit?.tags.join(", ")}/></Field><p className="muted">For a manually entered total that combines several accounts, add the tag aggregate-balance. Future additions in its category will prompt an overlap review.</p>
          <Field label="Notes"><input name="notes" defaultValue={assetEdit?.notes ?? ""}/></Field>
          {!assetEdit && <><Field label="Current value (₹)"><input required name="value" inputMode="decimal" aria-label="Current value"/></Field><Field label="Valued on"><input required name="asOf" type="date" max={today()} defaultValue={today()} aria-label="Valuation date"/></Field><Field label="Source"><input required name="source" defaultValue="user"/></Field></>}
        </div>
        {!assetEdit&&startingOverlaps.length>0&&<Alert color="yellow" title="Review possible overlap" my="sm"><p>An aggregate balance may already include this asset: {startingOverlaps.map(a=>a.name).join(", ")}. If it does, close this form and use Update balances → Split starting balance (when eligible), or review the original amount. Nothing is deducted automatically.</p><label><input type="checkbox" checked={separateBalance===recordState(startingOverlaps)} onChange={e=>setSeparateBalance(e.currentTarget.checked?recordState(startingOverlaps):null)}/> This is separate money, not included in the starting balances</label></Alert>}
        <div className="form-actions"><button disabled={busy} className="btn" type="submit">{assetEdit ? "Save asset" : "Add asset"}</button>{assetEdit && <button type="button" className="btn secondary" onClick={()=>{setAssetEdit(null);setAssetOpen(false);}}>Cancel edit</button>}</div>
      </form>
    </Drawer>;
  const liabilityDrawer=<Drawer opened={liabilityOpen} onClose={()=>{if(!busy){setLiabilityOpen(false);setLiabilityEdit(null);if(createOnly)onCreateDone?.(false);}}} position="right" size="lg" title={liabilityEdit?"Edit liability":"Add liability"}>{error&&<Alert color="red" mb="md">{error}</Alert>}
      <form key={liabilityEdit?.id??"new"} aria-label={liabilityEdit?"Edit liability":"Add liability"} onSubmit={saveLiability}>
        <div className="form-grid"><Field label="Name"><input name="name" required aria-label="Liability name" defaultValue={liabilityEdit?.name}/></Field><Field label="Type"><select name="kind" defaultValue={liabilityEdit?.kind??"other"}>{kinds.map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></Field><Field label="Outstanding (₹)"><input name="outstanding" required inputMode="decimal" aria-label="Outstanding amount" defaultValue={moneyInput(liabilityEdit?.outstanding)}/></Field><Field label="As of"><input name="asOf" required type="date" max={today()} aria-label="Liability date" defaultValue={liabilityEdit?.asOf??today()}/></Field><Field label="Annual interest (%)"><input name="rate" type="number" min="0" max="100" step="any" defaultValue={liabilityEdit?.annualRatePct??""}/></Field><Field label="Source"><input name="source" required defaultValue={liabilityEdit?.source??"user"}/></Field><Field label="Notes"><input name="notes" defaultValue={liabilityEdit?.notes??""}/></Field></div>
        <div className="form-actions"><button className="btn" disabled={busy}>{liabilityEdit?"Save liability":"Add liability"}</button>{liabilityEdit && <button type="button" className="btn secondary" onClick={()=>{setLiabilityEdit(null);setLiabilityOpen(false);}}>Cancel edit</button>}</div>
      </form>
    </Drawer>;
  if(createOnly)return createOnly==="asset"?assetDrawer:liabilityDrawer;
  return <>
    <Group justify="space-between" mb="sm"><h2>Assets &amp; liabilities</h2><Group gap="xs"><QuickBalancesButton variant="light"/>{onImport&&<Button variant="subtle" onClick={onImport}>Import Excel</Button>}<Button variant="default" onClick={()=>{setLiabilityEdit(null);setError("");setLiabilityOpen(true);}}>Add liability</Button><Button leftSection={<Plus size={16}/>} onClick={()=>{setAssetEdit(null);setNewClass(classes[0]?.key??"");setSeparateBalance(null);setError("");setAssetOpen(true);}}>Add asset</Button></Group></Group>
    <p className="muted">Use positive balances. Updating a valuation records a new dated observation; it does not erase history.</p>
    {msg && <p role="status">{msg}</p>}{error && <p role="alert" style={{color:"var(--danger)"}}>{error}</p>}
    {assetDrawer}
    <Card title="Asset registry">
      <div className="row"><Field label="Search assets"><input value={search} onChange={e=>setSearch(e.target.value)} /></Field><Field label="Filter class"><select value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>{classes.map(c=><option key={c.key} value={c.key}>{c.name}</option>)}</select></Field><label><input type="checkbox" checked={archived} onChange={e=>setArchived(e.target.checked)}/> Show archived</label></div>
      <div className="table-scroll"><table><thead><tr><th>Name</th><th>Class</th><th>Value</th><th>As of</th><th>Actions</th></tr></thead><tbody>
        {data.assets.filter(a=>(archived || !a.deletedAt) && (!category || a.classKey===category) && (a.name+" "+a.tags.join(" ")).toLowerCase().includes(search.toLowerCase())).sort((a,b)=>a.name.localeCompare(b.name)).map(a=>{
          const linked=data.portfolio.links.some(l=>!l.deletedAt&&l.assetId===a.id);
          const v=latest(a.id);
          return <tr key={a.id}><td>{a.name}{a.deletedAt ? " (archived)" : ""}</td><td>{data.classes.find(c=>c.key===a.classKey)?.name ?? a.classKey}</td><td>{linked ? "Ledger linked" : v ? <Money value={v.value}/> : "Unvalued"}</td><td>{linked ? "See Portfolio intelligence" : v ? v.asOf+" ("+v.kind+")" : "—"}</td><td><div className="form-actions">{!a.deletedAt&&!linked&&<QuickBalancesButton label={"Update balance for "+a.name} singleKey={"asset:"+a.id} variant="subtle"/>}{!a.deletedAt && <button className="btn secondary" disabled={busy} onClick={()=>{setAssetEdit(a);setError("");setAssetOpen(true);}} aria-label={"Edit "+a.name}>Edit</button>}<button className="btn secondary" onClick={()=>setHistoryId(a.id)} aria-label={"Valuations for "+a.name}>Valuations</button><button disabled={busy} className="btn secondary" onClick={()=>void run(async()=>{await db.transaction("rw", wealthTables(db), async()=>{if(a.deletedAt){await repos.assets.restore(a.id,a);await assertWealthRange();}else await repos.assets.remove(a.id,a);});if(assetEdit?.id===a.id)setAssetEdit(null);},a.deletedAt?"Asset restored.":"Asset archived; history retained.")} aria-label={(a.deletedAt?"Restore ":"Archive ")+a.name}>{a.deletedAt?"Restore":"Archive"}</button></div></td></tr>;
        })}
      </tbody></table></div>
      {data.assets.length===0 && <p className="muted">No assets yet.</p>}
    </Card>
    <Drawer opened={!!historyId} onClose={()=>{if(!busy)setHistoryId("");}} position="right" size="xl" title={"Valuation history — "+(data.assets.find(a=>a.id===historyId)?.name??"Asset")}>{error&&<Alert color="red" mb="md">{error}</Alert>}
      {historyLinked?<p className="muted">The investment ledger supplies this asset’s counted value. Update its price in Portfolio intelligence. Earlier manual values are retained here.</p>:data.assets.some(a=>a.id===historyId && !a.deletedAt) && <form key={historyId} onSubmit={addValuation} aria-label="Record valuation" className="form-grid"><Field label="Value (₹)"><input name="value" required inputMode="decimal"/></Field><Field label="Date"><input name="asOf" type="date" required max={today()} defaultValue={today()}/></Field><Field label="Kind"><select name="kind"><option value="manual">Manual</option><option value="estimated">Estimated</option><option value="market">Observed market price</option></select></Field><Field label="Source"><input name="source" required defaultValue="user"/></Field><button className="btn" disabled={busy}>Record valuation</button></form>}
      <div className="table-scroll"><table><thead><tr><th>Date</th><th>Value</th><th>Kind</th><th>Source</th></tr></thead><tbody>{history.map(v=><tr key={v.id}><td>{v.asOf}</td><td><Money value={v.value}/></td><td>{v.kind}</td><td>{v.source}</td></tr>)}</tbody></table></div><button className="btn secondary" onClick={()=>setHistoryId("")}>Close history</button>
    </Drawer>
    <Card title="Custom categories"><form className="row" onSubmit={addClass}><Field label="Category name"><input name="name" required/></Field><button className="btn" disabled={busy}>Add category</button></form></Card>
    {liabilityDrawer}
    <Card title="Liabilities"><div className="table-scroll"><table><thead><tr><th>Name</th><th>Type</th><th>Outstanding</th><th>As of</th><th>Actions</th></tr></thead><tbody>{data.liabilities.filter(l=>archived||!l.deletedAt).map(l=><tr key={l.id}><td>{l.name}{l.deletedAt?" (archived)":""}</td><td>{kinds.find(([k])=>k===l.kind)?.[1]}</td><td><Money value={l.outstanding}/></td><td>{l.asOf}</td><td><div className="form-actions">{!l.deletedAt&&<QuickBalancesButton label={"Update balance for "+l.name} singleKey={"liability:"+l.id} variant="subtle"/>}{!l.deletedAt && <button className="btn secondary" disabled={busy} onClick={()=>{setLiabilityEdit(l);setError("");setLiabilityOpen(true);}} aria-label={"Edit "+l.name}>Edit</button>}<button className="btn secondary" disabled={busy} onClick={()=>void run(async()=>{await db.transaction("rw", wealthTables(db), async()=>{if(l.deletedAt){await repos.liabilities.restore(l.id,l);await assertWealthRange();}else await repos.liabilities.remove(l.id,l);});if(liabilityEdit?.id===l.id)setLiabilityEdit(null);},l.deletedAt?"Liability restored.":"Liability archived.")} aria-label={(l.deletedAt?"Restore ":"Archive ")+l.name}>{l.deletedAt?"Restore":"Archive"}</button></div></td></tr>)}</tbody></table></div>
    </Card>
  </>;
}
