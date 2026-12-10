import { useContext, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Accordion, Alert, Button, Divider, Group, Paper, Select, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { ArrowRight, ChevronDown, Plus } from "lucide-react";
import { Money, MoneyPrivacy, ShareBar } from "@wealth/ui";
import { paise } from "@wealth/domain";
import { cashFlowMonth } from "@wealth/engine";
import { db } from "../db";
import { overview, today, wealthData } from "../wealth";
import { AllocationChart, HistoryChart } from "../components/Charts";
import { WealthProvenance } from "../components/WealthProvenance";

type Target = "registry"|"backup"|"history"|"portfolio"|"financial_planning"|"explore";
type Props = {onNavigate:(tab:Target)=>void;onStart?:()=>void};

export function Overview(props:Props) {
  const masked=useContext(MoneyPrivacy);
  if(masked)return <Stack><Title order={2}>Wealth overview</Title><Paper withBorder p="lg"><Text c="dimmed">Net worth</Text><div className="home-value" data-testid="net-worth"><span aria-label="Balance hidden">••••</span></div></Paper></Stack>;
  return <VisibleHome {...props}/>;
}

function VisibleHome({onNavigate,onStart}:Props) {
  const data=useLiveQuery(wealthData);
  const flows=useLiveQuery(()=>db.cashFlowRecords.toArray());
  const [profileId,setProfileId]=useState("");
  const [expanded,setExpanded]=useState("");
  const [calculation,setCalculation]=useState(false);
  if(!data)return <Text role="status">Opening your financial picture…</Text>;
  const date=today();
  const selected=data.profiles.some(p=>p.id===profileId)?profileId:"";
  let n:ReturnType<typeof overview>;
  try { n=overview(data,date,selected||undefined,calculation); }
  catch { return <Stack><Title order={2}>Wealth overview</Title><Alert color="red" title="Totals unavailable">Review recorded balances in My Money.</Alert><Button onClick={()=>onNavigate("registry")}>Review balances</Button></Stack>; }
  const c=n.completeness;
  const names=new Map(data.classes.map(a=>[a.key,a.name]));
  const assetsKnown=n.lines.length>0;
  const debtsKnown=n.contributions.some(x=>x.subjectType==="liability"&&x.status==="included");
  const anyKnown=assetsKnown||debtsKnown;
  const hasRecords=data.assets.some(a=>!a.deletedAt)||data.liabilities.some(l=>!l.deletedAt);
  const estimated=n.contributions.some(x=>x.status==="included"&&x.kind==="estimated")||data.liabilities.some(l=>!l.deletedAt&&l.source==="quick setup estimate");
  const partial=c.unvalued.length+c.unowned.length+n.portfolioIssues.length>0;
  const stale=c.stale.length+c.staleLiabilities.length>0;
  const cashLines=n.lines.filter(l=>l.rootClassKey==="cash"||l.classKey==="cash");
  const cash=cashLines.reduce((sum,l)=>sum+BigInt(l.value),0n);
  const cashValue=Number.isSafeInteger(Number(cash))?paise(Number(cash)):null;
  let monthly:ReturnType<typeof cashFlowMonth>|null=null;
  let monthlyError=false;
  let monthlyOutgo:typeof n.netWorth|null=null;
  if(!selected&&flows) {
    try {
      const actual=cashFlowMonth(flows.filter(r=>r.date<=date),date.slice(0,7),"actual");
      const result=actual.rows.some(r=>r.kind!=="transfer")?actual:cashFlowMonth(flows,date.slice(0,7),"monthly_plan");
      if(result.rows.some(r=>r.kind!=="transfer")){
        monthlyOutgo=result.rows.some(r=>["expense","tax","debt_payment"].includes(r.kind))?paise(Number(BigInt(result.expense)+BigInt(result.tax)+BigInt(result.debt))):null;
        monthly=result;
      }
    }
    catch {monthlyError=true;}
  }
  const history=!selected?data.snapshots.filter(s=>s.date<=date):[];
  const chartable=n.allocation.some(a=>a.value>0)&&n.allocation.every(a=>a.value>=0);
  const largest=n.allocation[0];
  const basicAction=onStart??(()=>onNavigate("registry"));
  const stat=(label:string,value:typeof n.netWorth|null,hint?:string)=><div className="home-stat">
    <Text c="dimmed" size="sm">{label}</Text><div className="home-stat-value">{value===null?"Not recorded":<Money value={value}/>}</div>
    {hint&&<Text size="xs" c="dimmed">{hint}</Text>}
  </div>;
  return <Stack gap="lg">
    <div className="app-header" style={{marginBottom:0}}><div><Title order={2}>Wealth overview</Title><Text size="sm" c="dimmed">Your recorded financial picture · {date}</Text></div>
      {(data.profiles.length>1||data.ownerships.some(o=>!o.deletedAt))&&<Select aria-label="Economic ownership" value={selected||"all"} onChange={v=>{setProfileId(v==="all"||!v?"":v);setExpanded("");}}
        data={[{value:"all",label:"All household records"},...data.profiles.map(p=>({value:p.id,label:p.name}))]}/>}
    </div>
    <section className="home-hero" aria-label="Financial summary">
      <Text size="sm" c="dimmed" fw={600}>Recorded net worth</Text>
      <div className="home-value" data-testid="net-worth">{anyKnown?<Money value={n.netWorth}/>:"Not recorded"}</div>
      <Text size="sm" c="dimmed">What you own minus what you owe. Only entered, eligible balances are counted.</Text>
      {anyKnown&&<WealthProvenance data={data} result={n} profileId={selected} opened={calculation} onOpenChange={setCalculation} onReview={()=>onNavigate("portfolio")} onRegistry={()=>onNavigate("registry")}/>}
      <Divider my="md"/>
      <SimpleGrid cols={{base:2,md:3}} spacing="md">
        {stat("What you own",assetsKnown?n.totalAssets:null)}
        {stat("What you owe",debtsKnown?n.totalLiabilities:null)}
        {stat("Cash & bank",cashLines.length?cashValue:null,"Recorded cash and bank balances")}
      </SimpleGrid>
      {(partial||estimated||stale)&&<Text size="sm" c="dimmed" mt="md">{partial?"Some balances are excluded or incomplete. ":""}{estimated?"Starting estimates may omit other money or loans. ":""}{stale?"Some records are older than 90 days.":""}</Text>}
    </section>
    {!hasRecords&&!selected?<Paper withBorder p="lg" radius="lg">
      <Stack gap="xs"><Title order={3} size="h4">Start with what you know</Title>
        <Text size="sm" c="dimmed">A bank balance, an FD or a loan is enough to begin. You can fill in the rest later.</Text>
        <Group><Button onClick={basicAction} rightSection={<ArrowRight size={16}/>}>{onStart?"Quick setup":"Add first balance"}</Button>
          <Button variant="subtle" onClick={()=>onNavigate("backup")}>Import or restore</Button></Group>
      </Stack>
    </Paper>:<Paper withBorder p="md" radius="lg">
      <Group justify="space-between" align="start">
        <div className="home-row"><Text fw={650}>{partial||stale?"Review your recorded balances":chartable&&largest&&largest.share>=.5? "Most of your recorded assets are in one category":"Keep your financial picture current"}</Text>
          <Text size="sm" c="dimmed">{partial||stale?"Some amounts need attention before you rely on the total.":chartable&&largest&&largest.share>=.5?(names.get(largest.classKey)??largest.classKey)+" represents "+(largest.share*100).toFixed(0)+"% of counted asset value.":"Update estimates when your balances change."}</Text></div>
        <Button variant="light" leftSection={<Plus size={16}/>} onClick={()=>onNavigate("registry")}>Review money</Button>
      </Group>
    </Paper>}
    {n.allocation.length>0&&<Paper withBorder p="lg" radius="lg">
      <Title order={3} size="h4" mb="xs">Where your money is</Title><Text c="dimmed" size="sm" mb="sm">Share of recorded assets, before subtracting loans.</Text>
      <div className={chartable?"home-allocation":undefined}>
        {chartable&&<AllocationChart items={n.allocation.map(a=>({name:names.get(a.classKey)??a.classKey,value:a.value}))}/>}
        <Stack gap={4}>{n.allocation.map(a=><div className="allocation-row" key={a.classKey}>
          <button className="allocation-toggle" aria-expanded={expanded===a.classKey} onClick={()=>setExpanded(expanded===a.classKey?"":a.classKey)}>
            <span>{names.get(a.classKey)??a.classKey}</span><span><Money value={a.value}/>{chartable?" · "+(a.share*100).toFixed(1)+"%":""} <ChevronDown size={14} aria-hidden="true"/></span>
          </button>
          {chartable&&<ShareBar share={a.share}/>}
          {expanded===a.classKey&&<ul>{n.lines.filter(l=>l.rootClassKey===a.classKey).map(l=><li className="home-row" key={l.assetId}>{data.assets.find(x=>x.id===l.assetId)?.name}: <Money value={l.value}/> · {l.valuationAsOf}{l.stale?" (older value)":""}</li>)}</ul>}
        </div>)}</Stack>
      </div>
    </Paper>}
    {monthly&&<Paper withBorder p="lg" radius="lg">
      <Title order={3} size="h4">{monthly.mode==="actual"?"Money this month":"Your monthly plan"}</Title><Text size="sm" c="dimmed" mb="md">{monthly.mode==="actual"?"Recorded transactions for ":"Budget assumptions for "}{date.slice(0,7)}. {monthly.mode==="actual"?"Amounts may be incomplete.":"No actual transactions are recorded for this month; these are not actual balances."}</Text>
      <SimpleGrid cols={{base:2,md:3}}>
        {stat("Income",monthly.rows.some(r=>r.kind==="income")?monthly.income:null)}
        {stat("Spending, tax & loan payments",monthlyOutgo)}
        {stat(monthly.mode==="actual"?"Recorded cash movement":"Planned cash movement",monthly.cashSurplus,"Includes investing and withdrawals in this view")}
      </SimpleGrid>
      <Button variant="subtle" mt="sm" onClick={()=>onNavigate("financial_planning")}>View income and spending</Button>
    </Paper>}
    {monthlyError&&<Alert color="orange">Monthly amounts could not be calculated. <Button variant="subtle" onClick={()=>onNavigate("financial_planning")}>Review entries</Button></Alert>}
    {anyKnown&&<Paper withBorder p="lg" radius="lg">
      <Title order={3} size="h4">Your wealth journey</Title>
      {history.length>=2?<><Text size="sm" c="dimmed">Recorded balance changes, not investment returns.</Text><HistoryChart rows={history}/></>:
        <Text size="sm" c="dimmed">{selected?"History is available for household records.":"Save dated balances over time to see how your wealth changes."}</Text>}
      <Button variant="subtle" mt="sm" onClick={()=>onNavigate("history")}>View wealth history</Button>
    </Paper>}
    {anyKnown&&<Accordion variant="contained">
      <Accordion.Item value="details"><Accordion.Control>More about your financial picture</Accordion.Control><Accordion.Panel>
        <Stack gap="sm">
          <SimpleGrid cols={{base:1,sm:3}}>
            {stat("Marked liquid",n.lines.some(l=>data.assets.find(a=>a.id===l.assetId)?.liquidity==="liquid")?n.byLiquidity.liquid:null)}
            {stat("Marked semi-liquid",n.lines.some(l=>data.assets.find(a=>a.id===l.assetId)?.liquidity==="semi_liquid")?n.byLiquidity.semi_liquid:null)}
            {stat("Marked illiquid",n.lines.some(l=>data.assets.find(a=>a.id===l.assetId)?.liquidity==="illiquid")?n.byLiquidity.illiquid:null)}
          </SimpleGrid>
          <Text size="sm" c="dimmed">Liquidity is a recorded classification, not a guarantee of available cash. {c.unvalued.length} unvalued assets, {c.stale.length} older asset values, {c.staleLiabilities.length} older loan balances, {c.unowned.length} without assigned ownership in this view.</Text>
          {n.portfolioIssues.length>0&&<Alert color="orange">{n.portfolioIssues.join(" · ")}</Alert>}
          {data.portfolio.links.some(l=>!l.deletedAt)&&<Text size="sm">Linked holdings replace manual balances. Unlinked positions are not added.</Text>}
        </Stack>
      </Accordion.Panel></Accordion.Item>
    </Accordion>}
    <Paper withBorder p="md" radius="lg"><Group justify="space-between"><div><Text fw={650}>Curious about your financial future?</Text><Text c="dimmed" size="sm">Explore a home purchase, investing or retirement without changing your records.</Text></div><Button variant="light" rightSection={<ArrowRight size={16}/>} onClick={()=>onNavigate("explore")}>Explore possibilities</Button></Group></Paper>
  </Stack>;
}
