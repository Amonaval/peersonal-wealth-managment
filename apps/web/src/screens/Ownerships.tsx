import { useState, type FormEvent } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Button, Group, Modal, Stack, TextInput, Select, Alert } from "@mantine/core";
import { editProfile, archiveProfile, restoreProfile, requireActiveProfile, recordState } from "@wealth/data";
import { Card, Field } from "@wealth/ui";
import type { Profile } from "@wealth/domain";
import { db, repos } from "../db";
import { wealthData } from "../wealth";

type Subject = {id:string;type:"asset"|"liability";name:string};
export function Ownerships() {
  const data=useLiveQuery(wealthData);
  const archived=useLiveQuery(()=>db.profiles.filter(p=>!!p.deletedAt).toArray());
  const [showArchived,setShowArchived]=useState(false);
  const [edit,setEdit]=useState<Profile|null>(null);
  const [archive,setArchive]=useState<Profile|null>(null);
  const [profileName,setProfileName]=useState("");
  const [relation,setRelation]=useState<Profile["relation"]>("other");
  const [profileError,setProfileError]=useState("");
  const [profileMessage,setProfileMessage]=useState("");
  const [selected,setSelected]=useState("");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  if(!data)return <p>Loading…</p>;
  const subjects:Subject[]=[...data.assets.filter(a=>!a.deletedAt).map(a=>({id:a.id,type:"asset" as const,name:a.name})),...data.liabilities.filter(a=>!a.deletedAt).map(a=>({id:a.id,type:"liability" as const,name:a.name}))];
  const key=(s:Subject)=>s.type+":"+s.id;
  const subject=subjects.find(s=>key(s)===selected);
  const rows=data.ownerships.filter(o=>!o.deletedAt && o.subjectId===subject?.id && o.subjectType===subject?.type);
  async function addProfile(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const form=e.currentTarget;const f=new FormData(form);setBusy(true);setMessage("");
    try{const name=String(f.get("name")).trim();if(!name)throw new Error("Name required.");await repos.profiles.create({name,relation:String(f.get("relation")) as Profile["relation"]});form.reset();setProfileMessage("Profile added.");setProfileError("");}catch(e){setProfileError((e as Error).message);setProfileMessage("");}finally{setBusy(false);}
  }
  function beginEdit(p:Profile){setMessage("");setProfileError("");setProfileMessage("");setEdit(p);setProfileName(p.name);setRelation(p.relation);}
  function beginArchive(p:Profile){setMessage("");setProfileError("");setProfileMessage("");setArchive(p);}
  async function profileAction(action:()=>Promise<unknown>,success:string){
    setBusy(true);setMessage("");setProfileError("");setProfileMessage("");
    try{await action();setEdit(null);setArchive(null);setProfileMessage(success);}catch(e){setProfileError((e as Error).message);}finally{setBusy(false);}
  }
  const relations=[{value:"spouse",label:"Spouse"},{value:"child",label:"Child"},{value:"parent",label:"Parent"},{value:"other",label:"Other"}];
  async function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setProfileMessage("");if(!subject || !data)return;const f=new FormData(e.currentTarget);setBusy(true);
    try{
      const profiles=data.profiles;
      const bps=(v:FormDataEntryValue|null)=>{const raw=String(v??"");if(!/^\d{1,3}(\.\d{1,2})?$/.test(raw))throw new Error("Enter percentages with up to two decimal places.");const n=Math.round(Number(raw)*100);if(n<0||n>10000)throw new Error("Percentages must be 0–100.");return n;};
      const next=profiles.map(p=>({profileId:p.id,subjectType:subject.type,subjectId:subject.id,legalBps:bps(f.get(p.id+":legal")),economicBps:bps(f.get(p.id+":economic")),taxBps:bps(f.get(p.id+":tax"))}));
      for(const field of ["legalBps","economicBps","taxBps"] as const)if(next.reduce((s,x)=>s+x[field],0)!==10000)throw new Error("Each of legal, economic and tax shares must total exactly 100%.");
      await db.transaction("rw",[db.ownerships,db.assets,db.liabilities,db.profiles],async()=>{
        const current=await (subject.type==="asset"?db.assets.get(subject.id):db.liabilities.get(subject.id));
        if(!current || current.deletedAt)throw new Error("Selected record is no longer active.");
        const active=(await db.ownerships.where("[subjectType+subjectId]").equals([subject.type,subject.id]).toArray()).filter(o=>!o.deletedAt);
        if(active.length!==rows.length || active.some(a=>!rows.some(o=>o.id===a.id&&recordState(o)===recordState(a))))throw new Error("Ownership changed in another view; review again.");
        for(const n of next)await requireActiveProfile(db,n.profileId);
        for(const a of active)await repos.ownerships.remove(a.id,a);
        for(const n of next)if(n.legalBps||n.economicBps||n.taxBps)await repos.ownerships.create(n);
      });
      setMessage("Ownership recorded. Household totals still count each asset only once.");
    }catch(e){setMessage((e as Error).message);}finally{setBusy(false);}
  }
  return <><Card title="Local ownership profiles"><p className="muted">Profiles describe ownership, not separate workspaces or access permissions. Everyone using this browser profile can access its data.</p>
    <Stack gap="xs">{data.profiles.map(p=><Group key={p.id} justify="space-between" wrap="wrap" className="profile-record"><span>{p.name} ({p.relation})</span><Group gap="xs"><Button size="compact-sm" variant="subtle" aria-label={"Edit "+p.name} onClick={()=>beginEdit(p)} disabled={busy}>Edit</Button>{p.relation!=="self"&&<Button size="compact-sm" variant="subtle" color="red" aria-label={"Archive "+p.name} onClick={()=>beginArchive(p)} disabled={busy}>Archive</Button>}</Group></Group>)}</Stack>
    <form className="row" onSubmit={addProfile}><Field label="Profile name"><input name="name" required/></Field><Field label="Relationship"><select name="relation">{relations.map(r=><option key={r.value} value={r.value}>{r.label}</option>)}</select></Field><button className="btn" disabled={busy}>Add profile</button></form>
    {!!archived?.length&&<Button variant="subtle" size="sm" aria-expanded={showArchived} onClick={()=>setShowArchived(v=>!v)}>{showArchived?"Hide archived profiles":"Show archived profiles ("+archived.length+")"}</Button>}
    {showArchived&&archived?.map(p=><Group key={p.id} justify="space-between" className="profile-record"><span>{p.name} ({p.relation}) · Archived</span><Button variant="subtle" size="compact-sm" disabled={busy} aria-label={"Restore "+p.name} onClick={()=>void profileAction(()=>restoreProfile(db,p),"Profile restored.")}>Restore</Button></Group>)}
    {profileMessage&&<p role="status">{profileMessage}</p>}{profileError&&!edit&&!archive&&<Alert color="red" role="alert">{profileError}</Alert>}
    <Modal opened={!!edit} onClose={()=>{if(!busy){setEdit(null);setProfileError("");}}} title="Edit profile" closeOnClickOutside={!busy} closeOnEscape={!busy}>
      {edit&&<form onSubmit={e=>{e.preventDefault();void profileAction(()=>editProfile(db,edit,profileName,relation),"Profile updated.");}}><Stack>
        <TextInput label="Profile name" value={profileName} onChange={e=>setProfileName(e.currentTarget.value)} required/>
        {edit.relation==="self"?<p className="muted">The self profile can be renamed but its relationship cannot change.</p>:<Select label="Relationship" value={relation} data={relations} allowDeselect={false} onChange={v=>{if(v)setRelation(v as Profile["relation"]);}}/>}
        {profileError&&<Alert color="red" role="alert">{profileError}</Alert>}
        <Group justify="flex-end"><Button variant="default" disabled={busy} onClick={()=>{setEdit(null);setProfileError("");}}>Cancel</Button><Button type="submit" loading={busy}>Save changes</Button></Group>
      </Stack></form>}
    </Modal>
    <Modal opened={!!archive} onClose={()=>{if(!busy){setArchive(null);setProfileError("");}}} title="Archive profile" closeOnClickOutside={!busy} closeOnEscape={!busy}>
      {archive&&<Stack><p>Archive {archive.name}? The profile will no longer appear in active owner selections. Historical records stay unchanged, and you can restore it later. A profile still referenced by ownership or investment accounts cannot be archived.</p>
      {profileError&&<Alert color="red" role="alert">{profileError}</Alert>}
      <Group justify="flex-end"><Button variant="default" disabled={busy} onClick={()=>{setArchive(null);setProfileError("");}}>Cancel</Button><Button color="red" loading={busy} onClick={()=>void profileAction(()=>archiveProfile(db,archive),"Profile archived.")}>Archive profile</Button></Group></Stack>}
    </Modal>
    </Card>
    <Card title="Assign ownership"><p>Legal title, economic benefit and tax attribution are separate. Use the actual ownership arrangement; no tax determination is made.</p><Field label="Select asset or liability"><select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choose a record</option>{subjects.map(s=><option key={key(s)} value={key(s)}>{s.name} ({s.type})</option>)}</select></Field>
    {subject && <form key={selected+":"+rows.map(r=>r.id+":"+r.version).join(",")+":"+data.profiles.map(p=>p.id).join(",")} onSubmit={save}><div className="table-scroll"><table><thead><tr><th>Profile</th><th>Legal %</th><th>Economic %</th><th>Tax %</th></tr></thead><tbody>{data.profiles.map((p,i)=>{
      const existing=rows.find(r=>r.profileId===p.id);
      return <tr key={p.id}><td>{p.name}</td>{(["legal","economic","tax"] as const).map(role=><td key={role}><input type="number" min="0" max="100" step="0.01" required aria-label={p.name+" "+role+" share"} name={p.id+":"+role} defaultValue={existing?existing[role==="legal"?"legalBps":role==="economic"?"economicBps":"taxBps"]/100:rows.length===0&&i===0?100:0} /></td>)}</tr>;
    })}</tbody></table></div><button className="btn" disabled={busy}>Save ownership</button></form>}{message && <p role="status">{message}</p>}</Card></>;
}
