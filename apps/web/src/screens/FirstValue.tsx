import { useRef, useState } from "react";
import { Alert, Box, Button, Card, Group, Stack, Text, TextInput, Title, UnstyledButton } from "@mantine/core";
import { ArrowRight, ArrowLeft, ShieldCheck, ChevronDown, Wallet, ChartNoAxesCombined, Compass } from "lucide-react";
import { Money } from "@wealth/ui";
import { paise, type AssetClassDef } from "@wealth/domain";
import { fields, preview, readAmount, type Amounts } from "../firstValue";
import { saveStartingBalances } from "../firstRun";
import { today } from "../wealth";
import { AppUpdate } from "../components/AppUpdate";
import "./first-value.css";

import { playgroundUrl } from "../playground";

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

export function FirstValue({classes,onExit,onExplore}:{classes:AssetClassDef[];onExit:()=>void;onExplore:()=>void}) {
  const [mode,setMode]=useState<"welcome"|"personal">("welcome");
  const [amounts,setAmounts]=useState<Amounts>({});
  const [more,setMore]=useState(false);
  const [showIncome,setShowIncome]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [confirm,setConfirm]=useState(false);
  const saving=useRef(false);
  const heading=useRef<HTMLHeadingElement>(null);

  function move(next:typeof mode) {
    setMode(next);
    setConfirm(false);
    setError("");
    requestAnimationFrame(()=>heading.current?.focus());
  }
  function start() {
    setAmounts({});
    setMore(false);
    setShowIncome(false);
    move("personal");
  }
  function change(key:string,value:string) {
    setAmounts(old=>({...old,[key]:value}));
    setConfirm(false);
    setError("");
  }
  async function save() {
    if(saving.current||mode!=="personal")return;
    saving.current=true;setBusy(true);setError("");
    try { await saveStartingBalances(amounts);onExit(); }
    catch {setError("We could not save your starting balances. Nothing was partially saved. Try again or open your workspace to check existing records.");}
    finally {saving.current=false;setBusy(false);}
  }

  const invalid=Object.values(amounts).some(v=>v.trim()!==""&&readAmount(v)===null);
  let result:ReturnType<typeof preview>|null=null;
  if(!invalid){try{result=preview(amounts,classes,today());}catch{/* show a clear warning below */}}
  const known=fields.some(f=>readAmount(amounts[f.key])!==null)||readAmount(amounts.debt)!==null;
  const income=readAmount(amounts.income), spending=readAmount(amounts.spending), bank=readAmount(amounts.cash);
  const inputFor=(key:string,label:string,description?:string)=><TextInput key={key}
    label={label} description={description} inputMode="decimal" size="md"
    value={amounts[key]??""} placeholder="Not entered" disabled={busy||confirm}
    error={(amounts[key]??"").trim()!==""&&readAmount(amounts[key])===null?"Enter a positive amount or 0.":undefined}
    onChange={e=>change(key,e.currentTarget.value)}/>;

  return <Box className={mode==="welcome"?"first-run-wrap welcome-wrap":"first-run-wrap"}>
    <Group justify="space-between" mb="lg">
      <Group gap="xs"><img src="/icon.svg" width={36} height={36} alt="" aria-hidden="true"/><Title order={1} size="h3" aria-label="Swadhan">swadhan.</Title></Group>
      <Group gap={5}><ShieldCheck size={16}/><Text size="xs" c="dimmed">Private & local</Text></Group>
    </Group>
    <AppUpdate canReload={()=>!busy&&(!Object.values(amounts).some(v=>v.trim())||window.confirm("Discard unsaved starting amounts?"))}/>
    {mode==="welcome"?<Card withBorder className="first-run-card welcome-card" radius="lg">
      <div className="welcome-layout">
        <Stack className="welcome-intro" gap="md">
          <div>
            <Text size="sm" fw={650} c="dimmed" mb={6}>Your personal money companion</Text>
            <Title ref={heading} tabIndex={-1} order={2} className="first-run-title">Make sense of your money.</Title>
            <Text mt="sm" c="dimmed">See where you stand today, track your progress and explore what your future could look like.</Text>
          </div>
          <ul className="welcome-benefits">
            <li><Wallet size={19} aria-hidden="true"/><span>See savings, investments and loans in one place.</span></li>
            <li><ChartNoAxesCombined size={19} aria-hidden="true"/><span>Track how your money changes over time.</span></li>
            <li><Compass size={19} aria-hidden="true"/><span>Explore deposits, home buying and retirement.</span></li>
          </ul>
          <Stack gap="xs" className="welcome-actions">
            <Button size="lg" fullWidth rightSection={<ArrowRight size={18}/>} onClick={start}>Understand my money</Button>
            <Button component="a" href={playgroundUrl} variant="light" size="md" fullWidth>Try a sample household</Button>
            <Button variant="default" fullWidth onClick={onExplore}>Explore a money question</Button>
            <Button variant="subtle" fullWidth onClick={onExit}>Skip for now</Button>
          </Stack>
        </Stack>
        <WelcomePreview/>
      </div>
      <Text className="welcome-trust" size="xs" c="dimmed" ta="center">No sign-up or bank connection. Personal records stay in this browser; keep a backup before clearing browser data. Encrypted backup is available.</Text>
    </Card>:<Card withBorder className="first-run-card" padding="lg" radius="lg">
      <Stack gap="md">
        <Group justify="space-between" align="center">
          <UnstyledButton disabled={busy} onClick={()=>move("welcome")}><Group gap={5}><ArrowLeft size={16}/><Text size="sm">Back</Text></Group></UnstyledButton>
          <Text size="xs" c="dimmed">Quick setup · optional</Text>
        </Group>
        <div><Title ref={heading} tabIndex={-1} order={2}>Your money today</Title>
          <Text c="dimmed" size="sm" mt={4}>Start with whatever you know. Leave unknown amounts blank; use 0 when you have none.</Text></div>
        {inputFor("cash","Bank savings (₹)")}
        {inputFor("fixed_deposit","Fixed deposits (₹)")}
        {inputFor("debt","Outstanding loans (₹)","Total still owed, not the monthly EMI.")}
        {result&&known&&<Box className="first-run-result" aria-live="polite">
          <Text size="sm" c="dimmed">Your recorded wealth · estimate</Text>
          <Title order={3} size="h2" data-testid="quick-net-worth"><Money value={result.result.netWorth}/></Title>
          <Group justify="space-between" mt="sm"><Text size="sm">What you own</Text><Text fw={600}><Money value={result.result.totalAssets}/></Text></Group>
          <Group justify="space-between"><Text size="sm">What you owe</Text><Text fw={600}><Money value={result.result.totalLiabilities}/></Text></Group>
          <Text size="xs" c="dimmed" mt="sm">What you own minus what you owe is called net worth. Blank or unlisted amounts are not included.</Text>
        </Box>}
        {(invalid||!result)&&<Alert color="red">Check the amounts. Use non-negative rupees with up to two decimal places, within the supported range.</Alert>}
        <Button variant="subtle" disabled={busy||confirm} rightSection={<ChevronDown size={16}/>} aria-expanded={more} onClick={()=>setMore(v=>!v)}>{more?"Hide extra balances":"Have a home, PF or investments?"}</Button>
        {more&&<Stack gap="sm">{fields.slice(2).map(f=>inputFor(f.key,f.name+" (₹)"))}</Stack>}
        <Button variant="light" disabled={busy||confirm} aria-expanded={showIncome} onClick={()=>setShowIncome(v=>!v)}>{showIncome?"Hide monthly picture":"How much do I save each month?"}</Button>
        {showIncome&&<Stack gap="sm">
          {inputFor("income","Monthly take-home income (₹)")}
          {inputFor("spending","Monthly spending including EMIs (₹)")}
          {income!==null&&spending!==null&&<Text fw={600}>Money left each month: <Money value={paise(income-spending)}/></Text>}
          {bank!==null&&spending!==null&&spending>0&&<Text size="sm">Your bank savings cover about {(bank/spending).toFixed(1)} months of this spending, excluding other savings.</Text>}
          <Text size="xs" c="dimmed">Monthly amounts are for this preview only; add a monthly budget later if you wish.</Text>
        </Stack>}
        {error&&<Alert color="red" role="alert">{error}</Alert>}
        {confirm?<Stack gap="xs">
          <Alert color="blue">Save the known balances as approximate starting records? If you add detailed accounts later, update or replace these totals rather than counting the same money twice.</Alert>
          <Button fullWidth loading={busy} onClick={()=>void save()}>Confirm and save</Button>
          <Button variant="subtle" disabled={busy} onClick={()=>setConfirm(false)}>Edit amounts</Button>
        </Stack>:<Button fullWidth size="md" disabled={!known||invalid||!result} onClick={()=>setConfirm(true)}>Save my starting balances</Button>}
        <Button variant="subtle" disabled={busy} onClick={onExit}>Continue without saving</Button>
      </Stack>
    </Card>}
    <Text size="xs" c="dimmed" ta="center" mt="lg">Your records stay in this browser. You can return to quick setup from an empty workspace.</Text>
  </Box>;
}
