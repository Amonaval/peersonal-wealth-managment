import { createHash } from "node:crypto";
import { log } from "node:console";
import { readFile, writeFile } from "node:fs/promises";
import { argv } from "node:process";
import { URL } from "node:url";
import { BUILT_IN_CLASSES } from "../packages/domain/src/defaults.ts";

const date = "2026-12-11";
const createdAt = date + "T12:00:00.000Z";
const row = (id, fields) => ({ id, version: 1, createdAt, updatedAt: createdAt, deletedAt: null, ...fields });
const inr = rupees => rupees * 100;
const profiles = [
  row("arjun", { name: "Arjun Rao", relation: "self" }),
  row("meera", { name: "Meera Rao", relation: "spouse" }),
  row("tara", { name: "Tara Rao", relation: "child" }),
  row("leela", { name: "Leela Rao", relation: "parent" }),
  row("rao-huf", { name: "Rao Family HUF", relation: "other" }),
];
const registry = [
  ["equity", "Arjun direct shares", 180000, "arjun", "liquid"],
  ["mutual_fund", "Meera diversified fund", 150000, "meera", "liquid"],
  ["etf", "HUF index ETF", 90000, "rao-huf", "liquid"],
  ["debt", "Leela government bonds", 400000, "leela", "semi_liquid"],
  ["fixed_deposit", "Leela fixed deposit", 650000, "leela", "semi_liquid"],
  ["cash", "Family joint savings", 180000, "arjun", "liquid"],
  ["gold", "Family inherited gold", 43000, "leela", "semi_liquid"],
  ["gold.jewellery", "Meera jewellery", 220000, "meera", "illiquid"],
  ["gold.coins_bars", "HUF gold coins", 120000, "rao-huf", "semi_liquid"],
  ["gold.etf_fund", "Meera gold ETF", 72000, "meera", "liquid"],
  ["gold.sgb", "Leela gold bond", 160000, "leela", "semi_liquid"],
  ["silver", "HUF silver", 33000, "rao-huf", "semi_liquid"],
  ["real_estate", "HUF property interest", 300000, "rao-huf", "illiquid"],
  ["real_estate.residential", "Rao family home", 6400000, "arjun", "illiquid"],
  ["real_estate.commercial", "HUF rental shop", 2250000, "rao-huf", "illiquid"],
  ["real_estate.land", "Leela agricultural land", 1200000, "leela", "illiquid"],
  ["epf", "Arjun EPF", 870000, "arjun", "illiquid"],
  ["ppf", "Meera PPF", 410000, "meera", "illiquid"],
  ["nps", "Arjun NPS", 340000, "arjun", "illiquid"],
  ["ssy", "Tara SSY", 120000, "tara", "illiquid"],
  ["business", "HUF business interest", 520000, "rao-huf", "illiquid"],
  ["loan_receivable", "Meera loan receivable", 78000, "meera", "semi_liquid"],
  ["insurance_cover", "Arjun term cover reference", 5000000, "arjun", "illiquid"],
  ["other", "Tara prepaid school credit", 0, "tara", "semi_liquid"],
  ["custom_education_reserve", "Tara education reserve", 27500, "tara", "liquid"],
  ["cash", "HUF current account", 125000, "rao-huf", "liquid", "huf-bank"],
  ["other", "Leela unvalued collection", null, "leela", "illiquid", "unknown-collection"],
];
const loanAmounts = [
  ["home_loan", "Rao home loan", 2350000, "arjun"],
  ["vehicle_loan", "Family car loan", 270000, "meera"],
  ["personal_loan", "Arjun personal loan", 95000, "arjun"],
  ["credit_card", "Meera card balance", 18369, "meera"],
  ["education_loan", "Arjun education loan", 56000, "arjun"],
  ["other", "HUF equipment payable", 42000, "rao-huf"],
];
const assetClasses = [
  ...BUILT_IN_CLASSES.map(c => row("class-" + c.key, { ...c, builtIn: true })),
  row("class-education-reserve", { key: "custom_education_reserve", name: "Education reserves", builtIn: false, countsTowardsNetWorth: true, valuationMethod: "manual" }),
];
const assets = registry.map(([classKey, name, , , liquidity, suffix]) =>
  row("asset-" + (suffix ?? classKey), { classKey, name, currency: "INR", liquidity, tags: ["synthetic", "rao-family"] }));
const valuations = registry.flatMap(([classKey, , value, , , suffix]) => value === null ? [] :
  [row("value-" + (suffix ?? classKey), { assetId: "asset-" + (suffix ?? classKey), asOf: date, kind: "manual", source: "Synthetic family fixture", value: inr(value) })]);
valuations.push(row("bank-prior-mark", { assetId: "asset-cash", asOf: "2026-11-30", kind: "manual", source: "Synthetic previous balance", value: inr(170000) }));
const liabilities = loanAmounts.map(([kind, name, balance], i) =>
  row("loan-" + kind, { kind, name, outstanding: inr(balance), asOf: date, annualRatePct: 7.5 + i, source: "Synthetic loan statement" }));
