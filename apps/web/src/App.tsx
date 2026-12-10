import { useState } from "react";
import { MoneyPrivacy } from "@wealth/ui";
import { Registry } from "./screens/Registry";
import { Backup } from "./screens/Backup";
import { Overview } from "./screens/Overview";
import { History } from "./screens/History";
import { Ownerships } from "./screens/Ownerships";

type Tab = "overview" | "registry" | "history" | "ownership" | "backup" | "guide";
const tabs: [Tab, string][] = [["overview", "Overview"], ["registry", "Assets & liabilities"], ["history", "Wealth history"], ["ownership", "Ownership"], ["backup", "Backup & export"], ["guide", "Guide & What's new"]];

export function App() {
  const [tab, setTab] = useState<Tab>("overview");
  const [privateMode, setPrivateMode] = useState(false);
  return (
    <div className="app">
      <header className="app-header">
        <div><h1>Wealth OS</h1><p className="muted">Your wealth. Your device. Your decisions.</p></div>
        <button className="btn secondary" aria-pressed={privateMode} onClick={() => {setPrivateMode(!privateMode); if (!privateMode) setTab("overview");}}>{privateMode ? "Show balances" : "Hide balances"}</button>
      </header>
      <nav className="nav" aria-label="Sections">
        {tabs.map(([k, label]) => <button key={k} className="tab" disabled={privateMode && (k === "registry" || k === "backup" || k === "ownership")} aria-current={tab === k ? "page" : undefined} onClick={() => setTab(k)}>{label}</button>)}
      </nav>
      <MoneyPrivacy.Provider value={privateMode}>
        <main>
          {privateMode && <p role="status" className="muted">Balance masking is on. This is not an app lock; names and percentages may remain visible.</p>}
          {tab === "overview" && <Overview />}
          {tab === "registry" && <Registry />}
          {tab === "history" && <History />}
          {tab === "ownership" && <Ownerships />}
          {tab === "backup" && <Backup />}
          {tab === "guide" && <section className="card"><h2>Getting started</h2><ol><li>Add your assets and outstanding liabilities.</li><li>Update valuations using their actual dates and sources.</li><li>Record a wealth snapshot to preserve today's balances.</li><li>Export a JSON backup and store it securely outside your browser.</li></ol><h2>What's new — M01</h2><p>Editable records, valuation history, local ownership profiles, wealth breakdown, historical captures and import safety improvements.</p><p className="muted">This release uses manual prices. No market feeds, bank connections or personalised investment advice.</p></section>}
        </main>
      </MoneyPrivacy.Provider>
      <footer className="disclaimer">Local record-keeping and educational analysis. Not investment, tax or legal advice. Values depend on your recorded balances. Back up regularly.</footer>
    </div>
  );
}
