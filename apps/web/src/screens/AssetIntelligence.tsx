import { useState, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Alert,Badge,Button,Divider,Group,NumberInput,Paper,Select,SimpleGrid,Stack,Table,Tabs,Text,TextInput,Title,UnstyledButton } from "@mantine/core";
import { Building2,Coins,Landmark,Calculator,ChevronDown,ChevronUp } from "lucide-react";
import { fromRupees,paise,type Paise } from "@wealth/domain";
import { analyseProperty,comparePrepayment,compareMetals,projectFixedIncome,type PropertyMode,type PropertyInput,type PrepayInput,type MetalInput,type FixedIncomeInput } from "@wealth/engine";
import { Money } from "@wealth/ui";
import { ScenarioValue,InputPreference } from "../components/ScenarioControls";
import { Chart } from "../components/Charts";
import { today,wealthData,overview } from "../wealth";

export type AssetScenario="property"|"prepay"|"metals"|"fixed";
type Values=Record<string,number|string>;
type InputSpec={key:string;label:string;min?:number;max?:number;step?:number;description?:string;range?:{min:number;max:number;step:number}};
const currency=(v:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(v);
function numeric(v:Values,k:string){const raw=v[k];if(raw===undefined||raw==="")throw new Error("Complete all assumptions.");const n=Number(raw);if(!Number.isFinite(n))throw new Error("Invalid assumption: "+k);return n;}
const rupees=(v:Values,k:string)=>fromRupees(numeric(v,k));
const integer=(v:Values,k:string)=>{const n=numeric(v,k);if(!Number.isInteger(n))throw new Error(k+" must be a whole number.");return n;};
function Inputs({values,set,specs}:{values:Values;set:(v:Values)=>void;specs:InputSpec[]}){
 return <SimpleGrid cols={{base:1,sm:2,lg:3}} spacing="md">{specs.map(s=><ScenarioValue key={s.key} label={s.label} description={s.description} value={values[s.key]??""} onChange={n=>set({...values,[s.key]:n})} min={s.min??0} max={s.max} step={s.step??1} range={s.range}/>)}</SimpleGrid>;
}
function Metric({label,value,description}:{label:string;value:Paise;description?:string}){
 return <Paper withBorder p="md" radius="md"><Text size="xs" fw={600} c="dimmed">{label}</Text><Text size="xl" fw={650} mt={8} style={{fontVariantNumeric:"tabular-nums"}}><Money value={value}/></Text>{description&&<Text c="dimmed" size="xs" mt={6}>{description}</Text>}</Paper>;
}
function Section({title,children}:{title:string;children:ReactNode}){
 return <Paper withBorder radius="md" p="lg"><Title order={3} size="h4" mb="md">{title}</Title>{children}</Paper>;
}
function Projection({rows,label,series,years=false}:{rows:{month:number;values:number[]}[];label:string;series:string[];years?:boolean}){
 return <Chart label={label} height={310} option={{grid:{left:16,right:24,bottom:30,top:48,containLabel:true},legend:{top:0},tooltip:{trigger:"axis",valueFormatter:(v:unknown)=>currency(Number(v))},xAxis:{type:"value",name:years?"Year":"Month",min:0},yAxis:{type:"value",axisLabel:{formatter:(v:number)=>Math.abs(v)>=1e7?(v/1e7).toFixed(1)+" Cr":(v/1e5).toFixed(1)+" L"}},series:series.map((name,i)=>({name,type:"line",showSymbol:false,data:rows.map(r=>[years?r.month/12:r.month,(r.values[i]??0)/100])}))}}/>;
}
function downloadScenario(name:string,assumptions:unknown,results:unknown){
 const url=URL.createObjectURL(new Blob([JSON.stringify({format:"wealthos-scenario",version:1,scenario:name,createdAt:new Date().toISOString(),units:"money in paise in results; UI input money in INR",assumptions,results},null,2)],{type:"application/json"}));
 const a=document.createElement("a");a.href=url;a.download=name+"-scenario.json";a.click();URL.revokeObjectURL(url);
}
const propertyDefaults:Values={
 price:10000000,down:2000000,existingLoan:6000000,loanRate:8,loanYears:20,existingRate:8,existingYears:20,years:10,
 purchaseCosts:700000,basis:10000000,exit:2,gainTax:0,appreciation:6,rent:30000,rentGrowth:5,vacancy:8,
 upkeep:5000,upkeepGrowth:5,alternative:8,rentalTax:0,
};
const propertyQuestions=[
 {mode:"own_use",label:"Buy a home or keep renting?",description:"Compare rent, EMI and future wealth.",Icon:Building2},
 {mode:"rental",label:"Buy for rent or invest elsewhere?",description:"Compare rental income and investment returns.",Icon:Landmark},
 {mode:"keep_sell",label:"Keep my property or sell and invest?",description:"Compare keeping a rented-out property with selling it.",Icon:Coins},
] as const;
const propertyRange={min:0,max:20_00_00_000,step:1_00_000};
const yearRange={min:1,max:50,step:1};
function propertyMonths(v:Values,key:string){
 const years=numeric(v,key),months=Math.round(years*12);
 if(years<=0||years>50||months<1)throw new Error("Choose a period from one month to 50 years.");
 return months;
}
function periodText(months:number){
 const years=Math.floor(months/12),rest=months%12;
 return [years?years+" "+(years===1?"year":"years"):"",rest?rest+" "+(rest===1?"month":"months"):""].filter(Boolean).join(" ");
}
function Property(){
 const [mode,setMode]=useState<PropertyMode>("own_use"),[v,set]=useState<Values>(propertyDefaults),[date,setDate]=useState(today);
 const [financing,setFinancing]=useState(false),[advanced,setAdvanced]=useState(false),[details,setDetails]=useState(false),[copyOpen,setCopyOpen]=useState(false);
 const [asset,setAsset]=useState<string|null>(null),[liability,setLiability]=useState<string|null>(null),[copyNotice,setCopyNotice]=useState("");
 const [lifestyle,setLifestyle]=useState({stability:"Not assessed",flexibility:"Not assessed",commute:"Not assessed"});
 const data=useLiveQuery(wealthData);
 const assets=data?.assets.filter(a=>!a.deletedAt&&a.classKey.startsWith("real_estate"))??[];
 const liabilities=data?.liabilities.filter(l=>!l.deletedAt&&l.kind==="home_loan")??[];
 const keep=mode==="keep_sell",own=mode==="own_use",loanRateKey=keep?"existingRate":"loanRate",loanYearsKey=keep?"existingYears":"loanYears";
 const property=keep?"Keep property":own?"Buy home":"Buy rental property";
 const alternate=own?"Rent & invest":keep?"Sell & invest":"Invest instead";
 const change=(key:string,value:number|string)=>set(old=>({...old,[key]:value}));
 const loanAmount=()=>{const price=rupees(v,"price");if(keep)return rupees(v,"existingLoan");const down=rupees(v,"down");if(down<0||down>price)throw new Error("Down payment must be between zero and the property price.");return paise(price-down);};
 function copyValues(){
  if(!data)return;
  try{
   const a=assets.find(x=>x.id===asset),l=liabilities.find(x=>x.id===liability);
   const line=a?overview(data,today()).lines.find(x=>x.assetId===a.id):undefined;
   if(a&&!line)throw new Error("This property has no available counted value. Enter the price manually.");
   const updated={...v};
   if(line)updated.price=line.value/100;
   if(a?.acquisitionCost!=null)updated.basis=a.acquisitionCost/100;
   if(l){
    if(keep)updated.existingLoan=l.outstanding/100;
    else updated.down=(rupees(updated,"price")-l.outstanding)/100;
    if(l.annualRatePct!=null)updated[loanRateKey]=l.annualRatePct;
   }
   set(updated);
   const messages=[line?"Property value dated "+line.valuationAsOf+(line.stale?" (older record)":"")+".":"",l?"Loan balance dated "+l.asOf+"."+(l.annualRatePct==null?" Interest rate not recorded; example rate unchanged.":""):""];
   setCopyNotice(messages.filter(Boolean).join(" ")+" Review copied values, loan association, tenure and tax assumptions. No records changed.");
  }catch(e){setCopyNotice((e as Error).message);}
 }
 function chooseMode(next:PropertyMode){setMode(next);setAsset(null);setLiability(null);setCopyNotice("");}
 let result:ReturnType<typeof analyseProperty>|null=null,error="",input:PropertyInput|null=null;
 try{
  const loan=loanAmount();
  input={mode,startDate:date,months:propertyMonths(v,"years"),price:rupees(v,"price"),loan,
   loanRatePct:loan===0?0:numeric(v,loanRateKey),loanMonths:loan===0?1:propertyMonths(v,loanYearsKey),
   purchaseCosts:keep?paise(0):rupees(v,"purchaseCosts"),taxBasis:keep?rupees(v,"basis"):rupees(v,"price"),
   exitCostPct:numeric(v,"exit"),gainTaxPct:numeric(v,"gainTax"),appreciationPct:numeric(v,"appreciation"),
   monthlyRent:rupees(v,"rent"),rentGrowthPct:numeric(v,"rentGrowth"),vacancyPct:own?0:numeric(v,"vacancy"),
   monthlyUpkeep:rupees(v,"upkeep"),upkeepGrowthPct:numeric(v,"upkeepGrowth"),alternativeReturnPct:numeric(v,"alternative"),rentalTaxPct:own?0:numeric(v,"rentalTax")};
  result=analyseProperty(input);
 }catch(e){error=(e as Error).message;}
 const valid=result&&input;
 const hasLoan=(()=>{try{return loanAmount()>0;}catch{return true;}})();
 const sensitivity=valid?Array.from(new Set([-2,0,2].map(delta=>Math.max(-99,Math.min(100,input!.appreciationPct+delta))))).map(rate=>{
  try{return {rate,difference:rate===input!.appreciationPct?result!.difference:analyseProperty({...input!,appreciationPct:rate}).difference};}
  catch{return {rate,difference:null};}
 }):[];
 const primarySpecs:InputSpec[]=[
  {key:"price",label:keep?"Current property value (₹)":"Property price (₹)",range:propertyRange},
  {key:keep?"existingLoan":"down",label:keep?"Outstanding home loan (₹)":"Down payment (₹)",range:propertyRange,description:keep?"Enter zero if there is no loan.":"Amount from your own savings. Enter the full price for a cash purchase."},
  {key:"rent",label:own?"Monthly rent for a similar home (₹)":"Expected monthly rent (₹)"},
  {key:"years",label:"Years to compare",min:.08,max:50,step:.01,range:yearRange,description:"Fractional years are rounded to the nearest month."}
 ];
 const financingSpecs:InputSpec[]=[
  ...(hasLoan?[{key:loanRateKey,label:"Home loan interest rate (%)",max:100,step:.25},{key:loanYearsKey,label:keep?"Remaining loan period (years)":"Loan period (years)",min:.08,max:50,step:.01,range:yearRange}]:[]),
  ...(!keep?[{key:"purchaseCosts",label:"Other purchase costs (₹)",description:"Stamp duty, registration, brokerage, interiors and other upfront costs combined."}]:[]),
  {key:"upkeep",label:"Monthly maintenance & other owner costs (₹)",description:"Society maintenance, property tax, repairs and insurance combined."}
 ];
 const advancedSpecs:InputSpec[]=[
  {key:"appreciation",label:"Property price rise per year (%)",min:-99,max:100,step:.5},
  {key:"rentGrowth",label:"Rent rise per year (%)",min:-99,max:100},
  {key:"alternative",label:"Investment return per year (%)",min:-99,max:100,description:"Assumed return after fees and taxes, not guaranteed."},
  {key:"upkeepGrowth",label:"Maintenance cost rise per year (%)",min:-99,max:100},
  {key:"exit",label:"Selling charges (%)",max:100},
  {key:"gainTax",label:"Assumed tax on sale gain (%)",max:100,description:"Zero means tax excluded. Not a statutory tax calculation."},
  ...(keep?[{key:"basis",label:"Original property cost for gain calculation (₹)",description:"Enter your own eligible cost assumption."}]:[]),
  ...(!own?[{key:"vacancy",label:"Rent not received / vacancy (%)",max:100},{key:"rentalTax",label:"Assumed tax on net rental income (%)",max:100}]:[])
 ];
 const assumptionSummary=valid?[
  "Property price "+input!.appreciationPct+"%/yr","rent "+input!.rentGrowthPct+"%/yr","investment "+input!.alternativeReturnPct+"%/yr",
  "maintenance "+input!.upkeepGrowthPct+"%/yr","selling charges "+input!.exitCostPct+"%","sale gain tax "+input!.gainTaxPct+"%",
  ...(!own?["vacancy "+input!.vacancyPct+"%","rental tax "+input!.rentalTaxPct+"%"]:[])
 ].join(" · "):"Review the assumptions and complete missing values.";
 const summary=result&&input?{
  firstCost:result.rows[1]!.monthlyCashCost,altCost:own?input.monthlyRent:paise(0),
  difference:paise(result.rows[1]!.monthlyCashCost-(own?input.monthlyRent:0)),
  yield:input.monthlyRent*12/input.price*100,
 }:null;
 return <Stack gap="md" className="property-journey">
  <div><Title order={3} size="h3">Make a property decision</Title><Text size="sm" c="dimmed">Choose your question. Start with an illustrative example, then enter your own numbers.</Text></div>
  <SimpleGrid cols={{base:1,sm:3}} spacing="xs" role="group" aria-label="Real estate question">
   {propertyQuestions.map(q=><UnstyledButton key={q.mode} className="property-question" aria-pressed={mode===q.mode} onClick={()=>chooseMode(q.mode)}>
    <Group wrap="nowrap" align="flex-start" gap="sm"><q.Icon size={21} aria-hidden="true"/><Stack gap={3}><Text fw={650} size="sm">{q.label}</Text><Text c="dimmed" size="xs">{q.description}</Text></Stack></Group>
   </UnstyledButton>)}
  </SimpleGrid>
  <div className="property-layout">
   <Paper withBorder p="md" radius="lg" className="property-basic">
    <Stack gap="sm"><Title order={4} size="h4">{keep?"Your existing property":"Property & rent"}</Title>
     <Inputs values={v} set={set} specs={primarySpecs}/>
     {!keep&&<Button variant="subtle" size="compact-sm" onClick={()=>change("down",v.price??"")}>Pay the full price in cash</Button>}
     {valid&&summary&&<Paper p="sm" radius="md" className="property-subtle">
      <Group justify="space-between" align="baseline"><Text size="sm">{keep?"Net sale proceeds today (after loan & charges)":"Cash needed today (incl. purchase costs)"}</Text><Text fw={650}><Money value={result!.initialProperty}/></Text></Group>
      <Group justify="space-between" align="baseline"><Text size="sm">{own?"Comparable annual rent ÷ price":"Annual rent ÷ property price"}</Text><Text fw={650}>{summary.yield.toFixed(2)}%</Text></Group>
      <Text size="xs" c="dimmed">This rent-to-price ratio is not your investment return.</Text>
     </Paper>}
     {(assets.length>0||liabilities.length>0)&&<><Button variant="subtle" size="sm" aria-expanded={copyOpen} onClick={()=>setCopyOpen(x=>!x)}>{copyOpen?"Hide recorded values":"Use my recorded property or loan"}</Button>
      {copyOpen&&<Stack gap="xs">
       {assets.length>0&&<Select label="Recorded property" searchable clearable value={asset} onChange={setAsset} data={assets.map(a=>({value:a.id,label:a.name}))}/>}
       {liabilities.length>0&&<Select label="Recorded home loan" searchable clearable value={liability} onChange={setLiability} data={liabilities.map(l=>({value:l.id,label:l.name}))}/>}
       <Button variant="light" disabled={!asset&&!liability} onClick={copyValues}>Copy selected values</Button>
       <Text size="xs" c="dimmed">Copies available amounts and rate once. Does not link the loan, determine tax basis or change actual records.</Text>
      </Stack>}
     </>}
     {copyNotice&&<Text role="status" size="sm">{copyNotice}</Text>}
    </Stack>
   </Paper>
   <Paper withBorder p="md" radius="lg" className="property-result">
    <Stack gap="sm">
     <Group justify="space-between"><Title order={4} size="h4">Your comparison{input&&result?" after "+periodText(input.months):""}</Title><Badge variant="light">Estimate</Badge></Group>
     {error&&<Alert color="orange" title="Check your inputs" role="alert">{error} Review property, loan and other assumptions below.</Alert>}
     {result&&input&&summary&&<>
      <SimpleGrid cols={{base:2}} spacing="xs" className="property-wealth-pair">
       <Paper withBorder radius="md" p="sm" className="property-value"><Text size="sm" fw={600}>{property}</Text><Text fw={700} className="property-amount" data-testid="property-wealth"><Money value={result.propertyWealth}/></Text><Text size="xs" c="dimmed">Net wealth if sold</Text></Paper>
       <Paper withBorder radius="md" p="sm" className="property-value"><Text size="sm" fw={600}>{alternate}</Text><Text fw={700} className="property-amount" data-testid="alternative-wealth"><Money value={result.alternativeWealth}/></Text><Text size="xs" c="dimmed">Investment value</Text></Paper>
      </SimpleGrid>
      <Paper p="md" radius="md" className="property-conclusion"><Text size="sm" fw={600}>{result.difference===0?"Both choices are equal in this model":(result.difference>0?property:alternate)+" is ahead by"}</Text><Text fw={750} size="xl" data-testid="property-difference"><Money value={paise(Math.abs(result.difference))}/></Text><Text size="xs">Under these assumptions only. Not a buy, sell or rent recommendation.</Text></Paper>
      <Title order={5} size="h5">Monthly commitment initially</Title>
      <SimpleGrid cols={{base:2}} spacing="xs">
       <Metric label="Home loan EMI" value={result.emi}/>
       <Metric label={summary.firstCost<0?"Property net cash received":"Property net monthly cost"} value={paise(Math.abs(summary.firstCost))}/>
       {own&&<Metric label="Monthly rent" value={input.monthlyRent}/>}
       <Metric label={summary.difference===0?"Extra money to invest":summary.difference>0?alternate+" can invest extra":property+" can invest extra"} value={paise(Math.abs(summary.difference))}/>
      </SimpleGrid>
      <Text size="xs" c="dimmed">{own?"Property cost includes EMI and owner expenses.":"Property cost includes EMI, expenses and assumed tax, less rent after vacancy."} The model invests the unused budget on either side. It does not measure whether you can afford the payments.</Text>
      <Text size="sm" fw={600}>Assumptions · edit below</Text>
      <Text size="xs" c="dimmed">{assumptionSummary}. Annual growth rates are applied monthly.</Text>{keep&&input.gainTaxPct>0&&<Text size="xs" c="dimmed">Assumed gain-cost basis: <Money value={input.taxBasis}/>.</Text>}
     </>}
    </Stack>
   </Paper>
   <Paper withBorder p="md" radius="lg" className="property-assumptions">
    <Stack gap="sm">
     <Button variant="subtle" justify="space-between" aria-expanded={financing} onClick={()=>setFinancing(x=>!x)} rightSection={financing?<ChevronUp size={16}/>:<ChevronDown size={16}/>}>{financing?"Hide loan & costs":"Change loan & monthly costs"}</Button>
     {valid&&<Text size="sm"><Money value={input!.loan}/> loan{input!.loan>0?" at "+input!.loanRatePct+"% for "+periodText(input!.loanMonths):" · no loan"} · <Money value={input!.monthlyUpkeep}/> monthly owner costs{!keep&&<> · <Money value={input!.purchaseCosts}/> upfront extras</>}</Text>}
     {financing&&<Inputs values={v} set={set} specs={financingSpecs}/>}
     <Divider/>
     <Button variant="subtle" justify="space-between" aria-expanded={advanced} onClick={()=>setAdvanced(x=>!x)} rightSection={advanced?<ChevronUp size={16}/>:<ChevronDown size={16}/>}>{advanced?"Hide growth & taxes":"Change growth, selling costs & taxes"}</Button>
     <Text size="xs" c="dimmed">{assumptionSummary}</Text>
     {advanced&&<><Inputs values={v} set={set} specs={advancedSpecs}/><TextInput type="date" label="Scenario start date" value={date} onChange={e=>setDate(e.currentTarget.value)}/></>}
    </Stack>
   </Paper>
   {result&&input&&<Paper withBorder p="md" radius="lg" className="property-insights"><Stack gap="sm">
    <Title order={4} size="h4">What could change your decision?</Title>
    <Text size="sm" c="dimmed">Change only property price growth. All other assumptions stay the same.</Text>
    <Stack gap="xs">{sensitivity.map(s=>{
      const advantage=s.difference===null?"Unavailable":s.difference===0?"Equal":s.difference>0?property+" ahead":alternate+" ahead";
      const max=Math.max(1,...sensitivity.map(x=>Math.abs(x.difference??0)));
      return <Paper key={s.rate} withBorder p="xs" radius="md"><Group justify="space-between" align="baseline"><Text size="sm">{s.rate}% yearly growth{s.rate===input!.appreciationPct?" (base)":""}</Text><Text size="sm" fw={650}>{advantage}{s.difference!==null&&<> · <Money value={paise(Math.abs(s.difference))}/></>}</Text></Group>
       {s.difference!==null&&<div className="property-sensitivity" aria-hidden="true"><div className="property-sensitivity-left"><span style={{width:s.difference<0?Math.abs(s.difference)/max*100+"%":"0%"}}/></div><div className="property-sensitivity-right"><span style={{width:s.difference>0?s.difference/max*100+"%":"0%"}}/></div></div>}
      </Paper>;
    })}</Stack>
    {sensitivity.some(s=>s.difference!==null&&s.difference<0)&&sensitivity.some(s=>s.difference!==null&&s.difference>0)&&<Text size="sm" fw={600}>The comparison changes direction as property growth changes.</Text>}
    <Projection label="Property wealth comparison over time" series={[property,alternate]} years rows={result.rows.map(x=>({month:x.month,values:[x.propertyWealth,x.alternativeWealth]}))}/>
    <SimpleGrid cols={{base:2}} spacing="xs"><Metric label="Estimated property value" value={result.rows.at(-1)!.propertyValue}/><Metric label="Loan still outstanding" value={result.rows.at(-1)!.debt}/><Metric label="Estimated sale proceeds after debt & charges" value={result.liquidation.net}/><Metric label="Other investments on property side" value={result.propertySide}/></SimpleGrid>
    <Text size="xs" c="dimmed">Both options use the same initial resources and monthly budget. End values assume sale after selling costs, assumed gains tax and loan repayment. Rent savings must actually be invested to obtain the modeled result.</Text>
   </Stack></Paper>}
  </div>
  {result&&input&&<Section title="Before you decide"><Stack gap="sm">
   <Text size="sm">Owning a property can offer stability and control, but the money is concentrated and harder to access. Renting may allow relocation; returns on any investment are uncertain.</Text>
   <Text size="sm" c="dimmed">This model uses a fixed interest rate and excludes refundable rental deposits, construction delays, one-off renovation costs, inflation-adjusted purchasing power and home-loan/HRA tax benefits. Purchase costs are treated as part of the gain-cost assumption for new purchases; verify eligible costs separately. Tax percentages are illustrative, not statutory rates.</Text>
   <Button variant="subtle" aria-expanded={details} onClick={()=>setDetails(x=>!x)}>{details?"Hide detailed breakdown":"See full cost breakdown & family preferences"}</Button>
   {details&&<Stack gap="md"><Table.ScrollContainer minWidth={420}><Table striped><Table.Tbody>{[
    {name:keep?"Net sale proceeds today":"Initial cash needed",value:result.initialProperty},{name:"Total loan interest",value:result.interestTotal},{name:"Loan principal repaid",value:result.principalTotal},{name:"Collected rent",value:result.rentTotal},{name:"Owner expenses",value:result.upkeepTotal},{name:"Assumed rental income tax",value:result.rentalTaxTotal},{name:"Net property cash cost",value:result.netCarry},{name:"Selling charges",value:result.liquidation.exit},{name:"Assumed sale gain tax",value:result.liquidation.tax},{name:"Net sale proceeds",value:result.liquidation.net},{name:"Highest monthly property cash outflow",value:result.peakCashCost}
   ].map(x=><Table.Tr key={x.name}><Table.Td>{x.name}</Table.Td><Table.Td ta="right"><Money value={x.value}/></Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer>
   <Text size="sm">Initial loan as share of property value: {(input.loan/input.price*100).toFixed(1)}%.</Text>
   {result.grossRentalYield!==null&&<Text size="sm">Initial annual gross rental yield: {(result.grossRentalYield*100).toFixed(2)}% · after owner expenses and vacancy, before tax/loan: {((result.netFirstYearRentalYield??0)*100).toFixed(2)}% · annual return on equity (XIRR): {result.irr?.rate!=null&&!result.irr.multipleSignChanges?(result.irr.rate*100).toFixed(2)+"%":"Unavailable / ambiguous"}</Text>}
   <Title order={4} size="h5">What matters to your family?</Title>
   <SimpleGrid cols={{base:1,sm:3}}>{([{key:"stability",label:"Home stability / suitability"},{key:"flexibility",label:"Flexibility to relocate"},{key:"commute",label:"Commute / family convenience"}] as const).map(x=><Select key={x.key} label={x.label} value={lifestyle[x.key]} allowDeselect={false} data={["Not assessed","Favours property","Favours alternative","Neutral"]} onChange={y=>{if(y)setLifestyle(old=>({...old,[x.key]:y}));}}/>)}</SimpleGrid>
   <Text size="xs" c="dimmed">Family preferences are separate from financial returns; no combined score.</Text></Stack>}
   <Group justify="flex-end"><Button variant="default" onClick={()=>downloadScenario("property",{input,lifestyle},result)}>Export scenario</Button></Group>
  </Stack></Section>}
 </Stack>;
}
function MoreAssumptions({open,onToggle,summary,children}:{open:boolean;onToggle:()=>void;summary:string;children:ReactNode}){
 return <Stack gap="xs"><Button variant="subtle" justify="space-between" aria-expanded={open} rightSection={open?<ChevronUp size={16}/>:<ChevronDown size={16}/>} onClick={onToggle}>{open?"Hide additional assumptions":"Change additional assumptions"}</Button>
 <Text size="xs" c="dimmed">{summary}</Text>{open&&children}</Stack>;
}
function Prepay(){
 const [v,set]=useState<Values>({balance:4000000,prepayment:1000000,rate:8,remaining:180,months:120,alternative:8});
 const [advanced,setAdvanced]=useState(false),[details,setDetails]=useState(false);
 let result:ReturnType<typeof comparePrepayment>|null=null,input:PrepayInput|null=null,error="";
 try{input={balance:rupees(v,"balance"),prepayment:rupees(v,"prepayment"),ratePct:numeric(v,"rate"),remainingMonths:integer(v,"remaining"),months:integer(v,"months"),alternativeReturnPct:numeric(v,"alternative")};result=comparePrepayment(input);}catch(e){error=(e as Error).message;}
 return <Stack gap="md">
 <Section title="Should I repay my loan early or invest?"><Stack gap="md">
 <Text size="sm" c="dimmed">Start with your outstanding loan and extra money available. Compare two possible uses of the same money, not a recommendation.</Text>
 <Inputs values={v} set={set} specs={[{key:"balance",label:"Outstanding principal (₹)",description:"Loan balance still owed, not original loan size"},{key:"prepayment",label:"Available lump sum (₹)"},{key:"rate",label:"Nominal loan rate (%)",max:100},{key:"remaining",label:"Remaining tenure (months)",min:1,max:600}]}/>
 <MoreAssumptions open={advanced} onToggle={()=>setAdvanced(x=>!x)} summary={"Comparison: "+(v.months===""?"not entered":v.months+" months")+" · assumed alternative net return: "+(v.alternative===""?"not entered":v.alternative+"% per year")+". Illustrative, not guaranteed."}>
 <Inputs values={v} set={set} specs={[{key:"months",label:"Comparison horizon (months)",min:1,max:600},{key:"alternative",label:"Alternative net annual return (%)",min:-99,max:100,description:"Assumed return after fees and taxes"}]}/>
 </MoreAssumptions></Stack></Section>
 {error&&<Alert color="red" title="Check assumptions">{error}</Alert>}
 {result&&input&&<Section title="Equal-budget comparison"><Stack gap="md">
 <Paper radius="md" p="md" bg="var(--mantine-color-default-hover)"><Text size="sm" c="dimmed">Modeled difference after {input.months} months</Text><Text fw={650} size="xl"><Money value={result.difference<0?fromRupees(-result.difference/100):result.difference}/></Text><Text size="sm">{result.difference>0?"Prepaying ends with higher modeled net wealth.":result.difference<0?"Investing ends with higher modeled net wealth.":"Both choices end with the same modeled net wealth."} This depends on the assumptions above.</Text></Paper>
 <SimpleGrid cols={{base:1,sm:2}}><Metric label="Interest saved through horizon" value={result.interestSaved}/><Metric label="Original EMI" value={result.emi}/></SimpleGrid>
 <Text size="sm">Prepay strategy debt-free month: {result.payoffMonth===null?"Beyond horizon":result.payoffMonth}. Same lump sum and monthly payment capacity in both choices; original EMI retained after prepayment and freed payments invested.</Text>
 <Text size="xs" c="dimmed">No prepayment fees, loan tax deductions, rate resets or guaranteed returns. Consider liquidity before locking money into loan repayment.</Text>
 <Button variant="subtle" aria-expanded={details} onClick={()=>setDetails(x=>!x)}>{details?"Hide projection":"See projection and calculation details"}</Button>
 {details&&<><Metric label="Prepay minus invest net wealth" value={result.difference}/><Projection label="Loan prepayment versus investment net position" series={["Keep loan & invest","Prepay & invest freed EMI"]} rows={result.rows.map(x=>({month:x.month,values:[x.keep,x.prepay]}))}/><Text size="xs" c="dimmed">Negative net positions indicate remaining debt exceeds invested savings. End positions are not gross portfolio values.</Text></>}
 <Group><Button variant="default" onClick={()=>downloadScenario("prepayment",input,result)}>Export scenario</Button></Group>
 </Stack></Section>}</Stack>;
}
const vehicles:MetalInput[]=[{label:"Gold jewellery",entryCostPct:12,annualDragPct:0,exitCostPct:5,gainTaxPct:0,couponPct:0,couponTaxPct:0},{label:"Gold coins / bars",entryCostPct:4,annualDragPct:0,exitCostPct:2,gainTaxPct:0,couponPct:0,couponTaxPct:0},{label:"Gold ETF / fund",entryCostPct:.2,annualDragPct:.6,exitCostPct:.2,gainTaxPct:0,couponPct:0,couponTaxPct:0},{label:"Existing / secondary SGB",entryCostPct:0,annualDragPct:0,exitCostPct:1,gainTaxPct:0,couponPct:0,couponTaxPct:0}];
function Metals(){
 const [v,set]=useState<Values>({budget:500000,months:120,growth:7}),[metal,setMetal]=useState("gold"),[list,setList]=useState(vehicles);
 const active=metal==="gold"?list:list.filter(x=>x.label==="Silver physical"||x.label==="Silver ETF");
 const choose=(x:string|null)=>{if(!x)return;setMetal(x);setList(x==="gold"?vehicles:[{...vehicles[1]!,label:"Silver physical"},{...vehicles[2]!,label:"Silver ETF"}]);};
 let result:ReturnType<typeof compareMetals>|null=null,error="";
 try{result=compareMetals(rupees(v,"budget"),integer(v,"months"),numeric(v,"growth"),active);}catch(e){error=(e as Error).message;}
 return <Stack gap="lg"><Section title="Same-budget precious metal comparison"><Stack><Select label="Underlying metal" data={[{value:"gold",label:"Gold"},{value:"silver",label:"Silver"}]} value={metal} allowDeselect={false} onChange={choose}/><Inputs values={v} set={set} specs={[{key:"budget",label:"All-in investment budget (₹)"},{key:"months",label:"Holding period (months)",min:1,max:600},{key:"growth",label:"Assumed annual spot-price growth (%)",min:-99,max:100}]}/><Text c="dimmed" size="sm">Illustrative editable inputs, not current market quotes or statutory rates. SGB coupons require actual issue terms and principal; this model uses initial metal exposure as a simplified coupon base.</Text><Table.ScrollContainer minWidth={760}><Table><Table.Thead><Table.Tr><Table.Th>Vehicle</Table.Th>{["Entry markup %","Annual drag %","Exit cost %","Gain tax %","Coupon %","Coupon tax %"].map(x=><Table.Th key={x}>{x}</Table.Th>)}</Table.Tr></Table.Thead><Table.Tbody>{active.map((x,i)=><Table.Tr key={x.label}><Table.Td>{x.label}</Table.Td>{(["entryCostPct","annualDragPct","exitCostPct","gainTaxPct","couponPct","couponTaxPct"] as const).map(k=><Table.Td key={k}><NumberInput aria-label={x.label+" "+k} min={0} max={100} decimalScale={2} hideControls value={x[k]} onChange={n=>setList(old=>old.map((z,j)=>j===i?{...z,[k]:n===""?NaN:Number(n)}:z))}/></Table.Td>)}</Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer></Stack></Section>{error&&<Alert color="red">{error}</Alert>}{result&&<Section title="Estimated terminal proceeds"><Stack><Chart label="Precious metal terminal proceeds comparison" option={{grid:{left:20,right:30,bottom:20,top:15,containLabel:true},tooltip:{trigger:"axis",valueFormatter:(n:unknown)=>currency(Number(n))},xAxis:{type:"value"},yAxis:{type:"category",data:result.map(x=>x.label),axisLabel:{width:150,overflow:"truncate"}},series:[{type:"bar",data:result.map(x=>x.terminal/100),barMaxWidth:24,itemStyle:{borderRadius:4}}]}}/><Table.ScrollContainer minWidth={750}><Table striped><Table.Thead><Table.Tr>{["Vehicle","Initial exposure","Entry cost","Exit cost","Assumed gain tax","Net coupons","Terminal value","Break-even spot growth"].map(x=><Table.Th key={x}>{x}</Table.Th>)}</Table.Tr></Table.Thead><Table.Tbody>{result.map(x=><Table.Tr key={x.label}><Table.Td>{x.label}</Table.Td>{[x.exposure,x.entryCost,x.exitCost,x.tax,x.coupon,x.terminal].map((n,i)=><Table.Td key={i}><Money value={n}/></Table.Td>)}<Table.Td>{x.breakEvenGrowthPct===null?"Unavailable":x.breakEvenGrowthPct.toFixed(2)+"% p.a."}</Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer><Text size="xs" c="dimmed">Coupons held as cash (not reinvested). Entry markup includes any assumed making charges, GST, premium and brokerage. Gain-tax assumption applies to positive proceeds above the full entry budget; verify actual tax basis separately. No actual GST or tax rule embedded, no liquidity or redemption guarantee.</Text><Button variant="default" onClick={()=>downloadScenario("metals",{...v,metal,vehicles:active},result)}>Export scenario</Button></Stack></Section>}</Stack>;
}
function FixedIncome(){
 const [v,set]=useState<Values>({principal:500000,months:24,rate:7,tax:30,inflation:5}),[freq,setFreq]=useState("4"),[mode,setMode]=useState<FixedIncomeInput["mode"]>("cumulative");
 const [advanced,setAdvanced]=useState(false),[details,setDetails]=useState(false);
 const frequencies=[{value:"1",label:"Annual"},{value:"2",label:"Half-yearly"},{value:"4",label:"Quarterly"},{value:"12",label:"Monthly"}];
 let result:ReturnType<typeof projectFixedIncome>|null=null,input:FixedIncomeInput|null=null,error="";
 try{input={principal:rupees(v,"principal"),months:integer(v,"months"),annualRatePct:numeric(v,"rate"),taxPct:numeric(v,"tax"),inflationPct:numeric(v,"inflation"),compoundsPerYear:Number(freq) as FixedIncomeInput["compoundsPerYear"],mode};result=projectFixedIncome(input);}catch(e){error=(e as Error).message;}
 return <Stack gap="md">
 <Section title="How much will my fixed deposit grow?"><Stack gap="md">
 <Text size="sm" c="dimmed">Enter your deposit amount, term and annual interest rate. Start with an illustrative example and adjust to match your actual deposit terms.</Text>
 <Inputs values={v} set={set} specs={[{key:"principal",label:"Principal (₹)",description:"Amount you plan to deposit"},{key:"months",label:"Term (months)",min:1,max:600},{key:"rate",label:"Nominal annual interest (%)",max:100,step:.25}]}/>
 <MoreAssumptions open={advanced} onToggle={()=>setAdvanced(x=>!x)} summary={"Assumed interest tax: "+(v.tax===""?"not entered":v.tax+"%")+" · inflation: "+(v.inflation===""?"not entered":v.inflation+"%")+" · "+frequencies.find(f=>f.value===freq)?.label+" · "+(mode==="cumulative"?"net interest reinvested":"payouts held as cash")+". Not verified bank terms."}>
 <Stack><Inputs values={v} set={set} specs={[{key:"tax",label:"Assumed effective interest tax (%)",max:100,description:"Your own assumed tax rate, not a statutory rate"},{key:"inflation",label:"Annual inflation (%)",min:-99,max:100}]}/>
 <SimpleGrid cols={{base:1,sm:2}}><Select label="Interest frequency" value={freq} allowDeselect={false} data={frequencies} onChange={x=>{if(x)setFreq(x);}}/><Select label="Interest handling" value={mode} allowDeselect={false} data={[{value:"cumulative",label:"Cumulative — reinvest net interest"},{value:"payout",label:"Payout — retain as cash"}]} onChange={x=>{if(x)setMode(x as FixedIncomeInput["mode"]);}}/></SimpleGrid></Stack>
 </MoreAssumptions></Stack></Section>
 {error&&<Alert color="red" title="Check assumptions">{error}</Alert>}
 {result&&input&&<Section title="After-tax projection"><Stack gap="md">
 <Paper radius="md" p="md" bg="var(--mantine-color-default-hover)"><Text size="sm" c="dimmed">Estimated total after {input.months} months</Text><Text size="xl" fw={650}><Money value={result.terminal}/></Text><Text size="sm">Includes your original deposit and retained net interest or cash payouts, under the entered assumptions.</Text></Paper>
 <SimpleGrid cols={{base:1,sm:2}}><Metric label="Net interest earned" value={result.netInterest}/><Metric label="Assumed tax on interest" value={result.tax}/></SimpleGrid>
 <Text size="sm" c="dimmed">Compounding means earning interest on interest that stays invested. Effective annualised terminal-value growth: {(result.annualised*100).toFixed(2)}%. Payouts held as cash are not reinvested.</Text>
 <Button variant="subtle" aria-expanded={details} onClick={()=>setDetails(x=>!x)}>{details?"Hide projection":"See growth chart and purchasing power"}</Button>
 {details&&<><Metric label="Inflation-adjusted terminal value" value={result.realValue}/><Projection label="Fixed-income accumulation" series={["Balance","Total including payouts"]} rows={result.rows.map(x=>({month:x.month,values:[x.balance,x.total]}))}/><Text size="xs" c="dimmed">Inflation-adjusted value estimates what the final money could buy in today's terms.</Text></>}
 <Text size="xs" c="dimmed">Check issuer credit risk, deposit-insurance eligibility, lock-in, penalties and actual tax treatment separately. Not a bond YTM or credit-risk model.</Text>
 <Group><Button variant="default" onClick={()=>downloadScenario("fixed-income",input,result)}>Export scenario</Button></Group>
 </Stack></Section>}</Stack>;
}
export function AssetIntelligence({initialScenario="property",allowedScenarios=["property","prepay","metals","fixed"]}:{initialScenario?:AssetScenario;allowedScenarios?:readonly AssetScenario[]}={}){
 const [controls,setControls]=useState(false);
 const first=allowedScenarios.includes(initialScenario)?initialScenario:allowedScenarios[0]??"property";
 const [tab,setTab]=useState<AssetScenario>(first);
 const [visited,setVisited]=useState<AssetScenario[]>([first]);
 function choose(value:string|null){if(!value||!allowedScenarios.includes(value as AssetScenario))return;const next=value as AssetScenario;setTab(next);setVisited(old=>old.includes(next)?old:[...old,next]);}
 return <Stack gap="lg"><Group justify="space-between"><div><Title order={2}>Asset intelligence</Title><Text c="dimmed" size="sm">Compare financial decisions before committing capital.</Text></div><Badge variant="light" color="blue">Scenario lab · read-only</Badge></Group><Alert variant="light" color="blue" title="Illustrative assumptions">Edit the example to fit your situation. Rates and costs are assumptions, not live prices or verified tax rates. Your actual records stay unchanged. Export a scenario to keep it.</Alert><Button variant="subtle" size="sm" aria-expanded={controls} onClick={()=>setControls(x=>!x)}>{controls?"Hide input preferences":"Input preferences"}</Button>{controls&&<Paper withBorder p="md"><InputPreference/></Paper>}<Tabs value={tab} onChange={choose} keepMounted><Tabs.List>{allowedScenarios.includes("property")&&<Tabs.Tab value="property" leftSection={<Building2 size={16}/>}>Real estate</Tabs.Tab>}{allowedScenarios.includes("prepay")&&<Tabs.Tab value="prepay" leftSection={<Calculator size={16}/>}>Prepayment</Tabs.Tab>}{allowedScenarios.includes("metals")&&<Tabs.Tab value="metals" leftSection={<Coins size={16}/>}>Gold & silver</Tabs.Tab>}{allowedScenarios.includes("fixed")&&<Tabs.Tab value="fixed" leftSection={<Landmark size={16}/>}>Fixed income</Tabs.Tab>}</Tabs.List>{allowedScenarios.includes("property")&&<Tabs.Panel value="property" pt="lg">{visited.includes("property")&&<Property/>}</Tabs.Panel>}{allowedScenarios.includes("prepay")&&<Tabs.Panel value="prepay" pt="lg">{visited.includes("prepay")&&<Prepay/>}</Tabs.Panel>}{allowedScenarios.includes("metals")&&<Tabs.Panel value="metals" pt="lg">{visited.includes("metals")&&<Metals/>}</Tabs.Panel>}{allowedScenarios.includes("fixed")&&<Tabs.Panel value="fixed" pt="lg">{visited.includes("fixed")&&<FixedIncome/>}</Tabs.Panel>}</Tabs></Stack>;
}
