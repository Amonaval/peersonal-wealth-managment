import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { allocation, netWorth } from "@wealth/engine";
import { Banner, Card, Money, ShareBar } from "@wealth/ui";
import { Registry } from "./screens/Registry";
import { Backup } from "./screens/Backup";
import { db } from "./db";

type Tab = "overview" | "registry" | "backup";

export function App() {
  const [tab, setTab] = useState<Tab>("overview");
  const tabs: [Tab, string][] = [["overview", "Overview"], ["registry", "Assets & liabilities"], ["backup", "Backup & export"]];
  return (
    <div className="app">
      <h1>Wealth OS</h1>
      <p className="muted">Your data stays on this device. Nothing is sent anywhere.</p>
      <nav className="nav" aria-label="Sections">
        {tabs.map(([k, label]) => (
          <button key={k} className="tab" aria-current={tab === k ? "page" : undefined} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </nav>
      {tab === "overview" && <Overview />}
      {tab === "registry" && <Registry />}
      {tab === "backup" && <Backup />}
      <p className="disclaimer">
        Illustrative tool for your own record-keeping. It is not investment, tax or legal advice. Figures depend on the values you enter; every
        number shows the date of the valuation it uses.
      </p>
    </div>
  );
}

const today = () => new Date().toISOString().slice(0, 10);

function Overview() {
  const data = useLiveQuery(async () => ({
    assets: await db.assets.toArray(),
    valuations: await db.valuations.toArray(),
    liabilities: await db.liabilities.toArray(),
    classes: await db.assetClasses.toArray(),
  }));
  if (!data) return <p>Loading…</p>;
  const nw = netWorth({ asOf: today(), ...data });
  const alloc = allocation(nw.lines, { rollUp: true });
  const className = (k: string) => data.classes.find((c) => c.key === k)?.name ?? k;
  const c = nw.completeness;
  return (
    <>
      {(c.unvalued.length > 0 || c.stale.length > 0) && (
        <Banner>
          Data quality: {c.unvalued.length} asset(s) have no valuation and are <strong>excluded</strong> from the totals; {c.stale.length} valuation(s) are older than 90 days.
        </Banner>
      )}
      <Card title="Net worth">
        <div className="big" data-testid="net-worth"><Money value={nw.netWorth} /></div>
        <p className="muted">
          Assets <Money value={nw.totalAssets} /> − Liabilities <Money value={nw.totalLiabilities} />, as of {nw.asOf}. Based on {c.assetsCounted} valued asset(s) (completeness {(c.ratio * 100).toFixed(0)}%).
        </p>
      </Card>
      <Card title="Allocation">
        {alloc.length === 0 ? (
          <p className="muted">Add assets and valuations in “Assets &amp; liabilities” to see your allocation.</p>
        ) : (
          <table>
            <thead><tr><th>Class</th><th className="num">Value</th><th className="num">Share</th><th /></tr></thead>
            <tbody>
              {alloc.map((r) => (
                <tr key={r.classKey}>
                  <td>{className(r.classKey)}</td>
                  <td className="num"><Money value={r.value} /></td>
                  <td className="num">{(r.share * 100).toFixed(1)}%</td>
                  <td><ShareBar share={r.share} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
