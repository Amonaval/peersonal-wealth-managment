import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Banner, Card, Money, ShareBar } from "@wealth/ui";
import { overview, today, wealthData } from "../wealth";

export function Overview() {
  const data = useLiveQuery(wealthData);
  const [profileId, setProfileId] = useState("");
  const [expanded, setExpanded] = useState("");
  if (!data) return <p>Loading…</p>;
  const n = overview(data, today(), profileId || undefined);
  const c = n.completeness;
  const names = new Map(data.classes.map(a => [a.key, a.name]));
  return <>
    <div className="app-header"><div><h2>Wealth overview</h2><p className="muted">Recorded balances as of {n.asOf}</p></div>
      <label className="field">Economic ownership<select value={profileId} onChange={e => {setProfileId(e.target.value);setExpanded("");}}><option value="">All household records</option>{data.profiles.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    </div>
    {c.unvalued.length + c.stale.length + c.unowned.length > 0 && <Banner>{c.unvalued.length} unvalued (excluded), {c.stale.length} older than 90 days, {c.unowned.length} without assigned ownership in this view. Totals may be incomplete.</Banner>}
    {n.portfolioIssues.length>0 && <Banner>{n.portfolioIssues.join(" · ")}</Banner>}
    {data.portfolio.links.some(l=>!l.deletedAt) && <p className="muted">Explicitly linked assets use ledger quantities and dated prices; unlinked positions are not added.</p>}
    {data.assets.every(a => a.deletedAt) && data.liabilities.every(a => a.deletedAt) && <Banner>Start in Assets &amp; liabilities. No example balances are mixed with your own.</Banner>}
    <div className="metric-grid">
      <Card title="Net worth"><div className="big" data-testid="net-worth"><Money value={n.netWorth}/></div><p className="muted">Valued assets minus outstanding liabilities.</p></Card>
      <Card title="Total assets"><div className="big"><Money value={n.totalAssets}/></div><p className="muted">{c.assetsCounted} valued assets; insurance cover excluded.</p></Card>
      <Card title="Liabilities"><div className="big"><Money value={n.totalLiabilities}/></div><p className="muted">Latest recorded outstanding amounts.</p></Card>
      <Card title="Liquid assets"><div className="big"><Money value={n.byLiquidity.liquid}/></div><p className="muted">Assets you classified as liquid; not necessarily cash.</p></Card>
    </div>
    <div className="detail-grid">
      <Card title="Asset allocation">{n.allocation.length ? n.allocation.map(a => <div key={a.classKey} className="allocation-row">
        <button className="allocation-toggle" aria-expanded={expanded === a.classKey} onClick={() => setExpanded(expanded === a.classKey ? "" : a.classKey)}><span>{names.get(a.classKey) ?? a.classKey}</span><span><Money value={a.value}/> · {(a.share*100).toFixed(1)}%</span></button><ShareBar share={a.share}/>
        {expanded === a.classKey && <ul>{n.lines.filter(l => l.classKey.split(".")[0] === a.classKey).map(l => <li key={l.assetId}>{data.assets.find(x => x.id === l.assetId)?.name}: <Money value={l.value}/> — {l.valuationAsOf}{l.stale ? " (stale)" : ""}</li>)}</ul>}
      </div>) : <p className="muted">No valued assets.</p>}</Card>
      <div>
        <Card title="Liquidity"><dl className="metric-list"><dt>Liquid</dt><dd><Money value={n.byLiquidity.liquid}/></dd><dt>Semi-liquid</dt><dd><Money value={n.byLiquidity.semi_liquid}/></dd><dt>Illiquid</dt><dd><Money value={n.byLiquidity.illiquid}/></dd></dl></Card>
        <Card title="Data quality"><dl className="metric-list"><dt>Valuation coverage</dt><dd>{(c.ratio*100).toFixed(0)}%</dd><dt>Missing values</dt><dd>{c.unvalued.length}</dd><dt>Stale values</dt><dd>{c.stale.length}</dd><dt>Largest asset class</dt><dd>{n.allocation[0] ? (n.allocation[0].share*100).toFixed(1)+"%" : "—"}</dd></dl><p className="muted">Coverage is by asset count, not market value. No aggregate financial health score.</p></Card>
      </div>
    </div>
  </>;
}
