import { useState, useContext } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Card, Money, MoneyPrivacy } from "@wealth/ui";
import { captureSnapshot, today, wealthData } from "../wealth";
import { HistoryChart } from "../components/Charts";
import { paise } from "@wealth/domain";

export function History() {
  const data = useLiveQuery(wealthData);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const masked = useContext(MoneyPrivacy);
  if (!data) return <p>Loading…</p>;
  if (masked) return <Card title="Wealth history"><p>Snapshot details are hidden while balance masking is on.</p></Card>;
  const rows = data.snapshots;
  const first = rows[0], last = rows.at(-1);
  async function capture() {
    setBusy(true);
    try {await captureSnapshot();setMsg("Snapshot captured.");}
    catch(e) {setMsg((e as Error).message);}
    finally {setBusy(false);}
  }
  return <>
    <Card title="Wealth history"><p>Capture today's household balances. One immutable capture per local calendar day; later edits do not rewrite previous captures.</p>
      <button className="btn" disabled={busy || rows.some(r => r.date === today())} onClick={capture}>{rows.some(r => r.date === today()) ? "Today's snapshot saved" : "Capture today's snapshot"}</button>
      {msg && <p role="status">{msg}</p>}
    </Card>
    <Card title="Net worth trend">
      {first && last ? <><p className="big"><Money value={last.netWorth}/></p><p className="muted">Change since {first.date}: <Money value={paise(last.netWorth-first.netWorth)}/>. This is a balance change, not an investment return.</p>
      <HistoryChart rows={rows}/>
      <div className="table-scroll"><table><thead><tr><th>Date</th><th>Net worth</th><th>Assets</th><th>Liabilities</th><th>Coverage</th></tr></thead><tbody>{[...rows].reverse().map(r => <tr key={r.id}><td>{r.date}</td><td><Money value={r.netWorth}/></td><td><Money value={r.totalAssets}/></td><td><Money value={r.totalLiabilities}/></td><td>{(r.completeness*100).toFixed(0)}%</td></tr>)}</tbody></table></div></> : <p className="muted">No recorded snapshots. No historical values are fabricated.</p>}
    </Card>
  </>;
}
