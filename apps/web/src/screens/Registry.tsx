import { useState, type FormEvent } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { parseRupeesString, type Liquidity } from "@wealth/domain";
import { Card, Field, Money } from "@wealth/ui";
import { db, repos } from "../db";

const today = () => new Date().toISOString().slice(0, 10);

export function Registry() {
  const data = useLiveQuery(async () => ({
    assets: (await repos.assets.list()).sort((a, b) => a.name.localeCompare(b.name)),
    valuations: await db.valuations.toArray(),
    liabilities: await repos.liabilities.list(),
    classes: await db.assetClasses.toArray(),
  }));
  const [error, setError] = useState<string | null>(null);
  if (!data) return <p>Loading…</p>;
  const latest = (assetId: string) =>
    data.valuations.filter((v) => v.assetId === assetId && !v.deletedAt).sort((a, b) => b.asOf.localeCompare(a.asOf))[0];

  async function addAsset(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const value = parseRupeesString(String(f.get("value")));
    if (value === null) return setError("Enter a valid amount (up to 2 decimals).");
    setError(null);
    const asset = await repos.assets.create({
      name: String(f.get("name")).trim(),
      classKey: String(f.get("classKey")),
      currency: "INR",
      liquidity: String(f.get("liquidity")) as Liquidity,
      tags: [],
    });
    await repos.valuations.create({ assetId: asset.id, value, asOf: String(f.get("asOf")), kind: "manual", source: "user" });
    e.currentTarget.reset();
  }

  async function addLiability(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const outstanding = parseRupeesString(String(f.get("outstanding")));
    if (outstanding === null) return setError("Enter a valid amount (up to 2 decimals).");
    setError(null);
    await repos.liabilities.create({ name: String(f.get("name")).trim(), kind: "other", outstanding, asOf: String(f.get("asOf")), source: "user" });
    e.currentTarget.reset();
  }

  return (
    <>
      {error && <p role="alert" style={{ color: "var(--danger)" }}>{error}</p>}
      <Card title="Add asset">
        <form onSubmit={addAsset} className="row" aria-label="Add asset">
          <Field label="Name"><input name="name" required aria-label="Asset name" /></Field>
          <Field label="Class">
            <select name="classKey" aria-label="Asset class">
              {data.classes.filter((c) => c.countsTowardsNetWorth).map((c) => <option key={c.key} value={c.key}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Liquidity">
            <select name="liquidity" aria-label="Liquidity"><option value="liquid">Liquid</option><option value="semi_liquid">Semi-liquid</option><option value="illiquid">Illiquid</option></select>
          </Field>
          <Field label="Current value (₹)"><input name="value" required inputMode="decimal" aria-label="Current value" /></Field>
          <Field label="Valued on"><input name="asOf" type="date" required defaultValue={today()} aria-label="Valuation date" /></Field>
          <button className="btn" type="submit">Add asset</button>
        </form>
      </Card>
      <Card title="Assets">
        <table>
          <thead><tr><th>Name</th><th>Class</th><th className="num">Value</th><th>As of</th><th /></tr></thead>
          <tbody>
            {data.assets.map((a) => {
              const v = latest(a.id);
              return (
                <tr key={a.id}>
                  <td>{a.name}</td>
                  <td>{data.classes.find((c) => c.key === a.classKey)?.name}</td>
                  <td className="num">{v ? <Money value={v.value} /> : <span className="muted">no valuation</span>}</td>
                  <td>{v ? `${v.asOf} (${v.kind})` : "—"}</td>
                  <td><button className="btn secondary" onClick={() => repos.assets.remove(a.id)} aria-label={`Archive ${a.name}`}>Archive</button></td>
                </tr>
              );
            })}
            {data.assets.length === 0 && <tr><td colSpan={5} className="muted">No assets yet.</td></tr>}
          </tbody>
        </table>
      </Card>
      <Card title="Liabilities">
        <form onSubmit={addLiability} className="row" aria-label="Add liability">
          <Field label="Name"><input name="name" required aria-label="Liability name" /></Field>
          <Field label="Outstanding (₹)"><input name="outstanding" required inputMode="decimal" aria-label="Outstanding amount" /></Field>
          <Field label="As of"><input name="asOf" type="date" required defaultValue={today()} aria-label="Liability date" /></Field>
          <button className="btn" type="submit">Add liability</button>
        </form>
        <table>
          <thead><tr><th>Name</th><th className="num">Outstanding</th><th>As of</th><th /></tr></thead>
          <tbody>
            {data.liabilities.map((l) => (
              <tr key={l.id}>
                <td>{l.name}</td><td className="num"><Money value={l.outstanding} /></td><td>{l.asOf}</td>
                <td><button className="btn secondary" onClick={() => repos.liabilities.remove(l.id)} aria-label={`Archive ${l.name}`}>Archive</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}
