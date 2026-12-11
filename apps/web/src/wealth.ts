import { allocation, netWorth } from "@wealth/engine";
import { paise, type SnapshotScope } from "@wealth/domain";
import { db, repos } from "./db";
import { portfolioData, portfolioTables, linkedValuations } from "./portfolio";

export function today(now = new Date()): string {
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
}

export async function wealthData() {
  return db.transaction("r", [db.assets, db.valuations, db.liabilities, db.assetClasses, db.ownerships, db.profiles, db.snapshots, ...portfolioTables], async () => {
    const portfolio = await portfolioData();
    return {
      portfolio,
      assets: portfolio.assets,
      valuations: portfolio.valuations,
      liabilities: await db.liabilities.toArray(),
      classes: await db.assetClasses.toArray(),
      ownerships: await db.ownerships.toArray(),
      profiles: await repos.profiles.list(),
      snapshots: (await repos.snapshots.list()).sort((a, b) => a.date.localeCompare(b.date)),
    };
  });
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
  return db.transaction("rw", [db.assets, db.valuations, db.liabilities, db.assetClasses, db.ownerships, db.profiles, db.snapshots, ...portfolioTables], async () => {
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
