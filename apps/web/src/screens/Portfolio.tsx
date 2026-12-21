import { ExposureChart } from "../components/Charts";
import { useState, type FormEvent } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { formatUnits, parseUnits, parseRupeesString, isInvestmentDate } from "@wealth/domain";
import { portfolioAnalysis, reconcileHoldings, resolveWealthLinks } from "@wealth/engine";
import { Banner, Card, Field, Money, ShareBar } from "@wealth/ui";
import { db } from "../db";
import { recordState, assertInvestmentSelection } from "@wealth/data";
import { portfolioOverlapCandidates } from "../integrityReview";
import { today, wealthTables, assertWealthRange } from "../wealth";
import { portfolioData,priceRepo,observationRepo,linkRepo } from "../portfolio";
const str=(f:FormData,k:string)=>String(f.get(k)??"").trim();
const required=(f:FormData,k:string)=>{const v=str(f,k);if(!v)throw new Error(k+" is required.");return v;};
const dateOf=(f:FormData)=>{const d=required(f,"date");if(!isInvestmentDate(d)||d>today())throw new Error("Invalid or future date.");return d;};

export function Portfolio(){
 const data=useLiveQuery(portfolioData);
 const [date,setDate]=useState(()=>today());
 const [account,setAccount]=useState("");
 const [instrument,setInstrument]=useState("");
 const [busy,setBusy]=useState(false);
 const [msg,setMsg]=useState("");
 const [error,setError]=useState("");
 if(!data)return <p>Loading…</p>;
 const reviewedData=data;
 const selectedAccount=data.accounts.find(a=>a.id===account&&!a.deletedAt),selectedInstrument=data.instruments.find(i=>i.id===instrument&&!i.deletedAt);
 let p:ReturnType<typeof portfolioAnalysis>|null=null,problem="";
 try{p=portfolioAnalysis(data.events,data.prices,data.instruments,date);}catch(e){problem=(e as Error).message;}
 const reconciliation=isInvestmentDate(date)?reconcileHoldings(data.events,data.observations,date):[];
 const names=new Map(data.instruments.map(i=>[i.id,i.name]));
 const accounts=new Map(data.accounts.map(a=>[a.id,a.name]));
 async function run(fn:()=>Promise<void>,success:string){
  setBusy(true);setMsg("");setError("");
  try{await fn();setMsg(success);}catch(e){setError((e as Error).message);}finally{setBusy(false);}
 }
 async function price(e:FormEvent<HTMLFormElement>){
  e.preventDefault();const form=e.currentTarget,f=new FormData(form);
  await run(async()=>{const price=parseRupeesString(required(f,"price"));if(price===null||price<0)throw new Error("Nonnegative price required.");const d=dateOf(f),source=required(f,"source");if(!selectedInstrument)throw new Error("Select an active instrument.");
   await db.transaction("rw",wealthTables(db),async()=>{await assertInvestmentSelection(db,[],[selectedInstrument]);await priceRepo.create({instrumentId:instrument,date:d,price,source});await assertWealthRange();});form.reset();},"Price recorded.");
 }
 async function observe(e:FormEvent<HTMLFormElement>){
  e.preventDefault();const form=e.currentTarget,f=new FormData(form);
  await run(async()=>{const units=parseUnits(required(f,"units")),d=dateOf(f),source=required(f,"source");if(!selectedAccount||!selectedInstrument)throw new Error("Select active account and instrument.");
   await db.transaction("rw",[db.investmentAccounts,db.instruments,db.holdingObservations],async()=>{await assertInvestmentSelection(db,[selectedAccount],[selectedInstrument]);await observationRepo.create({accountId:account,instrumentId:instrument,date:d,units,source});});form.reset();},"Independent holding observation recorded.");
 }
 async function link(e:FormEvent<HTMLFormElement>){
  e.preventDefault();const f=new FormData(e.currentTarget);
  await run(async()=>{const assetId=required(f,"asset");const selected=reviewedData.assets.find(a=>a.id===assetId&&!a.deletedAt);if(!selected)throw new Error("Choose an active asset.");
   const others=portfolioOverlapCandidates(reviewedData.assets,new Set(reviewedData.links.filter(l=>!l.deletedAt).map(l=>l.assetId)),selected);
   const extra=others.length?" Other manual balances in this class may overlap: "+others.map(a=>a.name).join(", ")+". Confirm they represent separate money.":"";
   if(!window.confirm("Replace "+selected.name+" with the selected ledger position? Confirm this asset represents only that position. Manual valuation history is retained."+extra))throw new Error("Link cancelled.");
   const reviewed=recordState(reviewedData);
   await db.transaction("rw",wealthTables(db),async()=>{
    const current=await portfolioData();
    if(recordState(current)!==reviewed)throw new Error("Portfolio records changed since review. Review the link again.");
    const a=await db.assets.get(assetId),i=await db.instruments.get(instrument),ac=await db.investmentAccounts.get(account);
    if(!a||a.deletedAt||!i||i.deletedAt||!ac||ac.deletedAt)throw new Error("Choose active records.");
    if(a.classKey!==i.kind)throw new Error("Manual asset class must match instrument type.");
    const all=await db.portfolioLinks.toArray();
    if(all.some(l=>!l.deletedAt&&(l.assetId===assetId||(l.accountId===account&&l.instrumentId===instrument))))throw new Error("Asset or position already linked.");
    const existing=all.find(l=>l.assetId===assetId||l.accountId===account&&l.instrumentId===instrument);
    if(existing){if(existing.assetId!==assetId||existing.accountId!==account||existing.instrumentId!==instrument)throw new Error("Archived link reserved; restore the original mapping only.");await linkRepo.restore(existing.id,existing);}
    else await linkRepo.create({assetId,accountId:account,instrumentId:instrument});
    const asOf=today();
    const linked=resolveWealthLinks({...current,links:await db.portfolioLinks.toArray()},asOf,false);
    if(linked.links.find(entry=>entry.link.assetId===assetId)?.status!=="resolved")throw new Error("Record a position and price within the supported range first.");
    await assertWealthRange(db,asOf);
   });},"Manual asset linked. Dashboard uses ledger value instead of manual value.");
 }
 return <>
 <h2>Portfolio intelligence</h2><p className="muted">Manual observed prices; no live market feed. Returns describe recorded investment events, not your complete financial life.</p>
 {msg&&<p role="status">{msg}</p>}{(error||problem)&&<p role="alert">{error||problem}</p>}
 <div className="row"><Field label="Analysis date"><input type="date" max={today()} value={date} onChange={e=>setDate(e.target.value)}/></Field><Field label="Portfolio account"><select value={selectedAccount?.id??""} onChange={e=>setAccount(e.target.value)}><option value="">Select account</option>{data.accounts.filter(a=>!a.deletedAt).map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></Field><Field label="Portfolio instrument"><select value={selectedInstrument?.id??""} onChange={e=>setInstrument(e.target.value)}><option value="">Select instrument</option>{data.instruments.filter(i=>!i.deletedAt).map(i=><option key={i.id} value={i.id}>{i.name}</option>)}</select></Field></div>
 {p&&<>
 {(p.missing>0||p.stale>0)&&<Banner>{p.missing} open positions missing prices; {p.stale} prices older than 30 days. Priced subtotal is not full portfolio value.</Banner>}
 <div className="metric-grid"><Card title="Priced market value"><div className="big"><Money value={p.pricedValue}/></div></Card><Card title="Realised book gain"><div className="big"><Money value={p.realised}/></div></Card><Card title="Unrealised gain"><div className="big">{p.unrealised===null?"Incomplete":<Money value={p.unrealised}/>}</div></Card><Card title="Total gain incl. income"><div className="big">{p.totalGain===null?"Incomplete":<Money value={p.totalGain}/>}</div></Card></div>
 <Card title="Lifetime performance (household ledger)"><p>Dividends <Money value={p.dividends}/> · standalone fees <Money value={p.fees}/></p><p>XIRR: {p.irr?.rate!=null&&!p.irr.multipleSignChanges?(p.irr.rate*100).toFixed(2)+"%":"Unavailable / ambiguous"}</p><p className="muted">XIRR uses net dated purchases, sales, dividends, fees and terminal market value. Same-owner transfers cancel. Opening lots and stale prices suppress XIRR because historical flows or terminal values may be incomplete. Multiple sign changes are flagged, not presented as a reliable unique return. Not tax-adjusted.</p><details><summary>Calculation cash flows</summary><ul>{p.flows.map(f=><li key={f.date}>{f.date}: ₹{f.amount.toFixed(2)}</li>)}</ul></details></Card>
 <div className="detail-grid"><Card title="Instrument concentration (priced only)"><ExposureChart items={p.concentration.slice(0,10).map(x=>({name:names.get(x.key)??x.key,value:x.value}))}/>{p.concentration.map(x=><div key={x.key} className="allocation-row">{names.get(x.key)??x.key} · {(x.share*100).toFixed(1)}% · <Money value={x.value}/><ShareBar share={x.share}/></div>)}</Card><Card title="Instrument type exposure (priced only)">{p.exposure.map(x=><div key={x.key} className="allocation-row">{x.key} · {(x.share*100).toFixed(1)}%<ShareBar share={x.share}/></div>)}</Card></div>
 <Card title="Position analytics"><div className="table-scroll"><table><thead><tr><th>Account / instrument</th><th>Units</th><th>Cost</th><th>Price / date</th><th>Market value</th><th>Unrealised</th><th>Realised</th></tr></thead><tbody>{p.rows.map(x=><tr key={x.accountId+":"+x.instrumentId}><td>{accounts.get(x.accountId)} / {names.get(x.instrumentId)}</td><td>{formatUnits(x.units)}</td><td><Money value={x.cost}/></td><td>{x.price?<><Money value={x.price.price}/> · {x.price.date}{x.stale?" (stale)":""}<br/>{x.price.source}</>:"—"}</td><td>{x.value===null?"Unpriced":<Money value={x.value}/>}</td><td>{x.unrealised===null?"—":<Money value={x.unrealised}/>}</td><td><Money value={x.realised}/></td></tr>)}</tbody></table></div></Card>
 </>}
 <Card title="Record manual price"><form className="form-grid" onSubmit={price}><Field label="Price per unit (₹)"><input name="price" required inputMode="decimal"/></Field><Field label="Price date"><input name="date" type="date" max={today()} defaultValue={today()} required/></Field><Field label="Price source"><input name="source" required defaultValue="manual quote"/></Field><button className="btn" disabled={busy||!selectedInstrument}>Save price</button></form></Card>
 <Card title="Holding reconciliation"><p>Record independent closing units from a broker statement. Compare ledger units on that exact date, not today's holdings.</p><form className="form-grid" onSubmit={observe}><Field label="Reported units"><input name="units" required inputMode="decimal"/></Field><Field label="Statement date"><input name="date" type="date" max={today()} defaultValue={today()} required/></Field><Field label="Statement source"><input name="source" required/></Field><button className="btn" disabled={busy||!selectedAccount||!selectedInstrument}>Record statement balance</button></form><div className="table-scroll"><table><thead><tr><th>Account / instrument</th><th>Date / source</th><th>Reported</th><th>Calculated</th><th>Difference</th><th>Status</th></tr></thead><tbody>{reconciliation.map(x=><tr key={x.observation.id}><td>{accounts.get(x.observation.accountId)} / {names.get(x.observation.instrumentId)}</td><td>{x.observation.date} · {x.observation.source}</td><td>{formatUnits(x.observation.units)}</td><td>{x.calculated===null?"—":formatUnits(x.calculated)}</td><td>{x.difference===null?"—":(x.difference<0?"-":"")+formatUnits(Math.abs(x.difference))}</td><td>{x.error??(x.difference===0?"Matched":"Mismatch — review missing, duplicate or corporate-action events")}</td></tr>)}</tbody></table></div></Card>
 <Card title="Connect ledger to wealth dashboard"><p>Choose an existing matching manual asset. Only linked positions replace its valuation; unlinked ledger balances are not added. Check that no other manual asset represents the same holdings. Existing asset ownership and liquidity remain authoritative.</p><form onSubmit={link} className="row"><Field label="Manual asset"><select name="asset" required><option value="">Select asset</option>{data.assets.filter(a=>!a.deletedAt&&["equity","etf","mutual_fund"].includes(a.classKey)).map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></Field><button className="btn" disabled={busy||!selectedAccount||!selectedInstrument}>Link position</button></form><ul>{data.links.filter(l=>!l.deletedAt).map(l=><li key={l.id}>{data.assets.find(a=>a.id===l.assetId)?.name} ← {accounts.get(l.accountId)} / {names.get(l.instrumentId)} <button className="btn secondary" disabled={busy} onClick={()=>{if(window.confirm("Unlink and restore manual valuations?"))void run(()=>db.transaction("rw",wealthTables(db),async()=>{await linkRepo.remove(l.id,l);await assertWealthRange();}),"Link removed.");}}>Unlink</button></li>)}</ul></Card>
 </>;
}
