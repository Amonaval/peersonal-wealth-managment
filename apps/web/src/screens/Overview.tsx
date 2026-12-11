import { useState, useContext, useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Alert, Button, Select, Group, Text } from "@mantine/core";
import { Plus, Upload } from "lucide-react";
import { AllocationChart, HistoryChart } from "../components/Charts";
import { Banner, Card, Money, ShareBar, MoneyPrivacy } from "@wealth/ui";
import { overview, today, wealthData } from "../wealth";
import { WealthProvenance } from "../components/WealthProvenance";

export function Overview({onNavigate,onStart}:{onNavigate:(tab:"registry"|"backup"|"history"|"portfolio")=>void;onStart?:()=>void}) {
  const data = useLiveQuery(wealthData);
  const masked=useContext(MoneyPrivacy);
  const [profileId, setProfileId] = useState("");
  const [expanded, setExpanded] = useState("");
  const [calculation, setCalculation] = useState(false);
  useEffect(()=>{if(masked)setCalculation(false);},[masked]);
  if (!data) return <p>Loading…</p>;
  if (masked) return <><h2>Wealth overview</h2><Card title="Net worth"><div className="big" data-testid="net-worth"><span aria-label="Balance hidden">••••</span></div></Card></>;
  let n: ReturnType<typeof overview>;
  try { n = overview(data, today(), profileId || undefined, calculation); }
  catch {
    return <><h2>Wealth overview</h2><Alert color="red" role="alert" title="Household totals are unavailable">
      Review recorded balances for values outside the supported money range. Your records remain available in the registry.
    </Alert></>;
  }
  const c = n.completeness;
  const names = new Map(data.classes.map(a => [a.key, a.name]));
  return <>
    <div className="app-header"><div><h2>Wealth overview</h2><p className="muted">Recorded balances as of {n.asOf}</p></div>
      <Group gap="sm"><Select aria-label="Economic ownership" value={profileId || "all"} onChange={v=>{setProfileId(v==="all"||!v?"":v);setExpanded("");}} data={[{value:"all",label:"All household records"},...data.profiles.map(p=>({value:p.id,label:p.name}))]}/><Button leftSection={<Plus size={17}/>} disabled={masked} onClick={()=>onNavigate("registry")}>Add asset</Button></Group>
    </div>
    {c.unvalued.length + c.stale.length + c.staleLiabilities.length + c.unowned.length > 0 && <Banner>{c.unvalued.length} unvalued (excluded), {c.stale.length} asset values and {c.staleLiabilities.length} liability balances older than 90 days, {c.unowned.length} without assigned ownership in this view. Totals may be incomplete.</Banner>}
    {data.assets.some(a=>!a.deletedAt&&a.tags.includes("quick-setup")) || data.liabilities.some(l=>!l.deletedAt&&l.source==="quick setup estimate") ? <Banner>Starting balances are approximate and may omit money or loans you did not enter. Review or update them before making decisions.</Banner> : null}
    {n.portfolioIssues.length>0 && <Banner>{n.portfolioIssues.join(" · ")}</Banner>}
    {data.portfolio.links.some(l=>!l.deletedAt) && <p className="muted">Explicitly linked assets use ledger quantities and dated prices; unlinked positions are not added.</p>}
    {data.assets.every(a => a.deletedAt) && data.liabilities.every(a => a.deletedAt) && <Card title="Make this workspace yours"><Text c="dimmed" mb="md">Add your first asset or import a Wealth OS workbook.</Text><Group>{onStart&&<Button onClick={onStart}>Quick setup</Button>}<Button leftSection={<Upload size={16}/>} disabled={masked} onClick={()=>onNavigate("backup")}>Import Excel</Button><Button variant="default" disabled={masked} onClick={()=>onNavigate("registry")}>Add first asset</Button></Group></Card>}
    <div className="metric-grid dashboard-metrics">
      <Card title="Net worth"><div className="big" data-testid="net-worth"><Money value={n.netWorth}/></div><p className="muted">Valued assets minus outstanding liabilities.</p><WealthProvenance data={data} result={n} profileId={profileId} opened={calculation} onOpenChange={setCalculation} onReview={()=>onNavigate("portfolio")} onRegistry={()=>onNavigate("registry")}/></Card>
      <Card title="Total assets"><div className="big"><Money value={n.totalAssets}/></div><p className="muted">{c.assetsCounted} valued assets; insurance cover excluded.</p></Card>
      <Card title="Liabilities"><div className="big"><Money value={n.totalLiabilities}/></div><p className="muted">Latest recorded outstanding amounts.</p></Card>
      <Card title="Liquid assets"><div className="big"><Money value={n.byLiquidity.liquid}/></div><p className="muted">Assets you classified as liquid; not necessarily cash.</p></Card>
    </div>
    <div className="dashboard-charts"><Card title="Wealth evolution">{profileId?<p className="muted">Recorded snapshots are household totals. Select all household records to view them.</p>:<HistoryChart rows={data.snapshots}/>}<Button variant="subtle" size="compact-sm" onClick={()=>onNavigate("history")}>View wealth history</Button></Card><Card title="Asset mix"><AllocationChart items={n.allocation.map(a=>({name:names.get(a.classKey)??a.classKey,value:a.value}))}/></Card></div>
    <div className="detail-grid">
      <Card title="Asset allocation">{n.allocation.length ? n.allocation.map(a => <div key={a.classKey} className="allocation-row">
        <button className="allocation-toggle" aria-expanded={expanded === a.classKey} onClick={() => setExpanded(expanded === a.classKey ? "" : a.classKey)}><span>{names.get(a.classKey) ?? a.classKey}</span><span><Money value={a.value}/> · {(a.share*100).toFixed(1)}%</span></button><ShareBar share={a.share}/>
        {expanded === a.classKey && <ul>{n.lines.filter(l => l.rootClassKey === a.classKey).map(l => <li key={l.assetId}>{data.assets.find(x => x.id === l.assetId)?.name}: <Money value={l.value}/> — {l.valuationAsOf}{l.stale ? " (stale)" : ""}</li>)}</ul>}
      </div>) : <p className="muted">No valued assets.</p>}</Card>
      <div>
        <Card title="Liquidity"><dl className="metric-list"><dt>Liquid</dt><dd><Money value={n.byLiquidity.liquid}/></dd><dt>Semi-liquid</dt><dd><Money value={n.byLiquidity.semi_liquid}/></dd><dt>Illiquid</dt><dd><Money value={n.byLiquidity.illiquid}/></dd></dl></Card>
        <Card title="Data quality"><dl className="metric-list"><dt>Valuation coverage</dt><dd>{(c.ratio*100).toFixed(0)}%</dd><dt>Missing values</dt><dd>{c.unvalued.length}</dd><dt>Stale values</dt><dd>{c.stale.length}</dd><dt>Largest asset class</dt><dd>{n.allocation[0] ? (n.allocation[0].share*100).toFixed(1)+"%" : "—"}</dd></dl><p className="muted">Coverage is by asset count, not market value. No aggregate financial health score.</p></Card>
      </div>
    </div>
  </>;
}