function share(subjectType, subjectId, profileId, bps) {
  return row("owner-" + subjectId + "-" + profileId, { subjectType, subjectId, profileId, legalBps: bps, economicBps: bps, taxBps: bps });
}
const jointlyHeld = new Set(["asset-cash", "asset-real_estate.residential", "loan-home_loan"]);
const ownerships = [...registry.map(a => ["asset", "asset-" + (a[5] ?? a[0]), a[3]]),
  ...loanAmounts.map(a => ["liability", "loan-" + a[0], a[3]])].flatMap(([type, id, owner]) =>
  jointlyHeld.has(id) ? [share(type, id, "arjun", 6000), share(type, id, "meera", 4000)] : [share(type, id, owner, 10000)]);
const investmentAccounts = [
  row("arjun-demat", { name: "Arjun demat", kind: "demat", provider: "Synthetic broker", profileId: "arjun" }),
  row("meera-folio", { name: "Meera MF folio", kind: "mutual_fund", provider: "Synthetic AMC", profileId: "meera" }),
  row("huf-demat", { name: "Rao HUF demat", kind: "demat", provider: "Synthetic broker", profileId: "rao-huf" }),
  row("leela-investments", { name: "Leela investment account", kind: "other", provider: "Synthetic provider", profileId: "leela" }),
];
const holdings = [
  ["DEMO-EQ", "Demo equity", "equity", "arjun-demat", 100, 1800],
  ["DEMO-MF", "Demo diversified fund", "mutual_fund", "meera-folio", 1000, 150],
  ["DEMO-ETF", "Demo index ETF", "etf", "huf-demat", 300, 300],
];
const instruments = holdings.map(([id, name, kind]) => row(id, { key: id, name, kind }));
const investmentEvents = holdings.map(([id, , , accountId, units, price], i) =>
  row("open-" + id, { accountId, instrumentId: id, date: "2026-09-01", kind: "opening", units: units * 1_000_000, gross: inr(units * (price - 10)), charges: 0, sequence: i + 1, externalId: "open-" + id, source: "Synthetic opening" }));
const investmentPrices = holdings.map(([id, , , , , price]) => row("price-" + id, { instrumentId: id, date, price: inr(price), source: "Synthetic price" }));
const holdingObservations = holdings.map(([id, , , accountId, units]) =>
  row("statement-" + id, { instrumentId: id, accountId, date, units: units * 1_000_000, source: "Synthetic statement" }));
const portfolioLinks = holdings.map(([id, , kind, accountId]) => row("link-" + id, { instrumentId: id, accountId, assetId: "asset-" + kind }));
const flows = [
  ["income", "Salary receipts", 165000], ["expense", "Family groceries", 18000],
  ["tax", "Tax instalment", 9000], ["debt_payment", "Home EMI", 24500],
  ["investment", "Monthly SIP", 15000], ["withdrawal", "Deposit withdrawal", 2250],
  ["transfer", "Own-account transfer", 8000],
];
const cashFlowRecords = ["actual", "monthly_plan"].flatMap(mode => flows.map(([kind, name, amount], i) => row(
  mode + "-" + kind, {
    name: (mode === "monthly_plan" ? "Planned " : "") + name, mode, kind,
    date: "2026-12-0" + (i + 1), amount: inr(amount), category: "Synthetic household", essential: kind === "expense", source: "Synthetic entry",
  })));
cashFlowRecords.push(row("previous-income", { name: "November income summary", mode: "actual", kind: "income", date: "2026-11-01", amount: inr(155000), category: "Monthly total", essential: false, source: "monthly wealth book" }));
cashFlowRecords.push(row("previous-expense", { name: "November expense summary", mode: "actual", kind: "expense", date: "2026-11-01", amount: inr(26000), category: "Monthly total", essential: false, source: "monthly wealth book" }));
cashFlowRecords.push(row("previous-tax", { name: "November tax summary", mode: "actual", kind: "tax", date: "2026-11-01", amount: 0, category: "Monthly total", essential: false, source: "monthly wealth book" }));
cashFlowRecords.push(row("previous-debt", { name: "November loan payments", mode: "actual", kind: "debt_payment", date: "2026-11-01", amount: inr(24500), category: "Monthly total", essential: false, source: "monthly wealth book" }));
const protectionPolicies = [
  ["term_life", "Arjun term cover", "Arjun Rao", 5000000, 14000],
  ["health", "Family health cover", "Rao household", 2000000, 17500],
  ["disability", "Meera income protection", "Meera Rao", 1200000, 7500],
  ["other", "Leela accident cover", "Leela Rao", 500000, 3500],
].map(([kind, name, insured, cover, premium]) => row("policy-" + kind, { kind, name, insured, cover: inr(cover), annualPremium: inr(premium), provider: "Synthetic insurer", startDate: "2026-04-01", endDate: "2027-03-31", notes: "Illustrative contract" }));
const monthlyObservations = [
  row("reported-bank-oct", { month: "2026-10", subjectKey: "category:cash", classKey: "cash", name: "Cash & bank", kind: "category", value: inr(265000) }),
  row("reported-bank-nov-v1", { month: "2026-11", subjectKey: "category:cash", classKey: "cash", name: "Cash & bank", kind: "category", value: inr(295000) }),
  row("reported-bank-nov-v2", { month: "2026-11", subjectKey: "category:cash", classKey: "cash", name: "Cash & bank", kind: "category", value: inr(300000), supersedesId: "reported-bank-nov-v1" }),
  row("reported-gold-nov", { month: "2026-11", subjectKey: "category:gold", classKey: "gold", name: "Gold & precious metals", kind: "category", value: inr(630000) }),
  row("reported-child-nov", { month: "2026-11", subjectKey: "asset:asset-ssy", classKey: "ssy", name: "Tara SSY", kind: "asset", value: inr(115000) }),
  row("reported-legacy", { subjectKey: "category:cash", classKey: "cash", name: "Cash & bank", kind: "category", value: inr(99000) }),
];

