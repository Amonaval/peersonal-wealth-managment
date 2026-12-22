import { useState } from "react";
import { Alert,Button,Collapse,Group,NumberInput,Paper,SimpleGrid,Stack,Text,Title } from "@mantine/core";
import { fromRupees,paise,type CashFlowRecord,type Paise } from "@wealth/domain";
import { cashFlowMonth,reserveScenario } from "@wealth/engine";
import { Money } from "@wealth/ui";
import { overview,recordedOverviewStatus,today,type wealthData } from "../wealth";

type V=number|string;
type Data=Awaited<ReturnType<typeof wealthData>>;
const amount=(v:V)=>{if(v===""||!Number.isFinite(Number(v))||Number(v)<0)throw new Error("Enter nonnegative amounts, or clear the scenario.");return fromRupees(Number(v));};
function total(lines:ReturnType<typeof overview>["lines"]):Paise|null{
 if(!lines.length||lines.some(l=>l.value<0))return null;
 const value=Number(lines.reduce((sum,l)=>sum+BigInt(l.value),0n));
 return Number.isSafeInteger(value)?paise(value):null;
}
export function Resilience({data,flows}:{data:Data|undefined;flows:CashFlowRecord[]|undefined}){
 const [reserve,setReserve]=useState<V>(""),[outgo,setOutgo]=useState<V>(""),[income,setIncome]=useState<V>(0),[expense,setExpense]=useState<V>(0),[months,setMonths]=useState<V>("");
 const [expanded,setExpanded]=useState(false);
 const date=today(),month=date.slice(0,7);
 let cash:Paise|null=null,other:Paise|null=null,cashStale=false,budget:Paise|null=null,budgetTax:Paise|null=null,sourceError=false,planError=false,partial=false,older=false,debtMissing=false,dates="";
 if(data)try{
  const n=overview(data,date),status=recordedOverviewStatus(data,n);
  const assets=new Map(data.assets.map(a=>[a.id,a]));
  const liquid=n.lines.filter(l=>assets.get(l.assetId)?.liquidity==="liquid");
  const bank=liquid.filter(l=>l.rootClassKey==="cash"||l.classKey==="cash");
  cash=total(bank);other=total(liquid.filter(l=>!bank.includes(l)));
  cashStale=bank.some(l=>l.stale);partial=status.partial;older=liquid.some(l=>l.stale);
  const ds=liquid.map(l=>l.valuationAsOf).sort();
  dates=ds.length?ds[0]===ds.at(-1)?ds[0]!:ds[0]+" to "+ds.at(-1):"";
  if(flows)try{
   const b=cashFlowMonth(flows,month,"monthly_plan");
   if(b.rows.some(r=>(r.kind==="expense"&&r.essential)||r.kind==="debt_payment"))budget=b.essentialOutgo;
   if(b.rows.some(r=>r.kind==="tax"))budgetTax=b.tax;
   debtMissing=n.totalLiabilities>0&&!b.rows.some(r=>r.kind==="debt_payment");
  }catch{planError=true;}
 }catch{sourceError=true;}
 let result:ReturnType<typeof reserveScenario>|null=null,error="";
 if(reserve!==""&&outgo!=="")try{
  result=reserveScenario({liquidReserve:amount(reserve),essentialMonthly:amount(outgo),remainingIncome:amount(income),extraExpense:amount(expense),months:months===""?0:Number(months)});
 }catch(e){error=(e as Error).message;}
 function clear(){setReserve("");setOutgo("");setIncome(0);setExpense(0);setMonths("");setExpanded(false);}
 const coverage=result?.reserveCoverage??null;
 return <Paper withBorder p="lg" radius="md"><Stack gap="md">
  <div><Title order={3}>How long can my household manage without income?</Title><Text size="sm" c="dimmed">Explore your financial cushion if earnings stop. This is a private, unsaved scenario, not a prediction.</Text></div>
  <Paper withBorder p="md" radius="md"><Stack gap="xs">
   <Text fw={600}>Start with your recorded household money</Text>
   <SimpleGrid cols={{base:1,sm:2}}><div><Text size="sm" c="dimmed">Cash & bank marked liquid</Text><Text fw={650} size="lg">{cash===null?"Not available":<Money value={cash}/>}</Text></div><div><Text size="sm" c="dimmed">Other assets marked liquid (including investments)</Text><Text fw={650} size="lg">{other===null?"Not available":<Money value={other}/>}</Text></div></SimpleGrid>
   {dates&&<Text size="xs" c="dimmed">Recorded valuation dates: {dates}</Text>}
   {!data?<Text size="sm">Opening recorded balances…</Text>:sourceError?<Alert color="orange">Recorded totals unavailable; enter confirmed amounts yourself.</Alert>:<Text size="sm" c="dimmed">Liquidity labels are not guaranteed access. Exclude money earmarked for other goals, blocked accounts, or funds you cannot use in time. Other assets may need to be sold first.</Text>}
   {(partial||older)&&<Alert color="yellow">Some records are incomplete or older. Review balances before relying on them.</Alert>}
   <Button variant="light" disabled={cash===null||cashStale} onClick={()=>{if(cash!==null)setReserve(cash/100);}}>Use recorded cash & bank as starting amount</Button>
   <Text size="sm" c="dimmed">Expenses marked essential + loan payments in {month} budget: {budget===null?"Not available":<Money value={budget}/>}</Text>
   {budgetTax!==null&&<Text size="sm" c="dimmed">Recorded planned tax: <Money value={budgetTax}/> (not included above). Include only tax or other commitments that still apply in this scenario.</Text>}
   {planError&&<Text size="sm" c="orange">Budget could not be calculated. Enter your own estimate.</Text>}
   {debtMissing&&<Text size="sm" c="orange">Debt is recorded but no loan payment is in this budget. Include applicable repayments yourself.</Text>}
   <Button variant="light" disabled={budget===null||debtMissing} onClick={()=>{if(budget!==null)setOutgo(budget/100);}}>Use recorded essential outgo as starting amount</Button>
  </Stack></Paper>
  <SimpleGrid cols={{base:1,sm:2}}>
   <NumberInput label="Money I can actually use (₹)" description="Confirm or edit usable reserves; include only money available for this household." value={reserve} onChange={setReserve} min={0} decimalScale={2} thousandSeparator="," thousandsGroupStyle="lakh" hideControls clampBehavior="none"/>
   <NumberInput label="Essential monthly spending (₹)" description="Include food, bills, rent, loan payments, required premiums and other commitments or tax due; avoid double counting." value={outgo} onChange={setOutgo} min={0} decimalScale={2} thousandSeparator="," thousandsGroupStyle="lakh" hideControls clampBehavior="none"/>
  </SimpleGrid>
  <Button variant="subtle" onClick={()=>setExpanded(x=>!x)} aria-expanded={expanded}>{expanded?"Hide stress assumptions":"What if some income continues or an extra expense occurs?"}</Button>
  <Collapse in={expanded}><SimpleGrid cols={{base:1,sm:3}}>
   <NumberInput label="Remaining monthly income (₹)" value={income} onChange={setIncome} min={0} decimalScale={2} thousandSeparator="," thousandsGroupStyle="lakh" hideControls clampBehavior="none"/>
   <NumberInput label="One-off unexpected expense (₹)" value={expense} onChange={setExpense} min={0} decimalScale={2} thousandSeparator="," thousandsGroupStyle="lakh" hideControls clampBehavior="none"/>
   <NumberInput label="Months to test (optional)" value={months} onChange={setMonths} min={0} max={60} allowDecimal={false} hideControls clampBehavior="none"/>
  </SimpleGrid></Collapse>
  {error?<Alert color="red">{error}</Alert>:result?<Paper withBorder p="lg" radius="md" bg="var(--mantine-color-default-hover)"><Stack gap="xs">
   <Text size="sm" fw={600}>Estimated reserve coverage</Text>
   <Title order={2} data-testid="reserve-coverage">{coverage===null?"No ongoing reserve draw":coverage>0&&coverage<0.1?"Less than 0.1 months":coverage?.toLocaleString("en-IN",{minimumFractionDigits:1,maximumFractionDigits:1})+" months"}</Title>
   <Text size="sm">After one-off expense: <Money value={result.availableAfterExpense}/> · Monthly reserve use: <Money value={result.monthlyDraw}/></Text>
   {result.immediateGap>0&&<Alert color="orange">Immediate expense shortfall: <Money value={result.immediateGap}/></Alert>}
   {months!==""&&<SimpleGrid cols={{base:1,sm:2}}><div><Text size="sm" c="dimmed">Money required for {months} months</Text><Text fw={650}><Money value={result.reserveTarget}/></Text></div><div><Text size="sm" c="dimmed">Additional money needed</Text><Text fw={650} data-testid="reserve-shortfall"><Money value={result.reserveGap}/></Text></div></SimpleGrid>}
   <Text size="xs" c="dimmed">Assumes steady spending and remaining income (<Money value={amount(income)}/> per month), one-off expense <Money value={amount(expense)}/>, no returns, borrowing, inflation or future changes. Actual access and expenses can differ.</Text>
  </Stack></Paper>:<Text role="status" c="dimmed" size="sm">Enter both amounts to see coverage. Blank means unknown; enter zero only when confirmed.</Text>}
  <Group justify="flex-end"><Button variant="subtle" onClick={clear}>Clear scenario</Button></Group>
 </Stack></Paper>;
}
