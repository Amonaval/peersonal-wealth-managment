import { useToolVisibility } from "../components/ScenarioControls";
import { useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Alert, Box, Button, Card, Group, Stack, Text, TextInput, Title, UnstyledButton, Checkbox } from "@mantine/core";
import { ArrowRight, ArrowLeft, ShieldCheck, ChevronDown } from "lucide-react";
import { Money } from "@wealth/ui";
import { paise, type AssetClassDef } from "@wealth/domain";
import { fields, preview, readAmount, monthlyPlanDraft, type Amounts } from "../firstValue";
import { saveStartingBalances } from "../firstRun";
import { overview, recordedOverviewStatus, today, wealthData } from "../wealth";
import { AppUpdate } from "../components/AppUpdate";
import "./first-value.css";

import { playgroundOverviewUrl } from "../playground";

function WelcomePreview() {
  return <section className="welcome-preview" aria-label="Illustrative financial overview">
    <Group justify="space-between" gap="xs" wrap="wrap">
      <Text fw={650} size="sm">Your money at a glance</Text>
      <span className="welcome-example-label">Example only</span>
    </Group>
    <Text size="sm" c="dimmed" mt="lg">Net worth · what you own minus what you owe</Text>
    <Text className="welcome-net-worth" data-testid="welcome-example-net-worth">₹1,20,000</Text>
    <div className="welcome-metrics">
      <div><Text size="xs" c="dimmed">What you own</Text><Text fw={650}>₹1,50,000</Text></div>
      <div><Text size="xs" c="dimmed">What you owe</Text><Text fw={650}>₹30,000</Text></div>
    </div>
    <Text size="sm" fw={600} mt="lg" mb={6}>Where your money sits</Text>
    <div className="welcome-allocation" aria-hidden="true"><span/><span/></div>
    <div className="welcome-legend">
      <Group gap={6} wrap="nowrap"><span className="welcome-dot cash" aria-hidden="true"/><Text size="sm">Bank savings</Text></Group><Text size="sm" fw={600}>₹50,000</Text>
      <Group gap={6} wrap="nowrap"><span className="welcome-dot deposits" aria-hidden="true"/><Text size="sm">Fixed deposits</Text></Group><Text size="sm" fw={600}>₹1,00,000</Text>
    </div>
    <Text size="xs" c="dimmed" mt="md">Fictional balances to show how Swadhan works. Nothing here is saved to your records.</Text>
  </section>;
}

function RecordedWelcomePreview() {
  const result=useLiveQuery(async()=>{
    try {
      const data=await wealthData(),date=today(),n=overview(data,date);
      return {n,date,...recordedOverviewStatus(data,n)};
    } catch {return null;}
  });
  return <section className="welcome-preview" aria-label="Your recorded financial overview">
    <Group justify="space-between" gap="xs"><Text fw={650}>Your money at a glance</Text><span className="welcome-example-label">Your records</span></Group>
    {result===undefined?<Text role="status" mt="md">Opening your recorded picture…</Text>:result===null?<Alert color="red" mt="md">Totals unavailable. Continue to your workspace to review records.</Alert>:<>
      <Text size="sm" c="dimmed" mt="md">Recorded net worth · {result.date}</Text>
      <Text className="welcome-net-worth" data-testid="welcome-recorded-net-worth">{result.assetsKnown||result.debtsKnown?<Money value={result.n.netWorth}/>:"Not recorded"}</Text>
      <div className="welcome-metrics">
        <div><Text size="xs" c="dimmed">What you own</Text><Text fw={650}>{result.assetsKnown?<Money value={result.n.totalAssets}/>:"Not recorded"}</Text></div>
        <div><Text size="xs" c="dimmed">What you owe</Text><Text fw={650}>{result.debtsKnown?<Money value={result.n.totalLiabilities}/>:"Not recorded"}</Text></div>
      </div>
      <Text size="sm" c="dimmed" mt="md">Only entered, eligible balances are counted. {result.partial?"Some balances are excluded or incomplete. ":""}{result.estimated?"Starting estimates may omit other money or loans. ":""}{result.stale?"Some records are older than 90 days.":""}</Text>
    </>}
  </section>;
}

