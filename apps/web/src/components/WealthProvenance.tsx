import { useState } from "react";
import { Alert, Badge, Button, Drawer, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { ListChecks } from "lucide-react";
import { formatUnits } from "@wealth/domain";
import { latestValuations, type WealthContribution } from "@wealth/engine";
import { Money } from "@wealth/ui";
import type { overview, wealthData } from "../wealth";

const reasons: Record<WealthContribution["status"], string> = {
  included: "Counted", archived: "Archived", future: "After calculation date",
  excluded_class: "Class excluded from wealth", missing_class: "Missing or invalid class",
  missing_value: "No eligible effective valuation", before_acquisition: "Observation predates acquisition", unassigned: "Ownership missing or invalid",
  zero_share: "No share in selected profile",
};

export function WealthProvenance({ data, result, profileId, opened, onOpenChange, onReview, onRegistry }: {
  data: Awaited<ReturnType<typeof wealthData>>;
  result: ReturnType<typeof overview>;
  profileId: string;
  opened: boolean;
  onOpenChange: (opened: boolean) => void;
  onReview?: () => void;
  onRegistry: () => void;
}) {
  const [showExcluded, setShowExcluded] = useState(false);
  const assets = new Map(data.assets.map(a => [a.id, a.name]));
  const debts = new Map(data.liabilities.map(l => [l.id, l.name]));
  const accounts = new Map(data.portfolio.accounts.map(a => [a.id, a.name]));
  const instruments = new Map(data.portfolio.instruments.map(i => [i.id, i.name]));
  const positionName = (accountId: string, instrumentId: string) =>
    (accounts.get(accountId) ?? "Unknown account") + " / " + (instruments.get(instrumentId) ?? "Unknown instrument");
  const included = result.contributions.filter(c => c.status === "included");
  const excluded = result.contributions.filter(c => c.status !== "included");
  const rows = showExcluded ? excluded : included;
  const activeLinks = new Set(data.portfolio.links.filter(l => !l.deletedAt).map(l => l.assetId));
  const openKinds = new Set<string>([...result.linkEvidence.flatMap(e=>e.position && e.position.units > 0 ? [e.position.kind] : []), ...result.unlinkedPositions.filter(p=>p.units > 0).map(p=>p.kind)]);
  const manual = latestValuations(opened ? data.valuations : [], result.asOf);
  const candidates = data.assets.flatMap(a=>{
    const mark=manual.get(a.id);
    return !a.deletedAt && !activeLinks.has(a.id) && openKinds.has(a.classKey) && mark && (!a.acquisitionDate || mark.asOf >= a.acquisitionDate) ? [{asset:a,mark}] : [];
  });
  return <>
    <Button variant="subtle" size="compact-sm" leftSection={<ListChecks size={16}/>} onClick={() => onOpenChange(true)}>View calculation</Button>
    {opened && <Drawer opened onClose={() => onOpenChange(false)} title="Net worth calculation" position="right" size="lg">
      <Stack gap="md">
        <Text size="sm" c="dimmed">As of {result.asOf} · {profileId ? "Economic share: " + (data.profiles.find(p => p.id === profileId)?.name ?? "Selected profile") : "Household"}</Text>
        <Paper withBorder p="md">
          <Stack gap="xs">
            <Group justify="space-between"><Text>Counted assets</Text><Money value={result.totalAssets}/></Group>
            <Group justify="space-between"><Text>Less liabilities</Text><Money value={result.totalLiabilities}/></Group>
            <Group justify="space-between"><Text fw={700}>Net worth</Text><Text fw={700}><Money value={result.netWorth}/></Text></Group>
          </Stack>
        </Paper>
        <Group gap="xs">
          <Button variant={showExcluded ? "default" : "filled"} aria-pressed={!showExcluded} onClick={() => setShowExcluded(false)}>Included ({included.length})</Button>
          <Button variant={showExcluded ? "filled" : "default"} aria-pressed={showExcluded} onClick={() => setShowExcluded(true)}>Excluded ({excluded.length})</Button>
        </Group>
        {!rows.length && <Text c="dimmed" size="sm">No records in this view.</Text>}
        {rows.map(c => <Paper withBorder p="sm" key={c.subjectType + ":" + c.subjectId}>
          <Stack gap={4}>
            <Group justify="space-between" align="start">
              <Text fw={600} style={{overflowWrap:"anywhere"}}>{(c.subjectType === "asset" ? assets : debts).get(c.subjectId) ?? "Missing record"}</Text>
              <Badge variant="light" color={c.status === "included" ? "teal" : "gray"}>{reasons[c.status]}</Badge>
            </Group>
            <Text size="sm">{c.subjectType === "liability" ? "Debt subtracted" : "Asset contribution"}: <Money value={c.contribution}/></Text>
            <Text size="sm">Recorded observation: {c.recorded === null ? "Unavailable" : <Money value={c.recorded}/>}</Text>
            <Text size="xs" c="dimmed" style={{overflowWrap:"anywhere"}}>{c.asOf ?? "No eligible date"} · {c.source ?? "No eligible source"}{c.kind ? " · " + c.kind : ""}{c.ownershipBps !== undefined ? " · " + c.ownershipBps / 100 + "% share" : ""}{c.stale ? " · stale" : ""}</Text>
          </Stack>
        </Paper>)}
        <Button variant="default" onClick={() => { onOpenChange(false); onRegistry(); }}>Review registry records</Button>
        <Title order={4}>Portfolio reconciliation</Title>
        <Text size="sm" c="dimmed">Portfolio evidence below uses whole-position values, not the selected ownership share. Manual history is retained. Unlinked holdings are never added; other manual aggregates may overlap and require your review.</Text>
        {result.portfolioIssues.length > 0 && <Alert color="orange">{result.portfolioIssues.join(" · ")}</Alert>}
        {result.portfolioReviewUnavailable && <Alert color="orange">Portfolio evidence unavailable because ledger analysis failed.</Alert>}
        {result.linkEvidence.map(e => <Paper withBorder p="sm" key={e.link.id}>
          <Stack gap={4}>
            <Text fw={600} style={{overflowWrap:"anywhere"}}>{assets.get(e.link.assetId) ?? "Missing asset"} ← {positionName(e.link.accountId, e.link.instrumentId)}</Text>
            <Text size="sm">Manual valuation not used: {e.manual ? <Money value={e.manual.value}/> : "Unavailable"}{e.manual ? " · " + e.manual.asOf + " · " + e.manual.source : ""}</Text>
            <Text size="sm">Link status: {e.status.replaceAll("_", " ")}</Text>
            {e.position && <Text size="sm">Ledger: {formatUnits(e.position.units)} units{e.position.price && e.position.units > 0 ? <> × <Money value={e.position.price.price}/> · {e.position.price.date} · {e.position.price.source}{e.position.stale ? " · stale price" : ""}</> : null} · {e.position.value === null ? "Unavailable" : <Money value={e.position.value}/>}</Text>}
          </Stack>
        </Paper>)}
        {result.unlinkedPositions.map(p => <Paper withBorder p="sm" key={JSON.stringify([p.accountId,p.instrumentId])}>
          <Text fw={600} style={{overflowWrap:"anywhere"}}>{positionName(p.accountId,p.instrumentId)}</Text>
          <Text size="sm">Unlinked — excluded: {p.value === null ? "Unpriced" : <Money value={p.value}/>} · {formatUnits(p.units)} units</Text>
          {p.price && <Text size="xs" c="dimmed">{p.price.date} · {p.price.source}{p.stale ? " · stale price" : ""}</Text>}
        </Paper>)}
        {!result.linkEvidence.length && !result.unlinkedPositions.length && !result.portfolioReviewUnavailable && <Text size="sm" c="dimmed">No active links or unlinked open positions.</Text>}
        {candidates.length > 0 && <Stack gap="xs"><Text fw={600}>Household records to review for possible overlap</Text><Text size="sm" c="dimmed">Same asset class only; this does not establish that two records represent the same holding. No value is deducted automatically.</Text>{candidates.map(({asset,mark})=><Paper key={asset.id} withBorder p="sm"><Text>{asset.name}</Text><Text size="sm">Possible overlap: <Money value={mark.value}/> · {mark.asOf} · {mark.source}</Text></Paper>)}</Stack>}
        {onReview&&<Button variant="default" onClick={() => { onOpenChange(false); onReview(); }}>Review portfolio links</Button>}
        {!onReview&&(result.portfolioIssues.length>0||result.unlinkedPositions.length>0)&&<Text size="sm" c="dimmed">To resolve ledger links, enable Portfolio intelligence in Settings.</Text>}
        <Text size="xs" c="dimmed">Cash-flow plans, investment cash flows and copied scenario assumptions are not additional balances. Historical debt, ownership and link versions cannot be reconstructed from this view.</Text>
      </Stack>
    </Drawer>}
  </>;
}
