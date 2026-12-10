import { useState } from "react";
import { Alert, Button, Card, Group, Stack, Text, TextInput, Title } from "@mantine/core";
import { Money } from "@wealth/ui";
import type { AssetClassDef } from "@wealth/domain";
import { fields, preview, readAmount, type Amounts } from "../firstValue";
import { today } from "../wealth";

const example: Amounts = { cash: "50000", fixed_deposit: "100000", debt: "30000" };

export function FirstValue({ classes, onExit }: { classes: AssetClassDef[]; onExit: () => void }) {
  const [mode, setMode] = useState<"welcome"|"personal"|"example">("welcome");
  const [amounts, setAmounts] = useState<Amounts>({});
  const [more, setMore] = useState(false);
  const [showIncome, setShowIncome] = useState(false);
  const change = (key: string, value: string) => setAmounts(old=>({...old,[key]:value}));
  function start(next: "personal"|"example") {
    setAmounts(next==="example"?{...example}:{}); setMore(false); setShowIncome(false); setMode(next);
  }
  if (mode==="welcome") return <Card withBorder padding="xl" maw={680} mx="auto">
    <Stack gap="lg">
      <Text size="sm" c="teal" fw={600}>YOUR MONEY, MADE SIMPLE</Text>
      <Title order={2}>Make sense of your money.</Title>
      <Text>Understand what you have, what you owe and what you can work towards. Start with whatever you know.</Text>
      <Button size="lg" onClick={()=>start("personal")}>Understand my money</Button>
      <Button variant="light" onClick={()=>start("example")}>Explore an example</Button>
      <Button variant="subtle" onClick={onExit}>Go to the full workspace</Button>
      <Text size="sm" c="dimmed">No bank connection required. Your records stay on this device. This quick preview does not save anything.</Text>
    </Stack>
  </Card>;
  const invalid = Object.values(amounts).some(v=>v.trim()!==""&&readAmount(v)===null);
  let result: ReturnType<typeof preview> | null = null;
  if (!invalid) {
    try { result = preview(amounts, classes, today()); } catch { /* render a range or category warning */ }
  }
  const known = fields.some(f=>readAmount(amounts[f.key])!==null)||readAmount(amounts.debt)!==null;
  const income = readAmount(amounts.income), spending = readAmount(amounts.spending);
  const bank = readAmount(amounts.cash);
  return <Card withBorder padding="lg" maw={680} mx="auto">
    <Stack gap="md">
      <Group justify="space-between"><Title order={2}>{mode==="example"?"Try an example":"Your money today"}</Title><Button variant="subtle" onClick={()=>{setAmounts({});setMode("welcome");}}>Back</Button></Group>
      {mode==="example"&&<Alert color="blue">Illustrative balances only. Nothing here is added to your records.</Alert>}
      <Text c="dimmed" size="sm">Approximate amounts in rupees are fine. Leave unknown amounts blank; enter 0 only when you know you have none.</Text>
      {fields.slice(0,2).map(f=><TextInput key={f.key} label={f.name+" (₹)"} inputMode="decimal" value={amounts[f.key]??""} onChange={e=>change(f.key,e.currentTarget.value)}/>)}
      <TextInput label="Outstanding loans (₹)" description="Total still owed, not the monthly EMI." inputMode="decimal" value={amounts.debt??""} onChange={e=>change("debt",e.currentTarget.value)}/>
      <Button variant="subtle" onClick={()=>setMore(v=>!v)} aria-expanded={more}>{more?"Hide other assets":"Have a home, PF or investments?"}</Button>
      {more&&fields.slice(2).map(f=><TextInput key={f.key} label={f.name+" (₹)"} inputMode="decimal" value={amounts[f.key]??""} onChange={e=>change(f.key,e.currentTarget.value)}/>)}
      {(invalid||!result)&&<Alert color="red">Enter non-negative rupee amounts with up to two decimal places and within the supported range.</Alert>}
      {result&&known&&<Card withBorder>
        <Text size="sm" c="dimmed">Recorded amounts only · approximate</Text>
        <Title order={3} data-testid="quick-net-worth"><Money value={result.result.netWorth}/></Title>
        <Text>What you entered as owned: <Money value={result.result.totalAssets}/></Text>
        <Text>What you entered as owed: <Money value={result.result.totalLiabilities}/></Text>
        <Text size="sm" c="dimmed">We subtract known debt from known assets. Blank amounts and unlisted items are not included; this is not necessarily your full net worth.</Text>
      </Card>}
      <Button variant="light" onClick={()=>setShowIncome(v=>!v)} aria-expanded={showIncome}>{showIncome?"Hide monthly picture":"How much do I save each month?"}</Button>
      {showIncome&&<>
        <TextInput label="Monthly take-home income (₹)" inputMode="decimal" value={amounts.income??""} onChange={e=>change("income",e.currentTarget.value)}/>
        <TextInput label="Monthly spending including EMIs (₹)" inputMode="decimal" value={amounts.spending??""} onChange={e=>change("spending",e.currentTarget.value)}/>
        {income!==null&&spending!==null&&<Text fw={600}>Money left each month: <Money value={(income-spending) as typeof income}/></Text>}
        {bank!==null&&spending!==null&&spending>0&&<Text size="sm">Bank savings cover about {(bank/spending).toFixed(1)} months of this spending. This excludes other savings and is not a full emergency assessment.</Text>}
      </>}
      <Button onClick={onExit}>Continue to my workspace</Button>
      <Text c="dimmed" size="sm">Preview only. To keep balances, add them using Assets & liabilities. Example amounts never become personal records.</Text>
    </Stack>
  </Card>;
}
