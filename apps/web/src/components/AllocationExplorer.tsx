import { useState } from "react";
import { Alert, Button, Group, Paper, SegmentedControl, Stack, Text, Title } from "@mantine/core";
import { ChevronRight, ArrowLeft } from "lucide-react";
import { formatInr, paise } from "@wealth/domain";
import { Money, ShareBar } from "@wealth/ui";
import type { EChartsCoreOption } from "echarts/core";
import { allocationLevel, allocationTree, type AllocationNode } from "../allocationTree";
import type { overview, wealthData } from "../wealth";
import { Chart } from "./Charts";

const palette=["#315d9f","#258b86","#96703b","#8879ab","#5d8ab9","#a65b68","#668b68","#687d92"];
type View="donut"|"bars"|"treemap";
const exact=(v:unknown)=>typeof v==="number"&&Number.isSafeInteger(v)?formatInr(paise(v)):"Unavailable";

function chartOption(nodes:AllocationNode[],view:View):EChartsCoreOption {
  const entries=nodes.map((n,i)=>({id:n.id,name:n.name,value:n.value,itemStyle:{color:palette[i%palette.length]}}));
  const tooltip={trigger:"item",valueFormatter:exact};
  if(view==="bars")return {
    tooltip,grid:{left:10,right:18,top:8,bottom:24,containLabel:true},
    xAxis:{type:"value",axisLabel:{formatter:(v:number)=>new Intl.NumberFormat("en-IN",{notation:"compact",maximumFractionDigits:1}).format(v/100)}},
    yAxis:{type:"category",inverse:true,data:nodes.map(n=>n.id),axisLabel:{width:110,overflow:"truncate",formatter:(id:string)=>nodes.find(n=>n.id===id)?.name??id}},
    series:[{type:"bar",data:entries,barMaxWidth:24,itemStyle:{borderRadius:3}}],
  };
  const positive=entries.filter(n=>n.value>0);
  if(view==="treemap")return {
    tooltip,series:[{type:"treemap",data:positive,roam:false,nodeClick:false,breadcrumb:{show:false},left:0,right:0,top:0,bottom:0,
      label:{show:true,formatter:"{b}",color:"#fff",textBorderColor:"#263648",textBorderWidth:2},itemStyle:{borderColor:"transparent",borderWidth:2,gapWidth:2}}],
  };
  return {tooltip,series:[{type:"pie",radius:["54%","79%"],center:["50%","50%"],label:{show:false},itemStyle:{borderRadius:4,borderWidth:2,borderColor:"transparent"},data:positive}]};
}

export function AllocationExplorer({data,result}:{data:Awaited<ReturnType<typeof wealthData>>;result:ReturnType<typeof overview>}) {
  const [view,setView]=useState<View>("donut");
  const [path,setPath]=useState<string[]>([]);
  let roots:AllocationNode[];
  try {roots=allocationTree(result.lines,data.classes,data.assets,result.contributions,result.totalAssets);}
  catch{return <Alert color="orange">Asset breakdown cannot be reconciled with the recorded total. Review the source records using View calculation.</Alert>;}
  const {nodes,trail,total,sharesValid}=allocationLevel(roots,path);
  const safeView=sharesValid?view:"bars";
  const chartable=nodes.some(n=>n.value!==0);
  const drill=(id:string)=>{
    if(nodes.some(n=>n.id===id&&n.kind==="class"))setPath([...trail.map(n=>n.id),id]);
  };
  const label=trail.length?trail[trail.length-1]!.name:"All assets";
  return <Paper withBorder p="lg" radius="lg" aria-label="Asset breakdown">
    <Stack gap="sm">
      <Group justify="space-between" align="start">
        <div><Title order={3} size="h4">Where your money is</Title><Text c="dimmed" size="sm">Recorded assets before subtracting loans.</Text></div>
        {chartable&&sharesValid&&<SegmentedControl className="allocation-view-switch" size="xs" aria-label="Allocation chart type" value={view} onChange={v=>setView(v as View)}
          data={[{label:"Donut",value:"donut"},{label:"Bars",value:"bars"},{label:"Treemap",value:"treemap"}]}/>}
      </Group>
      <div className="allocation-crumbs" aria-label="Asset breakdown path">
        {trail.length>0&&<Button variant="subtle" size="compact-sm" aria-label="Back one asset level" leftSection={<ArrowLeft size={15}/>} onClick={()=>setPath(trail.slice(0,-1).map(n=>n.id))}>Back</Button>}
        {trail.length?<Button variant="subtle" size="compact-sm" onClick={()=>setPath([])}>All assets</Button>:<Text fw={600} size="sm">All assets</Text>}
        {trail.map((n,i)=><Group key={n.id} gap={3} wrap="nowrap"><ChevronRight size={14} aria-hidden="true"/>
          {i===trail.length-1?<Text fw={600} size="sm" style={{overflowWrap:"anywhere"}}>{n.name}</Text>:<Button variant="subtle" size="compact-sm" onClick={()=>setPath(trail.slice(0,i+1).map(x=>x.id))}>{n.name}</Button>}
        </Group>)}
      </div>
      <Group justify="space-between"><Text c="dimmed" size="sm">Recorded total in this view</Text><Text fw={650} data-testid="allocation-total"><Money value={total}/></Text></Group>
      {!sharesValid&&<Text size="xs" c="dimmed">Proportional charts and percentages are hidden when the recorded values are zero or include negative amounts.</Text>}
      <div className={chartable?"home-allocation":undefined}>
        {chartable&&<Chart label={trail.length?"Asset breakdown — "+label:safeView==="donut"?"Asset allocation by recorded value":"Asset allocation by recorded value — "+(safeView==="bars"?"Bars":"Treemap")}
          option={chartOption(nodes,safeView)} height={safeView==="bars"?Math.min(400,Math.max(200,nodes.length*32+48)):240} onItemClick={drill}/>}
        <Stack gap={4} className="allocation-legend" aria-label="Recorded asset breakdown details">
          {nodes.map((n,i)=><div key={n.id} className={n.kind==="class"?"allocation-row":"allocation-record"}>
            {n.kind==="class"?<button type="button" className="allocation-toggle" onClick={()=>drill(n.id)}>
              <span><span aria-hidden="true" style={{display:"inline-block",width:9,height:9,borderRadius:2,background:palette[i%palette.length],marginRight:7}}/>{n.name}</span>
              <span><Money value={n.value}/>{sharesValid?" · "+(n.value/total*100).toFixed(1)+"%":""} <ChevronRight size={14} aria-hidden="true"/></span>
            </button>:<>
              <Text size="sm" fw={550}>{n.name}: <Money value={n.value}/>{sharesValid?" · "+(n.value/total*100).toFixed(1)+"%":""}</Text>
              <Text size="xs" c="dimmed">{n.date??"No recorded date"}{n.stale?" · Older value":""}{n.source?" · "+n.source:""}</Text>
            </>}
            {sharesValid&&<ShareBar share={n.value/total}/>}
          </div>)}
        </Stack>
      </div>
      <Text size="xs" c="dimmed">{nodes.some(n=>n.kind==="class")?"Select a category in the chart or list to see its actual child categories and records.":"These are recorded balances, not inferred holdings or investment returns."} {sharesValid?"Percentages use the total in this view.":""}</Text>
    </Stack>
  </Paper>;
}
