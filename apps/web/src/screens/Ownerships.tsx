import { useState, type FormEvent } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Card, Field } from "@wealth/ui";
import type { Profile } from "@wealth/domain";
import { db, repos } from "../db";
import { wealthData } from "../wealth";

type Subject = {id:string;type:"asset"|"liability";name:string};
export function Ownerships() {
  const data=useLiveQuery(wealthData);
  const [selected,setSelected]=useState("");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  if(!data)return <p>Loading…</p>;
  const subjects:Subject[]=[...data.assets.filter(a=>!a.deletedAt).map(a=>({id:a.id,type:"asset" as const,name:a.name})),...data.liabilities.filter(a=>!a.deletedAt).map(a=>({id:a.id,type:"liability" as const,name:a.name}))];
  const key=(s:Subject)=>s.type+":"+s.id;
  const subject=subjects.find(s=>key(s)===selected);
  const rows=data.ownerships.filter(o=>!o.deletedAt && o.subjectId===subject?.id && o.subjectType===subject?.type);
  async function addProfile(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const form=e.currentTarget;const f=new FormData(form);setBusy(true);
    try{const name=String(f.get("name")).trim();if(!name)throw new Error("Name required.");await repos.profiles.create({name,relation:String(f.get("relation")) as Profile["relation"]});form.reset();setMessage("Profile added.");}catch(e){setMessage((e as Error).message);}finally{setBusy(false);}
  }
  async function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(!subject || !data)return;const f=new FormData(e.currentTarget);setBusy(true);
    try{
      const profiles=data.profiles;
      const bps=(v:FormDataEntryValue|null)=>{const raw=String(v??"");if(!/^\d{1,3}(\.\d{1,2})?$/.test(raw))throw new Error("Enter percentages with up to two decimal places.");const n=Math.round(Number(raw)*100);if(n<0||n>10000)throw new Error("Percentages must be 0–100.");return n;};
      const next=profiles.map(p=>({profileId:p.id,subjectType:subject.type,subjectId:subject.id,legalBps:bps(f.get(p.id+":legal")),economicBps:bps(f.get(p.id+":economic")),taxBps:bps(f.get(p.id+":tax"))}));
      for(const field of ["legalBps","economicBps","taxBps"] as const)if(next.reduce((s,x)=>s+x[field],0)!==10000)throw new Error("Each of legal, economic and tax shares must total exactly 100%.");
      await db.transaction("rw",[db.ownerships,db.assets,db.liabilities,db.profiles],async()=>{
        const current=await (subject.type==="asset"?db.assets.get(subject.id):db.liabilities.get(subject.id));
        if(!current || current.deletedAt)throw new Error("Selected record is no longer active.");
        const active=(await db.ownerships.where("[subjectType+subjectId]").equals([subject.type,subject.id]).toArray()).filter(o=>!o.deletedAt);
        if(active.length!==rows.length || active.some(a=>!rows.some(o=>o.id===a.id&&o.version===a.version)))throw new Error("Ownership changed in another view; review again.");
        for(const a of active)await repos.ownerships.remove(a.id);
        for(const n of next)if(n.legalBps||n.economicBps||n.taxBps)await repos.ownerships.create(n);
      });
      setMessage("Ownership recorded. Household totals still count each asset only once.");
    }catch(e){setMessage((e as Error).message);}finally{setBusy(false);}
  }
  return <><Card title="Local ownership profiles"><p className="muted">Profiles describe ownership, not separate accounts or access permissions. Everyone using this browser profile can access its data.</p><ul>{data.profiles.map(p=><li key={p.id}>{p.name} ({p.relation})</li>)}</ul><form className="row" onSubmit={addProfile}><Field label="Profile name"><input name="name" required/></Field><Field label="Relationship"><select name="relation"><option value="spouse">Spouse</option><option value="child">Child</option><option value="parent">Parent</option><option value="other">Other</option></select></Field><button className="btn" disabled={busy}>Add profile</button></form></Card>
    <Card title="Assign ownership"><p>Legal title, economic benefit and tax attribution are separate. Use the actual ownership arrangement; no tax determination is made.</p><Field label="Select asset or liability"><select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choose a record</option>{subjects.map(s=><option key={key(s)} value={key(s)}>{s.name} ({s.type})</option>)}</select></Field>
    {subject && <form key={selected+":"+rows.map(r=>r.id+":"+r.version).join(",")+":"+data.profiles.map(p=>p.id).join(",")} onSubmit={save}><div className="table-scroll"><table><thead><tr><th>Profile</th><th>Legal %</th><th>Economic %</th><th>Tax %</th></tr></thead><tbody>{data.profiles.map((p,i)=>{
      const existing=rows.find(r=>r.profileId===p.id);
      return <tr key={p.id}><td>{p.name}</td>{(["legal","economic","tax"] as const).map(role=><td key={role}><input type="number" min="0" max="100" step="0.01" required aria-label={p.name+" "+role+" share"} name={p.id+":"+role} defaultValue={existing?existing[role==="legal"?"legalBps":role==="economic"?"economicBps":"taxBps"]/100:rows.length===0&&i===0?100:0} /></td>)}</tr>;
    })}</tbody></table></div><button className="btn" disabled={busy}>Save ownership</button></form>}{message && <p role="status">{message}</p>}</Card></>;
}
