import { allocation, netWorth, validateWealthRange } from "@wealth/engine";
import { paise, type SnapshotScope } from "@wealth/domain";
import type { WealthDb } from "@wealth/data";
import { db, repos } from "./db";
import { portfolioData, portfolioTablesFor, linkedValuations } from "./portfolio";

import { exampleDate, isPlayground } from "./playground";

export function today(now?: Date): string {
  const clock = now ?? new Date();
  const date = [clock.getFullYear(), String(clock.getMonth() + 1).padStart(2, "0"), String(clock.getDate()).padStart(2, "0")].join("-");
  return isPlayground && !now && date < exampleDate ? exampleDate : date;
}

export const wealthTables=(d:WealthDb)=>[d.assets,d.valuations,d.liabilities,d.assetClasses,d.ownerships,d.profiles,d.snapshots,...portfolioTablesFor(d)];

export async function wealthData(d=db) {
  return d.transaction("r", wealthTables(d), async () => {
    const portfolio = await portfolioData(d);
    return {
      portfolio,
      assets: portfolio.assets,
      valuations: portfolio.valuations,
      liabilities: await d.liabilities.toArray(),
      classes: await d.assetClasses.toArray(),
      ownerships: await d.ownerships.toArray(),
      profiles: await d.profiles.filter(p=>!p.deletedAt).toArray(),
      snapshots: (await d.snapshots.filter(s=>!s.deletedAt).toArray()).sort((a, b) => a.date.localeCompare(b.date)),
    };
  });
}

/** Run inside the caller's write transaction; rollback if the resulting counted totals overflow. */
export async function assertWealthRange(d = db, date = today()) {
  const data = await wealthData(d);
  validateWealthRange({ ...data.portfolio, classes: data.classes, liabilities: data.liabilities }, date);
}

export function overview(data: Awaited<ReturnType<typeof wealthData>>, asOf: string, profileId?: string, inspect = false) {
  const linked = linkedValuations(data.portfolio, asOf, inspect);
  const nw = netWorth({ ...data, valuations: linked.valuations, asOf, profileId });
  const byLiquidity = { liquid: paise(0), semi_liquid: paise(0), illiquid: paise(0) };
  const byAsset = new Map(data.assets.map(a => [a.id, a]));
  for (const line of nw.lines) {
    const l = byAsset.get(line.assetId)!.liquidity;
    byLiquidity[l] = paise(byLiquidity[l] + line.value);
  }
  return { ...nw, portfolioIssues: linked.issues, linkEvidence: linked.links, unlinkedPositions: linked.unlinked, portfolioReviewUnavailable: linked.reviewUnavailable, byLiquidity, allocation: allocation(nw.lines, { rollUp: true }) };
}

/** Shared presentation facts for Home and Welcome; the canonical projection owns all amounts. */
export function recordedOverviewStatus(data:Awaited<ReturnType<typeof wealthData>>,n:ReturnType<typeof overview>) {
  const c=n.completeness;
  return {
    assetsKnown:n.lines.length>0,
    debtsKnown:n.contributions.some(x=>x.subjectType==="liability"&&x.status==="included"),
    estimated:n.contributions.some(x=>x.status==="included"&&x.kind==="estimated")||data.liabilities.some(l=>!l.deletedAt&&l.source==="quick setup estimate"),
    partial:c.unvalued.length+c.unowned.length+n.portfolioIssues.length>0||n.contributions.some(x=>x.status==="future"&&x.subjectType==="liability"),
    stale:c.stale.length+c.staleLiabilities.length>0,
  };
}

export function captureScope(data:Awaited<ReturnType<typeof wealthData>>,n:ReturnType<typeof overview>):SnapshotScope {
  const assets=new Map(data.assets.map(a=>[a.id,a]));
  const liabilities=new Map(data.liabilities.map(a=>[a.id,a]));
  const roots=new Map(n.lines.map(l=>[l.assetId,l.rootClassKey??l.classKey]));
  return {totalAssets:n.totalAssets,totalLiabilities:n.totalLiabilities,netWorth:n.netWorth,
    byClass:Object.fromEntries(n.allocation.map(a=>[a.classKey,a.value])),
    accounts:n.contributions.filter(c=>c.status==="included").map(c=>({id:c.subjectId,kind:c.subjectType,
      name:(c.subjectType==="asset"?assets:liabilities).get(c.subjectId)?.name??"Record",
      classKey:c.subjectType==="asset"?roots.get(c.subjectId):undefined,value:c.contribution,asOf:c.asOf}))};
}

/** A point-in-time household capture, never a reconstruction from today's balances. One capture per calendar day. */
export async function captureSnapshot() {
  return db.transaction("rw", wealthTables(db), async () => {
    const date = today();
    const existing = await db.snapshots.where("date").equals(date).first();
    if (existing) throw new Error("Today's snapshot already exists. Historical captures are not overwritten.");
    const data=await wealthData();
    const n = overview(data, date);
    if (n.portfolioIssues.length) throw new Error("Resolve linked portfolio valuation issues before capturing wealth.");
    if (!n.contributions.some(c=>c.status==="included")) throw new Error("Record an asset valuation or liability before capturing wealth.");
    return repos.snapshots.create({
      date, netWorth: n.netWorth, totalAssets: n.totalAssets, totalLiabilities: n.totalLiabilities,
      byClass: Object.fromEntries(n.allocation.map(a => [a.classKey, a.value])), completeness: n.completeness.ratio,
      details:{household:captureScope(data,n),profiles:data.profiles.map(p=>({id:p.id,name:p.name,scope:captureScope(data,overview(data,date,p.id))}))},
    });
  });
}
