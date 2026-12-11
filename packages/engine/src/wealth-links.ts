import type { Asset, Instrument, InvestmentAccount, InvestmentEvent, InvestmentPrice, PortfolioLink, Valuation } from "@wealth/domain";
import { latestPrices, pricedPosition } from "./portfolio";
import { replayInvestment } from "./investment";
import { latestValuations } from "./networth";

export interface WealthLinkInput {
  assets: Asset[];
  valuations: Valuation[];
  links: PortfolioLink[];
  accounts: InvestmentAccount[];
  instruments: Instrument[];
  events: InvestmentEvent[];
  prices: InvestmentPrice[];
}

type Position = ReturnType<typeof pricedPosition>;
export interface LinkEvidence {
  link: PortfolioLink;
  manual: Valuation | null;
  position: Position | null;
  status: "resolved" | "inactive_asset" | "invalid" | "conflict" | "missing_value" | "replay_failed";
}

/** Replace, never append to a manual balance. Ambiguous active mappings fail closed on both sides. */
export function resolveWealthLinks(data: WealthLinkInput, date: string, inspect = true) {
  const active = data.links.filter(l => !l.deletedAt);
  const linked = new Set(active.map(l => l.assetId));
  const valuations = data.valuations.filter(v => !linked.has(v.assetId));
  if (!active.length && !inspect) return {
    valuations, issues: [] as string[], links: [] as LinkEvidence[],
    reviewUnavailable: false, unlinked: [] as Position[],
  };
  const manual = latestValuations(data.valuations, date);
  const issues: string[] = [];
  const links: LinkEvidence[] = [];
  const positions: Position[] = [];
  let reviewUnavailable = false;
  let replayFailed = false;
  const positionKey = (p: { accountId: string; instrumentId: string }) => JSON.stringify([p.accountId, p.instrumentId]);
  const linkedPositions = new Set(active.map(positionKey));
  const failedPositions = new Set<string>();
  const instruments = new Map(data.instruments.filter(i => !i.deletedAt).map(i => [i.id, i]));
  try {
    const prices = latestPrices(data.prices, date);
    for (const position of replayInvestment(data.events.filter(event => event.date <= date)).positions) {
      const key = positionKey(position);
      if (!inspect && !linkedPositions.has(key)) continue;
      try {
        positions.push(pricedPosition(position, prices.get(position.instrumentId), instruments.get(position.instrumentId)?.kind, date));
      } catch {
        reviewUnavailable = true;
        failedPositions.add(key);
      }
    }
  } catch {
    reviewUnavailable = true;
    replayFailed = true;
    if (active.length) issues.push("Ledger replay failed; linked balances excluded.");
  }
  const assetCounts = new Map<string, number>(), positionCounts = new Map<string, number>();
  for (const link of active) {
    assetCounts.set(link.assetId, (assetCounts.get(link.assetId) ?? 0) + 1);
    const key = positionKey(link);
    positionCounts.set(key, (positionCounts.get(key) ?? 0) + 1);
  }
  const byPosition = new Map(positions.map(p => [positionKey(p), p]));
  const assets = new Map(data.assets.map(a => [a.id, a]));
  const accounts = new Set(data.accounts.filter(a => !a.deletedAt).map(a => a.id));
  for (const link of active) {
    const asset = assets.get(link.assetId);
    const mark = manual.get(link.assetId);
    const position = byPosition.get(positionKey(link)) ?? null;
    const evidence: LinkEvidence = {
      link, manual: mark && (!asset?.acquisitionDate || mark.asOf >= asset.acquisitionDate) ? mark : null,
      position, status: "invalid",
    };
    links.push(evidence);
    if ((assetCounts.get(link.assetId) ?? 0) > 1 || (positionCounts.get(positionKey(link)) ?? 0) > 1) {
      evidence.status = "conflict";
      issues.push((asset?.name ?? "Missing asset") + ": conflicting active portfolio links; linked balances excluded.");
      continue;
    }
    if (!asset) { issues.push("Linked asset missing: " + link.assetId); continue; }
    if (asset.deletedAt || (asset.acquisitionDate && asset.acquisitionDate > date)) {
      evidence.status = "inactive_asset";
      continue;
    }
    if (!accounts.has(link.accountId) || asset.classKey !== instruments.get(link.instrumentId)?.kind) {
      issues.push(asset.name + ": invalid linked account, instrument or class.");
      continue;
    }
    if (replayFailed || failedPositions.has(positionKey(link))) {
      if (!replayFailed) issues.push(asset.name + ": priced position exceeds the supported range; linked balance excluded.");
      evidence.status = "replay_failed";
      continue;
    }
    if (!position || position.value === null) {
      evidence.status = "missing_value";
      issues.push(asset.name + ": ledger value missing; excluded, not replaced with stale manual balance.");
      continue;
    }
    evidence.status = "resolved";
    valuations.push({
      id: "ledger:" + link.id, assetId: asset.id,
      asOf: position.units === 0 ? date : position.price!.date, value: position.value,
      kind: "manual", source: "linked ledger: " + (position.units === 0 ? "closed position" : position.price!.source),
      version: 1, createdAt: link.createdAt, updatedAt: link.updatedAt,
    });
  }
  return {
    valuations, issues, links, reviewUnavailable,
    unlinked: positions.filter(p => p.units > 0 && !positionCounts.has(positionKey(p))),
  };
}
