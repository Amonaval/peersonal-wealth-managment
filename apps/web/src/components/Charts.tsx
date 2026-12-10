import { useEffect,useRef,useContext } from "react";
import { MoneyPrivacy } from "@wealth/ui";
import { useMantineColorScheme } from "@mantine/core";
import * as echarts from "echarts/core";
import { PieChart,LineChart,BarChart } from "echarts/charts";
import { GridComponent,TooltipComponent,LegendComponent,AriaComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import type { EChartsCoreOption } from "echarts/core";
echarts.use([PieChart,LineChart,BarChart,GridComponent,TooltipComponent,LegendComponent,AriaComponent,CanvasRenderer]);
const palette=["#315d9f","#5d8ab9","#258b86","#c39a51","#8879ab","#a0afbd","#b77982","#668b68"];
const inr=(v:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(v);
export function Chart({option,label,height=260}:{option:EChartsCoreOption;label:string;height?:number}){
 const host=useRef<HTMLDivElement>(null),masked=useContext(MoneyPrivacy);
 const {colorScheme}=useMantineColorScheme();
 useEffect(()=>{
  if(masked||!host.current)return;
  const chart=echarts.init(host.current,colorScheme==="dark"?"dark":undefined);
  chart.setOption({backgroundColor:"transparent",color:palette,animation:false,aria:{enabled:true},...option});
  const observer=new ResizeObserver(()=>chart.resize());observer.observe(host.current);
  return()=>{observer.disconnect();chart.dispose();};
 },[option,masked,colorScheme]);
 if(masked)return <p className="muted">Chart hidden in privacy mode.</p>;
 return <div ref={host} style={{height,width:"100%"}} role="img" aria-label={label}/>;
}
export function AllocationChart({items}:{items:{name:string;value:number}[]}){
 if(!items.some(x=>x.value>0))return <p className="empty-state">No valued assets yet.</p>;
 return <Chart label="Asset allocation by recorded value" option={{tooltip:{trigger:"item",valueFormatter:(v:unknown)=>inr(Number(v))},series:[{type:"pie",radius:["54%","79%"],center:["50%","50%"],itemStyle:{borderRadius:4,borderWidth:2,borderColor:"transparent"},label:{show:false},data:items.filter(x=>x.value>0).map(x=>({name:x.name,value:x.value/100}))}]}} height={230}/>;
}
export function HistoryChart({rows}:{rows:{date:string;netWorth:number}[]}){
 if(rows.length<2)return <p className="empty-state">Capture at least two dated snapshots to see wealth evolution.</p>;
 return <Chart label="Recorded net worth over time" option={{grid:{left:18,right:20,top:20,bottom:25,containLabel:true},tooltip:{trigger:"axis",valueFormatter:(v:unknown)=>inr(Number(v))},xAxis:{type:"time",axisLabel:{hideOverlap:true}},yAxis:{type:"value",axisLabel:{formatter:(v:number)=>v>=1e7?(v/1e7).toFixed(1)+" Cr":(v/1e5).toFixed(1)+" L"},splitLine:{lineStyle:{opacity:.18}}},series:[{type:"line",name:"Net worth",showSymbol:true,data:rows.map(r=>[r.date,r.netWorth/100]),areaStyle:{opacity:.10},lineStyle:{width:2.5}}]}}/>;
}
export function ExposureChart({items}:{items:{name:string;value:number}[]}){
 if(!items.length)return <p className="empty-state">No priced positions.</p>;
 return <Chart label="Largest priced investment positions" height={Math.max(180,Math.min(360,items.length*34+48))} option={{grid:{left:12,right:24,top:12,bottom:20,containLabel:true},tooltip:{trigger:"axis",valueFormatter:(v:unknown)=>inr(Number(v))},xAxis:{type:"value",axisLabel:{show:false}},yAxis:{type:"category",inverse:true,data:items.map(x=>x.name),axisLabel:{width:130,overflow:"truncate"}},series:[{type:"bar",data:items.map(x=>x.value/100),barMaxWidth:18,itemStyle:{borderRadius:[0,4,4,0]}}]}}/>;
}
