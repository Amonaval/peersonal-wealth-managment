import { createContext,useContext,useState,type ReactNode } from "react";
import { Button,Group,NumberInput,Paper,SegmentedControl,Slider,Stack,Text,Title } from "@mantine/core";
import { workspacePreference } from "../playground";
export type InputMode="both"|"slider"|"number";
const KEY = workspacePreference("wealthos.scenario-input-mode");
const Context=createContext<{mode:InputMode;setMode:(v:InputMode)=>void}>({mode:"both",setMode:()=>undefined});
function initial():InputMode{try{const v=localStorage.getItem(KEY);return v==="slider"||v==="number"?v:"both";}catch{return "both";}}
export function ScenarioPreferences({children}:{children:ReactNode}){
 const [mode,set]=useState<InputMode>(initial);
 function setMode(v:InputMode){set(v);try{localStorage.setItem(KEY,v);}catch{/* UI remains usable without storage */}}
 return <Context.Provider value={{mode,setMode}}>{children}</Context.Provider>;
}
export function InputPreference(){
 const {mode,setMode}=useContext(Context);
 return <Stack gap="xs"><Text fw={600} size="sm">Scenario value controls</Text><SegmentedControl fullWidth aria-label="Scenario value controls" value={mode} onChange={v=>setMode(v as InputMode)} data={[{label:"Both",value:"both"},{label:"Sliders",value:"slider"},{label:"Numbers",value:"number"}]}/><Text size="xs" c="dimmed">Applies to analytical scenarios on this device. Exact entry is always available, including values outside the practical slider range.</Text></Stack>;
}
export function Settings(){
 return <Stack><Title order={2}>Settings</Title><Paper withBorder p="lg"><InputPreference/></Paper><Paper withBorder p="lg"><Text fw={600}>Preview</Text><Preview/></Paper></Stack>;
}
function Preview(){const [v,set]=useState<number|string>(8);return <ScenarioValue label="Illustrative annual return (%)" value={v} onChange={set} min={-10} max={25} step={.25}/>;}
export function ScenarioValue({label,value,onChange,min=0,max,step=1,description,range}:{label:string;value:number|string;onChange:(v:number|string)=>void;min?:number;max?:number;step?:number;description?:string;range?:{min:number;max:number;step:number}}){
 const {mode}=useContext(Context);
 const num=typeof value==="number"?value:value===""?NaN:Number(value);
 const money=label.includes("₹"),months=label.includes("months"),pct=label.includes("%");
 const [exact,setExact]=useState(false);
 const [initialMax]=useState(()=>{
  if(!money)return max??100;
  const target=Math.max(100000,Number.isFinite(num)?num*2:0);
  const increment=10**Math.floor(Math.log10(target)-1);
  return Math.ceil(target/increment)*increment;
 });
 const defaultMax=months?600:money?initialMax:pct?Math.min(max??100,25):max??100;
 const bounds=range??{min:pct?Math.max(min,-20):min,max:money?initialMax:pct&&/(tax|cess|surcharge|vacancy|exit|drag|markup|coupon)/i.test(label)?max??100:defaultMax,step:money?Math.max(100,Math.round(initialMax/200/100)*100):months||!pct?step:step===1?.25:step};
 const valid=Number.isFinite(num)&&num>=bounds.min&&num<=bounds.max;
 const showNumber=mode!=="slider"||!valid||exact;
 const format=(n:number)=>money?"₹"+n.toLocaleString("en-IN",{maximumFractionDigits:2}):n.toLocaleString("en-IN",{maximumFractionDigits:2});
 return <Stack gap={5} py={4}>
 {showNumber?<NumberInput label={label} description={description} value={value} onChange={onChange} min={min} max={max} step={step} decimalScale={2} thousandSeparator="," thousandsGroupStyle={money?"lakh":"thousand"} hideControls clampBehavior="none"/>:<Group justify="space-between" wrap="nowrap"><Text size="sm" fw={500}>{label}</Text><Text size="sm" fw={650}>{format(num)}</Text></Group>}
 {mode!=="number"&&valid&&<><Slider thumbLabel={label+" slider"} thumbProps={{"aria-valuetext":format(num)}} min={bounds.min} max={bounds.max} step={bounds.step} value={num} onChange={onChange} label={format} size="md" mt={5}/><Group justify="space-between"><Text size="xs" c="dimmed">{format(bounds.min)}</Text><Text size="xs" c="dimmed">{format(bounds.max)}</Text></Group></>}
 {mode==="slider"&&valid&&<Button variant="subtle" size="compact-xs" aria-expanded={exact} aria-label={label + (exact ? " hide exact entry" : " enter exact value")} onClick={()=>setExact(v=>!v)}>{exact?"Hide exact entry":"Enter exact value"}</Button>}
 {mode!=="number"&&!valid&&<Text size="xs" c="dimmed">Enter a value inside the slider range to use the slider.</Text>}
 {mode==="slider"&&valid&&description&&<Text size="xs" c="dimmed">{description}</Text>}
 </Stack>;
}