export function FirstValue({classes,onExit,onExplore,initialMode="welcome",embedded=false,existing=false,masked=false,onStartPersonal,onToggleMask,onReset}:{classes:AssetClassDef[];onExit:()=>void;onExplore:()=>void;initialMode?:"welcome"|"personal";embedded?:boolean;existing?:boolean;masked?:boolean;onStartPersonal?:()=>void;onToggleMask?:()=>void;onReset?:()=>void}) {
  const {explore:advanced}=useToolVisibility();
  const [mode,setMode]=useState<"welcome"|"personal">(initialMode);
  const [amounts,setAmounts]=useState<Amounts>({});
  const [more,setMore]=useState(false);
  const [showIncome,setShowIncome]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [confirm,setConfirm]=useState(false);
  const [savePlan,setSavePlan]=useState(false);
  const saving=useRef(false);
  const heading=useRef<HTMLHeadingElement>(null);
  const reviewHeading=useRef<HTMLHeadingElement>(null);
  const saveButton=useRef<HTMLButtonElement>(null);

  function move(next:typeof mode) {
    setMode(next);
    setConfirm(false);
    setError("");
    requestAnimationFrame(()=>heading.current?.focus());
  }
  function start() {
    if(embedded){onStartPersonal?.();return;}
    move("personal");
  }
  function change(key:string,value:string) {
    setAmounts(old=>({...old,[key]:value}));
    setSavePlan(false);
    setConfirm(false);
    setError("");
  }
  async function save() {
    if(saving.current||mode!=="personal")return;
    saving.current=true;setBusy(true);setError("");
    try { await saveStartingBalances(amounts,savePlan);onExit(); }
    catch {setError("We could not save your starting records. Nothing was partially saved. Try again or open your workspace to check existing records.");}
    finally {saving.current=false;setBusy(false);}
  }

  const invalid=Object.values(amounts).some(v=>v.trim()!==""&&readAmount(v)===null);
  let result:ReturnType<typeof preview>|null=null;
  if(!invalid){try{result=preview(amounts,classes,today());}catch{/* show a clear warning below */}}
  const known=fields.some(f=>readAmount(amounts[f.key])!==null)||readAmount(amounts.debt)!==null;
  const income=readAmount(amounts.income), spending=readAmount(amounts.spending), bank=readAmount(amounts.cash);
  let planRows:ReturnType<typeof monthlyPlanDraft>=[],planError="";
  try{planRows=monthlyPlanDraft(amounts,today());}catch(e){planError=(e as Error).message;}
  const ready=(!invalid&&!!result&&(known||savePlan&&planRows.length>0)&&(!savePlan||!planError&&planRows.length>0));
  const reviewRows=[...fields,{key:"debt",name:"Outstanding loans"}].flatMap(f=>{
    const value=readAmount(amounts[f.key]);
    return value===null?[]:[{key:f.key,name:f.name,value}];
  });
  const hasMonthlyDraft=Boolean(amounts.income?.trim()||amounts.spending?.trim()||amounts.emi?.trim());
  const hasDraft=Object.values(amounts).some(v=>v.trim()!=="");
  const optionalCount=reviewRows.filter(r=>r.key!=="cash"&&r.key!=="fixed_deposit"&&r.key!=="debt").length;
  const inputFor=(key:string,label:string,description?:string)=><TextInput key={key}
    label={label} description={description} inputMode="decimal" size="md"
    value={amounts[key]??""} placeholder="Not entered" disabled={busy||confirm}
    error={(amounts[key]??"").trim()!==""&&readAmount(amounts[key])===null?"Enter a positive amount or 0.":undefined}
    onChange={e=>change(key,e.currentTarget.value)}/>;

  return <Box className={mode==="welcome"?"first-run-wrap welcome-wrap":"first-run-wrap"}>
    {!embedded&&<><Group justify="space-between" mb="lg">
      <Group gap="xs"><img src="/icon.svg" width={36} height={36} alt="" aria-hidden="true"/><Title order={1} size="h3" aria-label="Swadhan">swadhan.</Title></Group>
      <Group gap={5}><ShieldCheck size={16}/><Text size="xs" c="dimmed">Private & local</Text></Group>
    </Group>
    <AppUpdate canReload={()=>!busy&&(!Object.values(amounts).some(v=>v.trim())||window.confirm("Discard unsaved starting amounts?"))}/></>}
    {mode==="welcome"?<Card withBorder className="first-run-card welcome-card" radius="lg">
      <div className="welcome-layout">
        <Stack className="welcome-intro" gap="md">
          <div>
            <Text size="sm" fw={650} c="dimmed" mb={6}>Your personal money companion</Text>
            <Title ref={heading} tabIndex={-1} order={2} className="first-run-title">{existing?"Welcome back.":"Make sense of your money."}</Title>
            <Text mt="sm" c="dimmed">See where you stand today, track your progress and explore what your future could look like.</Text>
          </div>
          <Group align="flex-start" gap="sm" wrap="nowrap" className="welcome-privacy">
            <ShieldCheck size={24} aria-hidden="true"/>
            <div><Text fw={700}>Your money. Your data. Your control.</Text><Text size="sm">Financial records stay in this browser. No sign-up or bank connection. Your financial records are not uploaded.</Text></div>
          </Group>
          <Stack gap="xs" className="welcome-actions">
            <Button size="md" fullWidth rightSection={<ArrowRight size={18}/>} onClick={existing?onExit:start}>{existing?"Continue my workspace":"Understand my money"}</Button>
            <Button component="a" href={playgroundOverviewUrl} variant="light" size="md" fullWidth>Try a sample household</Button>
            {advanced&&<Button variant="default" fullWidth onClick={onExplore}>Explore a money question</Button>}
            {!existing&&<Button variant="subtle" fullWidth onClick={onExit}>Skip for now</Button>}
            {onReset&&<Button variant="subtle" color="gray" onClick={onReset}>Backup or reset workspace</Button>}
          </Stack>
          {hasDraft&&<Text size="xs" c="dimmed">Your unsaved amounts are kept while you stay on this welcome or setup page. Leaving or reloading discards them.</Text>}
        </Stack>
        {existing?(masked?<section className="welcome-preview" aria-label="Your recorded financial overview"><Text fw={650}>Your local workspace</Text><Text mt="md" c="dimmed">Recorded balances are hidden.</Text><Text className="welcome-net-worth" aria-label="Balance hidden">••••</Text><Button variant="light" onClick={onToggleMask}>Reveal recorded balances</Button></section>:<RecordedWelcomePreview/>):<WelcomePreview/>}
      </div>
      <Text className="welcome-trust" size="sm" ta="center">Keep a backup before clearing browser data or changing devices. Encrypted backup is available; live browser records are not encrypted by Swadhan.</Text>
    </Card>:<Card withBorder className="first-run-card" padding="lg" radius="lg">
      <Stack gap="md">
        <Group justify="space-between" align="center">
          <UnstyledButton disabled={busy} onClick={()=>move("welcome")}><Group gap={5}><ArrowLeft size={16}/><Text size="sm">Back</Text></Group></UnstyledButton>
          <Text size="xs" c="dimmed">Quick setup · optional</Text>
        </Group>
        <div><Title ref={heading} tabIndex={-1} order={2}>Your money today</Title>
          <Text c="dimmed" size="sm" mt={4}>Even one known amount is enough to begin. See the result as you type, then decide whether to save. Leave unknown amounts blank; use 0 when you have none.</Text></div>
        <Stack gap="sm" aria-label="Starting balances">
          {inputFor("cash","Bank savings (₹)")}
          {inputFor("fixed_deposit","Fixed deposits (₹)")}
          {inputFor("debt","Outstanding loans (₹)","Total still owed, not the monthly EMI.")}
        </Stack>
        {result&&known&&<Box className="first-run-result" aria-live="polite">
          <Text size="sm" c="dimmed">Your wealth preview · not saved</Text>
          <Title order={3} size="h2" data-testid="quick-net-worth"><Money value={result.result.netWorth}/></Title>
          <Group justify="space-between" mt="sm"><Text size="sm">What you own</Text><Text fw={600}>{reviewRows.some(r=>r.key!=="debt")?<Money value={result.result.totalAssets}/>:"Not entered"}</Text></Group>
          <Group justify="space-between"><Text size="sm">What you owe</Text><Text fw={600}>{reviewRows.some(r=>r.key==="debt")?<Money value={result.result.totalLiabilities}/>:"Not entered"}</Text></Group>
          <Text size="xs" c="dimmed" mt="sm">What you own minus what you owe is called net worth. Blank or unlisted amounts are not included.</Text>
          <Text size="xs" fw={600} mt={6}>{reviewRows.length} known {reviewRows.length===1?"balance":"balances"} · estimate based only on your entries</Text>
        </Box>}
        {!known&&!invalid&&result&&<Box className="first-run-empty-result"><Text fw={600} size="sm">Your preview will appear here</Text><Text size="xs" c="dimmed">No balance is recorded yet. Start with any amount you know.</Text></Box>}
        {(invalid||!result)&&<Alert color="red">Check the amounts. Use non-negative rupees with up to two decimal places, within the supported range.</Alert>}
        <Button variant="subtle" disabled={busy||confirm} rightSection={<ChevronDown size={16}/>} aria-expanded={more} onClick={()=>setMore(v=>!v)}>{more?"Hide extra balances":"Have a home, PF or investments?"}</Button>
        {!more&&optionalCount>0&&<Text size="xs" c="dimmed">{optionalCount} additional {optionalCount===1?"balance is":"balances are"} included in your preview.</Text>}
        {more&&<Stack gap="sm">{fields.slice(2).map(f=>inputFor(f.key,f.name+" (₹)"))}</Stack>}
        <Button variant="light" disabled={busy||confirm} aria-expanded={showIncome} onClick={()=>setShowIncome(v=>!v)}>{showIncome?"Hide monthly picture":"How much do I save each month?"}</Button>
        {!showIncome&&hasMonthlyDraft&&<Text size="xs" c="dimmed">Your monthly amounts are kept in this setup draft.</Text>}
        {showIncome&&<Stack gap="sm">
          {inputFor("income","Monthly take-home income (₹)")}
          {inputFor("spending","Monthly spending including EMIs (₹)","Exclude investing and taxes; this is living expenses plus EMIs.")}
          {spending!==null&&inputFor("emi","Of this, monthly EMI / loan payments (₹)","Enter 0 if none; leave blank if unknown. Needed to save spending without double counting.")}
          <Box className="first-run-monthly-preview" aria-live="polite">
            {income!==null&&spending!==null?<Text fw={600}>{income>=spending?"Money left each month: ":"Monthly shortfall: "}<Money value={paise(Math.abs(income-spending))}/></Text>:<Text size="sm" c="dimmed">Enter both amounts to see what is left each month.</Text>}
            {bank!==null&&spending!==null&&spending>0&&<Text size="sm" mt={4}>Your bank savings cover about {(bank/spending).toFixed(1)} months of this spending, excluding other savings.</Text>}
          </Box>
          <Text size="xs" c="dimmed">You can save these amounts as monthly budget estimates at review. They are not actual transactions.</Text>
        </Stack>}
        {error&&<Alert color="red" role="alert">{error}</Alert>}
        {confirm?<Stack gap="xs" role="region" aria-label="Review starting balances">
          <Title ref={reviewHeading} tabIndex={-1} order={3} size="h5">Review what will be saved</Title>
          <dl className="first-run-review">{reviewRows.map(row=><div key={row.key}><dt>{row.name}</dt><dd><Money value={row.value}/></dd></div>)}</dl>
          <Text size="xs" c="dimmed">These balances will be saved as approximate starting records. Unknown amounts are not saved.</Text>
          {hasMonthlyDraft&&<Stack gap="xs"><Checkbox label="Save monthly amounts as a recurring budget" checked={savePlan} disabled={busy} onChange={e=>setSavePlan(e.currentTarget.checked)}/>{savePlan?(planError?<Alert color="orange">{planError} Use Edit amounts or uncheck to save balances only.</Alert>:<><dl className="first-run-review">{planRows.map(row=><div key={row.kind}><dt>{row.name}</dt><dd><Money value={row.amount}/></dd></div>)}</dl><Text size="xs" c="dimmed">Planned amounts starting this month, before investing. Tax already withheld is excluded; any other tax is not recorded. Edit or archive these totals in Monthly budget.</Text></>):<Text size="xs" c="dimmed">Monthly income and spending are preview only unless you choose to save them.</Text>}</Stack>}
          <Text size="xs" c="dimmed">If you add detailed accounts later, update or replace these totals rather than counting the same money twice.</Text>
          <Button fullWidth loading={busy} disabled={!ready} onClick={()=>void save()}>Confirm and save</Button>
          <Button variant="subtle" disabled={busy} onClick={()=>{setConfirm(false);requestAnimationFrame(()=>saveButton.current?.focus());}}>Edit amounts</Button>
        </Stack>:<Button ref={saveButton} fullWidth size="md" disabled={(!known&&!hasMonthlyDraft)||invalid||!result} onClick={()=>{setConfirm(true);requestAnimationFrame(()=>reviewHeading.current?.focus());}}>{known?"Save my starting balances":"Review monthly amounts"}</Button>}
        <Button variant="subtle" disabled={busy} onClick={onExit}>Continue without saving</Button>
      </Stack>
    </Card>}
    {mode==="personal"&&<Text size="xs" c="dimmed" ta="center" mt="lg">Your records stay in this browser. You can return to quick setup from an empty workspace.</Text>}
  </Box>;
}
