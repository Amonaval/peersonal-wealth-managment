import { expect, it } from "vitest";
import { paise, type Asset, type AssetClassDef, type Liability, type Ownership, type RecordMeta, type Valuation } from "@wealth/domain";
import { netWorth } from "./networth";
import { resolveWealthLinks, type WealthLinkInput } from "./wealth-links";

const date = "2026-12-10";
const meta = (id: string): RecordMeta => ({ id, version: 1, createdAt: date + "T00:00:00Z", updatedAt: date + "T00:00:00Z" });
const asset = (id: string, classKey = "equity"): Asset => ({ ...meta(id), name: id, classKey, currency: "INR", liquidity: "liquid", tags: [] });
const mark = (id: string, assetId: string, value: number, asOf = date): Valuation => ({ ...meta(id), assetId, value: paise(value), asOf, kind: "manual", source: "synthetic" });
const classes: AssetClassDef[] = ["equity", "cash", "property", "deposit", "insurance_cover"].map(key => ({
  ...meta(key), key, name: key, builtIn: true, valuationMethod: "manual", countsTowardsNetWorth: key !== "insurance_cover",
}));
function fixture(): WealthLinkInput {
  return {
    assets: [asset("bank","cash"), asset("home","property"), asset("stock"), asset("fd","deposit")],
    valuations: [mark("b","bank",50_000_000), mark("h","home",600_000_000), mark("s","stock",100_000_000), mark("f","fd",80_000_000), mark("future","stock",20_000_000,"2026-12-11")],
    links: [{ ...meta("link"), assetId: "stock", accountId: "account", instrumentId: "share" }],
    accounts: [{ ...meta("account"), name: "Account", provider: "Synthetic", profileId: "p", kind: "demat" }],
    instruments: [{ ...meta("share"), key: "SHARE", name: "Share", kind: "equity" }, { ...meta("other"), key: "OTHER", name: "Other", kind: "equity" }],
    events: ["share","other"].map(instrumentId => ({ ...meta(instrumentId), accountId: "account", instrumentId, date, kind: "buy", units: 2_000_000_000, gross: paise(100_000_000), charges: paise(0), externalId: instrumentId, source: "synthetic", sequence: 0 })),
    prices: [{ ...meta("price"), instrumentId: "share", date, price: paise(60_000), source: "synthetic mark" }, { ...meta("other-price"), instrumentId: "other", date, price: paise(15_000), source: "synthetic mark" }],
  };
}
const loan: Liability = { ...meta("loan"), name: "Loan", kind: "home_loan", outstanding: paise(200_000_000), asOf: date, source: "synthetic debt" };
function calculate(data: WealthLinkInput, liabilities = [loan], ownerships?: Ownership[], profileId?: string) {
  const linked = resolveWealthLinks(data,date);
  return { linked, nw: netWorth({ asOf: date, assets: data.assets, valuations: linked.valuations, liabilities, classes, ownerships, profileId }) };
}

it("reconciles independently calculated ₹65 lakh without adding manual or unlinked holdings", () => {
  const { linked, nw } = calculate(fixture());
  expect([nw.totalAssets,nw.totalLiabilities,nw.netWorth]).toEqual([850_000_000,200_000_000,650_000_000]);
  expect(linked.links[0]).toMatchObject({ status: "resolved", manual: { value: 100_000_000 }, position: { value: 120_000_000 } });
  expect(linked.unlinked.map(p => p.value)).toEqual([30_000_000]);
  expect(nw.contributions.find(c => c.subjectId === "stock")).toMatchObject({ status: "included", sourceId: "ledger:link", contribution: 120_000_000 });
  expect(nw.contributions.reduce((sum,c) => sum + (c.subjectType === "asset" ? c.contribution : -c.contribution),0)).toBe(650_000_000);
});

it("fails closed for conflicting positions, missing prices, and restores the manual mark on unlink", () => {
  const data = fixture();
  data.assets.push(asset("duplicate"));
  data.valuations.push(mark("dup","duplicate",100_000_000));
  data.links.push({ ...data.links[0]!, id: "duplicate-link", assetId: "duplicate" });
  const conflict = calculate(data);
  expect(conflict.linked.links.map(e => e.status)).toEqual(["conflict","conflict"]);
  expect(conflict.linked.issues).toHaveLength(2);
  expect(conflict.nw.totalAssets).toBe(730_000_000);
  const missing = fixture();
  missing.prices = [];
  expect(calculate(missing).nw.totalAssets).toBe(730_000_000);
  expect(calculate(missing).linked.links[0]?.status).toBe("missing_value");
  missing.links = [];
  expect(calculate(missing).nw.totalAssets).toBe(830_000_000);
});

it("explains exclusions and exact per-item ownership scaling of assets and debt", () => {
  const data = fixture();
  data.assets.push(asset("cover","insurance_cover"), asset("missing"), { ...asset("archived"), deletedAt: date }, asset("later"));
  data.valuations.push(mark("cover-mark","cover",99), mark("later-mark","later",99,"2026-12-11"));
  const future = { ...loan, id: "future-loan", asOf: "2026-12-11" };
  const all = calculate(data,[loan,future]).nw;
  expect(all.contributions.map(c => [c.subjectId,c.status])).toEqual([
    ["bank","included"],["home","included"],["stock","included"],["fd","included"],["cover","excluded_class"],["missing","missing_value"],["archived","archived"],["later","missing_value"],["loan","included"],["future-loan","future"],
  ]);
  const shares: Ownership[] = (["asset","liability"] as const).flatMap(subjectType => ["p","q"].map(profileId => ({
    ...meta(subjectType+profileId), subjectType, subjectId: subjectType === "asset" ? "stock" : "loan", profileId, legalBps: 5000, economicBps: 5000, taxBps: 5000,
  })));
  const profile = calculate(data,[loan],shares,"p").nw;
  expect([profile.totalAssets,profile.totalLiabilities,profile.netWorth]).toEqual([60_000_000,100_000_000,-40_000_000]);
  expect(profile.contributions.find(c => c.subjectId === "stock")?.ownershipBps).toBe(5000);
});
