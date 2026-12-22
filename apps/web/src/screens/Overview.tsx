import { useToolVisibility } from "../components/ScenarioControls";
import { useContext, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Accordion, Alert, Button, Divider, Group, Paper, Select, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { ArrowRight, Wallet, CalendarRange } from "lucide-react";
import { homeInsights } from "../homeInsights";
import { Money, MoneyPrivacy } from "@wealth/ui";
import { paise } from "@wealth/domain";
import { cashFlowMonth, QUICK_SETUP_PLAN_SOURCE } from "@wealth/engine";
import { db } from "../db";
import { overview, recordedOverviewStatus, today, wealthData } from "../wealth";
import { HistoryChart } from "../components/Charts";
import { AllocationExplorer } from "../components/AllocationExplorer";
import { QuickBalancesButton } from "../components/QuickBalances";
import { WealthProvenance } from "../components/WealthProvenance";

type Target = "registry"|"backup"|"history"|"portfolio"|"financial_planning"|"actual_transactions"|"monthly_budget"|"explore"|"monthly_book"|"monthly_review"|"resilience";
type Props = {onNavigate:(tab:Target)=>void;onStart?:()=>void;onOwnershipChange?:(profileId:string)=>void};

export function Overview(props:Props) {
  const masked=useContext(MoneyPrivacy);
  if(masked)return <Stack><Title order={2}>Wealth overview</Title><Paper withBorder p="lg"><Text c="dimmed">Net worth</Text><div className="home-value" data-testid="net-worth"><span aria-label="Balance hidden">••••</span></div></Paper></Stack>;
  return <VisibleHome {...props}/>;
}

function VisibleHome({onNavigate,onStart,onOwnershipChange}:Props) {
  const {enabled,explore:advanced}=useToolVisibility();
  const data=useLiveQuery(wealthData);
  const flows=useLiveQuery(()=>db.cashFlowRecords.toArray());
  const [profileId,setProfileId]=useState("");
  const [calculation,setCalculation]=useState(false);
  if(!data)return <Text role="status">Opening your financial picture…</Text>;
  const date=today();
  const selected=data.profiles.some(p=>p.id===profileId)?profileId:"";
  let n:ReturnType<typeof overview>;
  try { n=overview(data,date,selected||undefined,calculation); }
  catch { return <Stack><Title order={2}>Wealth overview</Title><Alert color="red" title="Totals unavailable">Review recorded balances in My Money.</Alert><Button onClick={()=>onNavigate("registry")}>Review balances</Button></Stack>; }
  const c=n.completeness;
  const {assetsKnown,debtsKnown,estimated,partial,stale}=recordedOverviewStatus(data,n);
  const anyKnown=assetsKnown||debtsKnown;
  const hasRecords=data.assets.some(a=>!a.deletedAt)||data.liabilities.some(l=>!l.deletedAt);
  const cashLines=n.lines.filter(l=>l.rootClassKey==="cash"||l.classKey==="cash");
  const cash=cashLines.reduce((sum,l)=>sum+BigInt(l.value),0n);
  const cashValue=Number.isSafeInteger(Number(cash))?paise(Number(cash)):null;
  let monthly:ReturnType<typeof cashFlowMonth>|null=null;
  let plan:ReturnType<typeof cashFlowMonth>|null=null;
  let planError=false;
  let monthlyError=false;
  let monthlyOutgo:typeof n.netWorth|null=null;
  if(!selected&&flows) {
    try { plan=cashFlowMonth(flows,date.slice(0,7),"monthly_plan"); } catch { planError=true; }
    try {
      const actual=cashFlowMonth(flows.filter(r=>r.date<=date),date.slice(0,7),"actual");
      const result=actual.rows.some(r=>r.kind!=="transfer")?actual:plan;
      if(!result)throw new Error("Monthly plan unavailable.");
      if(result.rows.some(r=>r.kind!=="transfer")){
        monthlyOutgo=result.rows.some(r=>["expense","tax","debt_payment"].includes(r.kind))?paise(Number(BigInt(result.expense)+BigInt(result.tax)+BigInt(result.debt))):null;
        monthly=result;
      }
    }
    catch {monthlyError=true;}
  }
  const startingPlan=monthly?.mode==="monthly_plan"&&monthly.rows.some(r=>r.source===QUICK_SETUP_PLAN_SOURCE);
  const startingPlanComplete=startingPlan&&["income","expense","debt_payment"].every(k=>monthly?.rows.some(r=>r.kind===k));
  const movementKnown=!!monthly?.rows.some(r=>r.kind==="income")&&monthlyOutgo!==null&&(!startingPlan||startingPlanComplete);
  const history=!selected?data.snapshots.filter(s=>s.date<=date):[];
  const assetById=new Map(data.assets.map(a=>[a.id,a]));
  const liquidLines=n.lines.filter(l=>assetById.get(l.assetId)?.liquidity==="liquid");
  const liquidCash=cashLines.filter(l=>assetById.get(l.assetId)?.liquidity==="liquid");
  const cashTotal=liquidCash.reduce((sum,l)=>sum+BigInt(l.value),0n);
  const coverageCash=liquidCash.length&&Number.isSafeInteger(Number(cashTotal))&&!liquidCash.some(l=>l.value<0)
    ?paise(Number(cashTotal)):null;
  const insights=homeInsights({
    profile:Boolean(selected), incomplete:partial, stale, cashStale:liquidCash.some(l=>l.stale),
    staleLinked:c.stale.some(id=>data.portfolio.links.some(l=>l.assetId===id&&!l.deletedAt)),
    cash:coverageCash, debt:n.totalLiabilities, plan, planError, monthly, monthlyError, flowsLoaded:flows!==undefined,
  });
  const nextBase=!advanced&&insights.next.target==="explore"?selected?{target:"registry" as const,label:"Review records",description:"Household budgets are not assigned to this owner."}:{target:"monthly_review" as const,label:"Review my month",description:"Keep your balances and monthly records up to date."}:insights.next;
  const next=!enabled("resilience")&&nextBase.target==="monthly_budget"&&nextBase.description.includes("how long your cash")?{...nextBase,description:"Review regular spending and monthly commitments."}:nextBase.target==="explore"?{...nextBase,description:"Open your enabled financial tools without changing records."}:nextBase;
  const nextTarget=next.target;
  const basicAction=onStart??(()=>onNavigate("registry"));
  const stat=(label:string,value:typeof n.netWorth|null,hint?:string)=><div className="home-stat">
    <Text c="dimmed" size="sm">{label}</Text><div className="home-stat-value">{value===null?"Not recorded":<Money value={value}/>}</div>
    {hint&&<Text size="xs" c="dimmed">{hint}</Text>}
  </div>;
  return <Stack gap="lg">
    <div className="app-header" style={{marginBottom:0}}><div><Title order={2}>Wealth overview</Title><Text size="sm" c="dimmed">Your recorded financial picture · {date}</Text></div>
      {(data.profiles.length>1||data.ownerships.some(o=>!o.deletedAt))&&<Select aria-label="Economic ownership" value={selected||"all"} onChange={v=>{const id=v==="all"||!v?"":v;setProfileId(id);onOwnershipChange?.(id);}}
        data={[{value:"all",label:"All household records"},...data.profiles.map(p=>({value:p.id,label:p.name}))]}/>}
    </div>
    <section className="home-hero" aria-label="Financial summary">
      <Text size="sm" c="dimmed" fw={600}>Recorded net worth</Text>
      <div className="home-value" data-testid="net-worth">{anyKnown?<Money value={n.netWorth}/>:"Not recorded"}</div>
      <Text size="sm" c="dimmed">What you own minus what you owe. Only entered, eligible balances are counted.</Text>
      {anyKnown&&<WealthProvenance data={data} result={n} profileId={selected} opened={calculation} onOpenChange={setCalculation} onReview={enabled("portfolio")?()=>onNavigate("portfolio"):undefined} onRegistry={()=>onNavigate("registry")}/>}
      <Divider my="md"/>
      <SimpleGrid cols={3} spacing={{base:"xs",sm:"md"}}>
        {stat("What you own",assetsKnown?n.totalAssets:null)}
        {stat("What you owe",debtsKnown?n.totalLiabilities:null)}
        {stat("Cash & bank",cashLines.length?cashValue:null)}
      </SimpleGrid>
      {(partial||estimated||stale)&&<Text size="sm" c="dimmed" mt="md">{partial?"Some balances are excluded or incomplete. ":""}{estimated?"Starting estimates may omit other money or loans. ":""}{stale?"Some records are older than 90 days.":""}</Text>}
    </section>
    {!hasRecords&&!selected?<Paper withBorder p="lg" radius="lg">
      <Stack gap="xs"><Title order={3} size="h4">Start with what you know</Title>
        <Text size="sm" c="dimmed">A bank balance, an FD or a loan is enough to begin. You can fill in the rest later.</Text>
        <Group><Button onClick={basicAction} rightSection={<ArrowRight size={16}/>}>{onStart?"Quick setup":"Add first balance"}</Button>
          <Button variant="subtle" onClick={()=>onNavigate("backup")}>Import or restore</Button>{enabled("resilience")&&<Button variant="subtle" onClick={()=>onNavigate("resilience")}>Explore my financial cushion</Button>}</Group>
      </Stack>
    </Paper>:<Paper component="section" aria-label="What your money means" withBorder p="md" radius="lg">
      <Stack gap="md">
        <div><Title order={3} size="h4">What your money means</Title>{selected&&<Text size="sm" c="dimmed">Based on this owner's recorded share.</Text>}</div>
        <Paper className="home-next" withBorder p="md" radius="md">
          <Stack gap="xs">
            <Text fw={650}>One useful next step</Text>
            <Text size="sm" c="dimmed">{next.description}</Text>
            <Group gap="xs" align="center">
              {nextTarget==="update_balances"?<QuickBalancesButton variant="filled"/>:<Button rightSection={<ArrowRight size={16}/>} onClick={()=>onNavigate(nextTarget)}>{next.label}</Button>}
            </Group>
          </Stack>
        </Paper>
        <Group gap="xs" className="home-maintenance">
          {nextTarget!=="update_balances"&&!selected&&hasRecords&&<QuickBalancesButton variant="subtle"/>}
          {nextTarget!=="monthly_review"&&!selected&&hasRecords&&<Button variant="light" onClick={()=>onNavigate("monthly_review")} leftSection={<CalendarRange size={16}/>}>Review my month</Button>}
          {anyKnown&&<Button variant="subtle" onClick={()=>onNavigate("monthly_book")}>Open monthly wealth book</Button>}
          {nextTarget!=="registry"&&nextTarget!=="update_balances"&&<Button variant="subtle" onClick={()=>onNavigate("registry")}>Review records</Button>}
        </Group>
        <SimpleGrid cols={{base:1,sm:2}} spacing="sm">
          <div className="home-insight"><Group gap={8} wrap="nowrap"><Wallet size={20} aria-hidden="true"/><Text fw={600} size="sm">Money marked liquid</Text></Group>
            <div className="home-stat-value" data-testid="insight-liquid">{liquidLines.length?<Money value={n.byLiquidity.liquid}/>:"Not recorded"}</div>
            <Text size="xs" c="dimmed">Recorded liquid assets only. Access may be restricted or earmarked; this is not guaranteed spendable cash.</Text>
          </div>
          {enabled("resilience")&&<div className="home-insight"><Group gap={8} wrap="nowrap"><CalendarRange size={20} aria-hidden="true"/><Text fw={600} size="sm">Cash & bank spending coverage</Text></Group>
            {insights.coverage!==null?<><div className="home-stat-value" data-testid="insight-coverage">{insights.coverage>0&&insights.coverage<.1?"Less than 0.1 months":insights.coverage.toLocaleString("en-IN",{minimumFractionDigits:1,maximumFractionDigits:1})+" months"}</div>
              <Text size="sm">Liquid cash & bank: <Money value={coverageCash!}/> · Recorded planned monthly outgo: <Money value={plan!.outgo}/></Text>
              <Text size="xs" c="dimmed">Illustrative coverage at your {plan!.month} budget. Missing expenses, tax, loan payments and earmarked funds may reduce it. Excludes investments and other assets.</Text></>:<Text size="sm" c="dimmed" data-testid="insight-coverage-unavailable">{insights.coverageReason}</Text>}
            {!selected&&<Button variant="subtle" size="compact-sm" onClick={()=>onNavigate("resilience")}>Explore my financial cushion</Button>}
          </div>}
          {insights.operating&&<div className="home-insight"><Text fw={600} size="sm">{insights.operating.mode==="actual"?"Recorded income less outgo":"Planned income less outgo"}</Text>
            <div className="home-stat-value" data-testid="insight-operating"><Money value={insights.operating.value}/></div>
            <Text size="xs" c="dimmed">{insights.operating.mode==="actual"?"Recorded entries this month to date; not a full-month forecast.":"Monthly budget assumptions, not actual cash movement."} Before investments and withdrawals; only recorded amounts.</Text>
          </div>}
        </SimpleGrid>
      </Stack>
    </Paper>}
    {monthly&&<Paper withBorder p="lg" radius="lg">
      <Title order={3} size="h4">{monthly.mode==="actual"?"Money this month":"Your monthly plan"}</Title><Text size="sm" c="dimmed" mb="md">{monthly.mode==="actual"?"Recorded transactions for ":"Budget assumptions for "}{date.slice(0,7)}. {monthly.mode==="actual"?"Amounts may be incomplete.":"No actual transactions are recorded for this month; these are not actual balances."}</Text>
      <SimpleGrid cols={{base:2,md:3}}>
        {stat("Income",monthly.rows.some(r=>r.kind==="income")?monthly.income:null)}
        {stat("Spending, tax & loan payments",monthlyOutgo)}
        {stat(monthly.mode==="actual"?"Recorded cash movement":"Planned cash movement",movementKnown?monthly.cashSurplus:null,!movementKnown?"Record income and outgo to compare them.":startingPlan?"Only entered amounts; missing tax or other outgo may affect this estimate.":"Includes recorded investing and withdrawals; missing entries may affect this amount.")}
      </SimpleGrid>
      <Button variant="subtle" mt="sm" onClick={()=>onNavigate(monthly.mode==="monthly_plan"?"monthly_budget":"actual_transactions")}>View income and spending</Button>
    </Paper>}
    {monthlyError&&<Alert color="orange">Monthly amounts could not be calculated. <Button variant="subtle" onClick={()=>onNavigate(planError?"monthly_budget":"actual_transactions")}>Review entries</Button></Alert>}
    {n.allocation.length>0&&<AllocationExplorer key={selected} data={data} result={n}/>}
    {anyKnown&&<Paper withBorder p="lg" radius="lg">
      <Title order={3} size="h4">Your wealth journey</Title>
      {history.length>=2?<><Text size="sm" c="dimmed">Recorded balance changes, not investment returns.</Text><HistoryChart rows={history}/></>:
        <Text size="sm" c="dimmed">{selected?"History is available for household records.":"Save dated balances over time to see how your wealth changes."}</Text>}
      <Group mt="sm"><Button variant="subtle" onClick={()=>onNavigate("history")}>View wealth history</Button></Group>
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
    {advanced&&<Paper withBorder p="md" radius="lg"><Group justify="space-between"><div><Text fw={650}>Curious about your financial future?</Text><Text c="dimmed" size="sm">Open your enabled financial tools without changing your records.</Text></div><Button variant="light" rightSection={<ArrowRight size={16}/>} onClick={()=>onNavigate("explore")}>Explore possibilities</Button></Group></Paper>}
  </Stack>;
}
