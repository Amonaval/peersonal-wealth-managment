import { useRef, useState } from "react";
import { Alert, Box, Button, Card, Group, Stack, Text, TextInput, Title, ThemeIcon, UnstyledButton } from "@mantine/core";
import { ArrowRight, ArrowLeft, Wallet, ShieldCheck, PiggyBank, ChevronDown } from "lucide-react";
import { Money } from "@wealth/ui";
import { paise, type AssetClassDef } from "@wealth/domain";
import { fields, preview, readAmount, type Amounts } from "../firstValue";
import { saveStartingBalances } from "../firstRun";
import { today } from "../wealth";
import { AppUpdate } from "../components/AppUpdate";
import "./first-value.css";

const example: Amounts = {cash:"50000", fixed_deposit:"100000", debt:"30000"};

export function FirstValue({classes,onExit}:{classes:AssetClassDef[];onExit:()=>void}) {
  const [mode,setMode]=useState<"welcome"|"personal"|"example">("welcome");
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
  function start(next:"personal"|"example") {
    setAmounts(next==="example"?{...example}:{});
    setMore(false);
    setShowIncome(false);
    move(next);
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

  return <Box className="first-run-wrap">
    <Group justify="space-between" mb="lg">
      <Group gap="xs"><ThemeIcon variant="light" color="teal" size="lg" radius="md"><Wallet size={19}/></ThemeIcon><Title order={1} size="h3" aria-label="Wealth OS">wealth.</Title></Group>
      <Group gap={5}><ShieldCheck size={16}/><Text size="xs" c="dimmed">Private & local</Text></Group>
    </Group>
    <AppUpdate/>
    {mode==="welcome"?<Card withBorder className="first-run-card" padding="xl" radius="lg">
      <Stack gap="lg">
        <ThemeIcon size={52} radius="lg" variant="light" color="teal"><PiggyBank size={29} strokeWidth={1.6}/></ThemeIcon>
        <div><Title ref={heading} tabIndex={-1} order={2} className="first-run-title">Make sense of your money.</Title>
        <Text mt="sm" c="dimmed">See what you have, what you owe, and take the next small step. You don't need to know anything about investing.</Text></div>
        <Stack gap="xs">
          <Button size="lg" fullWidth rightSection={<ArrowRight size={18}/>} onClick={()=>start("personal")}>Understand my money</Button>
          <Button variant="light" size="md" fullWidth onClick={()=>start("example")}>Explore an example</Button>
          <Button variant="subtle" fullWidth onClick={onExit}>Skip for now</Button>
        </Stack>
        <Text size="xs" c="dimmed" ta="center">No sign-up or bank connection. Nothing is saved until you choose to save.</Text>
      </Stack>
    </Card>:<Card withBorder className="first-run-card" padding="lg" radius="lg">
      <Stack gap="md">
        <Group justify="space-between" align="center">
          <UnstyledButton disabled={busy} onClick={()=>move("welcome")}><Group gap={5}><ArrowLeft size={16}/><Text size="sm">Back</Text></Group></UnstyledButton>
          <Text size="xs" c="dimmed">{mode==="example"?"Example · not your money":"Quick setup · optional"}</Text>
        </Group>
        <div><Title ref={heading} tabIndex={-1} order={2}>{mode==="example"?"A little money clarity":"Your money today"}</Title>
          <Text c="dimmed" size="sm" mt={4}>{mode==="example"?"Try changing the amounts. This example is never saved.":"Start with whatever you know. Leave unknown amounts blank; use 0 when you have none."}</Text></div>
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
        {mode==="example"?<Button fullWidth size="md" onClick={()=>start("personal")}>Try with my own money</Button>:confirm?<Stack gap="xs">
          <Alert color="blue">Save the known balances as approximate starting records? If you add detailed accounts later, update or replace these totals rather than counting the same money twice.</Alert>
          <Button fullWidth loading={busy} onClick={()=>void save()}>Confirm and save</Button>
          <Button variant="subtle" disabled={busy} onClick={()=>setConfirm(false)}>Edit amounts</Button>
        </Stack>:<Button fullWidth size="md" disabled={!known||invalid||!result} onClick={()=>setConfirm(true)}>Save my starting balances</Button>}
        <Button variant="subtle" disabled={busy} onClick={onExit}>{mode==="example"?"Continue without an example":"Continue without saving"}</Button>
      </Stack>
    </Card>}
    <Text size="xs" c="dimmed" ta="center" mt="lg">Your records stay on this device. You can return to quick setup from an empty workspace.</Text>
  </Box>;
}
