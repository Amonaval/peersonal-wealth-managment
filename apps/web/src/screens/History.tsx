import { useState, useContext } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Card, Money, MoneyPrivacy } from "@wealth/ui";
import { captureSnapshot, today, wealthData } from "../wealth";
import { paise } from "@wealth/domain";

export function History() {
  const data = useLiveQuery(wealthData);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const masked = useContext(MoneyPrivacy);
  if (!data) return <p>Loading…</p>;
  const rows = data.snapshots;
  const first = rows[0], last = rows.at(-1);
  const low = Math.min(...rows.map(r => r.netWorth)), high = Math.max(...rows.map(r => r.netWorth));
  const start = first ? Date.parse(first.date) : 0, end = last ? Date.parse(last.date) : 0;
  const points = rows.map(r => {
    const x = 20 + (end === start ? 0 : (Date.parse(r.date)-start)/(end-start))*560;
    const y = 130 - (high === low ? .5 : (r.netWorth-low)/(high-low))*110;
    return {x,y};
  });
  async function capture() {
    setBusy(true);
    try {await captureSnapshot();setMsg("Snapshot captured.");}
    catch(e) {setMsg((e as Error).message);}
    finally {setBusy(false);}
  }
  return <>
    <Card title="Wealth history"><p>Capture today's household balances. One immutable capture per local calendar day; later edits do not rewrite previous captures.</p>
      <button className="btn" disabled={busy || rows.some(r => r.date === today()) || masked} onClick={capture}>{rows.some(r => r.date === today()) ? "Today's snapshot saved" : "Capture today's snapshot"}</button>
      {msg && <p role="status">{msg}</p>}
    </Card>
    <Card title="Net worth trend">
      {first && last ? <><p className="big"><Money value={last.netWorth}/></p><p className="muted">Change since {first.date}: <Money value={paise(last.netWorth-first.netWorth)}/>. This is a balance change, not an investment return.</p>
      {!masked && rows.length > 1 && <svg className="trend" viewBox="0 0 600 150" role="img" aria-label="Net worth trend across captured dates"><polyline fill="none" stroke="var(--accent)" strokeWidth="3" points={points.map(p => p.x+","+p.y).join(" ")}/>{points.map((p,i) => <circle key={rows[i]!.id} cx={p.x} cy={p.y} r="4" fill="var(--accent)"/>)}</svg>}
      <div className="table-scroll"><table><thead><tr><th>Date</th><th>Net worth</th><th>Assets</th><th>Liabilities</th><th>Coverage</th></tr></thead><tbody>{[...rows].reverse().map(r => <tr key={r.id}><td>{r.date}</td><td><Money value={r.netWorth}/></td><td><Money value={r.totalAssets}/></td><td><Money value={r.totalLiabilities}/></td><td>{(r.completeness*100).toFixed(0)}%</td></tr>)}</tbody></table></div></> : <p className="muted">No recorded snapshots. No historical values are fabricated.</p>}
    </Card>
  </>;
}