function summarize(at, accounts) {
  const byClass = {};
  let totalAssets = 0;
  let totalLiabilities = 0;
  for (const a of accounts) {
    if (a.kind === "asset") {
      totalAssets += a.value;
      byClass[a.classKey] = (byClass[a.classKey] ?? 0) + a.value;
    } else totalLiabilities += a.value;
  }
  return { accounts: accounts.map(a => ({ ...a, asOf: at })), totalAssets, totalLiabilities, netWorth: totalAssets - totalLiabilities, byClass };
}
const classRoots = new Map(assetClasses.map(c => [c.key, c.parentKey ?? c.key]));
const snapshots = ["2026-09-30", "2026-10-31", "2026-11-30"].map((at, index) => {
  const accounts = [
    ...registry.flatMap(([key, name, value, , , suffix]) => value === null || key === "insurance_cover" ? [] :
      [{ id: "asset-" + (suffix ?? key), name, classKey: classRoots.get(key), kind: "asset", value: inr(Math.max(0, value - (3 - index) * 2500)) }]),
    ...liabilities.map(l => ({ id: l.id, name: l.name, kind: "liability", value: l.outstanding + inr((3 - index) * 750) })),
  ];
  const household = summarize(at, accounts);
  const profileDetails = profiles.map(p => ({ id: p.id, name: p.name, scope: summarize(at,
    accounts.flatMap(account => {
      const own = ownerships.find(o => o.profileId === p.id && o.subjectId === account.id);
      return own ? [{ ...account, value: Math.round(account.value * own.economicBps / 10000) }] : [];
    })) }));
  const { accounts: _accounts, ...summary } = household;
  const valued = accounts.filter(a => a.kind === "asset").length;
  return row("capture-" + at, { date: at, ...summary, completeness: valued / (valued + 1), details: { household, profiles: profileDetails } });
});
const importBatches = [row("synthetic-legacy-import", { adapter: "fixture", adapterVersion: "1", fileName: "synthetic.csv", fileHash: "synthetic-file-hash", rowCount: 1, acceptedCount: 1, rejectedCount: 0, log: ["SYNTHETIC"] })];
const transactions = [row("legacy-dividend", { assetId: "asset-equity", date: "2026-09-20", type: "dividend", amount: inr(500), importBatchId: importBatches[0].id, source: "Synthetic legacy transaction" })];
const tables = { profiles, assetClasses, assets, valuations, liabilities, ownerships, transactions, importBatches, snapshots,
  investmentAccounts, instruments, investmentEvents, investmentPrices, holdingObservations, portfolioLinks,
  cashFlowRecords, protectionPolicies, monthlyObservations };
const checksum = createHash("sha256").update(JSON.stringify(tables, (_key, value) =>
  value && typeof value === "object" && !Array.isArray(value)
    ? Object.fromEntries(Object.keys(value).sort().map(k => [k, value[k]])) : value)).digest("hex");
const envelope = { format: "wealthos-backup", schemaVersion: 5, createdAt, checksum };
const body = JSON.stringify(envelope, null, 2).slice(0, -2) + ',\n  "tables": {\n' +
  Object.entries(tables).map(([name, rows]) => '    ' + JSON.stringify(name) + ': [\n' +
    rows.map(record => "      " + JSON.stringify(record)).join(",\n") + "\n    ]").join(",\n") +
  "\n  }\n}\n";
const target = new URL("../docs/examples/rao-family.synthetic.json", import.meta.url);
if (argv.includes("--check")) {
  if (await readFile(target, "utf8") !== body) throw new Error("The family sample is stale. Run node scripts/generate-family-demo.mjs.");
  log("Synthetic family sample is up to date.");
} else {
  await writeFile(target, body);
  log("Wrote the synthetic family sample.");
}
