import { db, repos } from "./db";
import { preview, monthlyPlanDraft, type Amounts } from "./firstValue";
import { validateCashFlow } from "@wealth/engine";
import { today } from "./wealth";

const welcomeKey = "wealth-os:welcome-dismissed:v1";

export function readWelcomeDismissed() {
  try { return localStorage.getItem(welcomeKey) === "yes"; } catch { return false; }
}

export function writeWelcomeDismissed(value: boolean) {
  try {
    if (value) localStorage.setItem(welcomeKey, "yes");
    else localStorage.removeItem(welcomeKey);
  } catch { /* session state still works when browser storage is restricted */ }
}

async function inspectWorkspace() {
  const classes = await db.assetClasses.toArray();
  const profiles = await db.profiles.toArray();
  // Count archived and non-registry records too: an existing workspace is not a new one.
  const counts = await Promise.all(db.tables.filter(t=>t.name!=="assetClasses"&&t.name!=="profiles").map(t=>t.count()));
  const empty = counts.every(n=>n===0) && !classes.some(c=>!c.builtIn||c.version!==1||c.deletedAt)
    && profiles.length===1 && profiles[0]?.name==="Me" && profiles[0]?.relation==="self"
    && profiles[0]?.version===1 && !profiles[0]?.deletedAt;
  return { empty, classes };
}

export function firstRunState() {
  return db.transaction("r", db.tables, inspectWorkspace);
}

/** Only a genuinely new workspace may receive starting balances. Atomic and retry-safe. */
export function saveStartingBalances(amounts: Amounts, savePlan=false) {
  return db.transaction("rw", db.tables, async () => {
    const state = await inspectWorkspace();
    if (!state.empty) throw new Error("Your workspace already contains records. Open it to review them; nothing was replaced.");
    const date=today(), draft = preview(amounts, state.classes, date);
    const plan=savePlan?monthlyPlanDraft(amounts,date):[];
    if (savePlan&&!plan.length) throw new Error("Enter at least one monthly amount.");
    if (!draft.assets.length && !draft.liabilities.length&&!plan.length) throw new Error("Enter at least one known amount.");
    for(const row of plan){validateCashFlow(row);await repos.cashFlowRecords.create(row);}
    for (const asset of draft.assets) {
      const value = draft.valuations.find(v=>v.assetId===asset.id)!;
      const saved = await repos.assets.create({
        name: asset.name, classKey: asset.classKey, currency:"INR",
        liquidity:asset.liquidity, tags:["quick-setup"],
        notes:"Approximate starting total. Refine or replace this balance instead of adding the same money again."
      });
      await repos.valuations.create({assetId:saved.id, value:value.value, asOf:value.asOf, kind:"estimated", source:"quick setup"});
    }
    for (const debt of draft.liabilities) {
      await repos.liabilities.create({name:debt.name,kind:debt.kind,outstanding:debt.outstanding,asOf:debt.asOf,source:debt.source,
        notes:"Approximate total outstanding loans. Refine or replace rather than duplicate."});
    }
  });
}
