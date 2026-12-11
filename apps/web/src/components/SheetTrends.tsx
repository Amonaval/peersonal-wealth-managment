import { useMemo,useState } from "react";
import { Button,Group,Modal,MultiSelect,Paper,SegmentedControl,Select,Stack,Text,Title } from "@mantine/core";
import { formatInr,paise } from "@wealth/domain";
import { Chart } from "./Charts";
import type { GridRow } from "./SheetGrid";
type Props={rows:GridRow[];fields:{key:string;label:string}[];onMonth:(month:string)=>void};
export function SheetTrends({rows,fields,onMonth}:Props){
 const [opened,setOpened]=useState(false),[expanded,setExpanded]=useState(false),[chosen,setChosen]=useState(["total:net"]),[mode,setMode]=useState("value"),[range,setRange]=useState("12");
 const choices=fields.filter(f=>f.key!=="total:change"&&f.key!=="total:surplus");
 const selected=choices.filter(f=>chosen.includes(f.key));
 const timeline=useMemo(()=>{
  const sorted=[...rows].sort((a,b)=>a.id.localeCompare(b.id));
  if(!sorted.length)return [];
  const end=sorted.at(-1)!.id,start=sorted[0]!.id;
  const from=new Date(end+"-01T00:00:00Z");
  from.setUTCMonth(from.getUTCMonth()-(range==="all"?119:Number(range)-1));
  const first=from.toISOString().slice(0,7)>start?from.toISOString().slice(0,7):start;
  const d=new Date(first+"-01T00:00:00Z"),out:string[]=[];
  while(d.toISOString().slice(0,7)<=end&&out.length<120){out.push(d.toISOString().slice(0,7));d.setUTCMonth(d.getUTCMonth()+1);}
  return out;
 },[rows,range]);
 const byMonth=new Map(rows.map(r=>[r.id,r]));
 const lines=selected.map(f=>{
  const raw=timeline.map(month=>byMonth.get(month)?.cells.find(c=>c.key===f.key)?.value??null);
  const baseline=raw.find(v=>v!==null);
  return {id:f.key,name:f.label,type:"line",showSymbol:true,connectNulls:false,lineStyle:{width:2.5},data:raw.map((v,i)=>({id:timeline[i],value:v===null?null:mode==="relative"?baseline!=null&&baseline>0?(v-baseline)/baseline*100:null:v}))};
 });
 const enough=lines.some(l=>l.data.filter(d=>d.value!==null).length>=2);
 const fmt=(v:unknown)=>typeof v!=="number"||!Number.isFinite(v)?"Not recorded":mode==="relative"?v.toFixed(2)+"%":Number.isSafeInteger(v)?formatInr(paise(v)):"Unavailable";
 function axisLabel(v:number){const r=v/100;return mode==="relative"?v+"%":Math.abs(r)>=1e7?(r/1e7).toFixed(1)+" Cr":Math.abs(r)>=1e5?(r/1e5).toFixed(1)+" L":String(r);}
 function body(height:number){return <Stack gap="sm">
 <MultiSelect label="Compare balances" searchable maxValues={8} data={choices.map(f=>({value:f.key,label:f.label}))} value={selected.map(f=>f.key)} onChange={setChosen} placeholder="Choose up to 8 series"/>
 <Group align="end"><SegmentedControl aria-label="Trend units" value={mode} onChange={setMode} data={[{label:"Balance",value:"value"},{label:"Relative change",value:"relative"}]}/><Select label="Period" value={range} allowDeselect={false} onChange={v=>setRange(v??"12")} data={[{value:"6",label:"6 months"},{value:"12",label:"12 months"},{value:"36",label:"3 years"},{value:"all",label:"Up to 10 years"}]}/></Group>
 {!enough?<Text size="sm" c="dimmed">Select a series with at least two known monthly values. Relative change requires a positive first recorded balance.</Text>:<Chart label="Monthly wealth book balance trends" height={height} onItemClick={month=>{setExpanded(false);onMonth(month);}} option={{grid:{left:16,right:16,top:48,bottom:28,containLabel:true},legend:{type:"scroll",top:0},tooltip:{trigger:"axis",valueFormatter:fmt},xAxis:{type:"category",data:timeline,axisLabel:{hideOverlap:true}},yAxis:{type:"value",axisLabel:{formatter:axisLabel}},series:lines}}/>}
 <Text size="xs" c="dimmed">Same values as the sheet, including unsaved drafts. Missing months remain gaps. Periods can have different coverage; compare recorded values with care. Relative balance change includes deposits, withdrawals and corrections; it is not investment return.</Text>
 <Group gap="xs"><Text size="xs">Jump to month</Text><Select aria-label="Jump to sheet month" placeholder="Select month" data={rows.map(r=>({value:r.id,label:r.id}))} onChange={v=>{if(v){setExpanded(false);onMonth(v);}}}/></Group>
 </Stack>;}
 return <Paper withBorder p="md" radius="lg"><Stack gap="sm"><Group justify="space-between"><Title order={3} size="h5">Explore trends</Title><Group gap="xs"><Button variant="subtle" aria-expanded={opened} onClick={()=>setOpened(v=>!v)}>{opened?"Hide chart":"Show chart"}</Button>{opened&&<Button variant="default" onClick={()=>setExpanded(true)}>Expand chart</Button>}</Group></Group>{opened&&!expanded&&body(320)}{expanded&&<Modal opened onClose={()=>setExpanded(false)} title="Monthly wealth trends" fullScreen>{body(520)}</Modal>}</Stack></Paper>;
}
