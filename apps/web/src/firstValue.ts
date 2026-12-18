import { parseRupeesString, type Asset, type AssetClassDef, type Liability, type Valuation, type RecordMeta, type Paise, type Liquidity, type CashFlowRecord, paise } from "@wealth/domain";
import { netWorth, QUICK_SETUP_PLAN_SOURCE } from "@wealth/engine";

export const fields = [
  { key: "cash", name: "Bank savings", liquidity: "liquid" },
  { key: "fixed_deposit", name: "Fixed deposits", liquidity: "semi_liquid" },
  { key: "real_estate.residential", name: "Home value", liquidity: "illiquid" },
  { key: "epf", name: "Employee provident fund (EPF)", liquidity: "illiquid" },
  { key: "ppf", name: "Public provident fund (PPF)", liquidity: "illiquid" },
  { key: "equity", name: "Stocks", liquidity: "semi_liquid" },
  { key: "mutual_fund", name: "Mutual funds", liquidity: "semi_liquid" },
  { key: "gold", name: "Gold", liquidity: "semi_liquid" },
  { key: "other", name: "Other assets", liquidity: "illiquid" },
] as const satisfies readonly { key: string; name: string; liquidity: Liquidity }[];

export type Amounts = Record<string, string>;
export function readAmount(raw: string | undefined): Paise | null {
  const p = parseRupeesString(raw ?? "");
  return p !== null && p >= 0 ? p : null;
}

export function preview(amounts: Amounts, classes: AssetClassDef[], date: string) {
  if (Object.values(amounts).some(v=>v.trim()!==""&&readAmount(v)===null)) throw new Error("Enter a valid non-negative amount.");
  const meta = (id: string): RecordMeta => ({ id, version: 1, createdAt: date+"T00:00:00Z", updatedAt: date+"T00:00:00Z" });
  const assets: Asset[] = [];
  const valuations: Valuation[] = [];
  const liabilities: Liability[] = [];
  for (const field of fields) {
    const value = readAmount(amounts[field.key]);
    if (value === null) continue;
    if (!classes.some(c=>c.key===field.key && !c.deletedAt && c.countsTowardsNetWorth)) throw new Error("This category is unavailable. Use the detailed workspace.");
    assets.push({ ...meta(field.key), name: field.name, classKey: field.key, currency: "INR", liquidity: field.liquidity, tags: [] });
    valuations.push({ ...meta("value-"+field.key), assetId: field.key, value, asOf: date, kind: "estimated", source: "quick setup" });
  }
  const debt = readAmount(amounts.debt);
  if (debt !== null) liabilities.push({ ...meta("debt"), name: "Outstanding loans", kind: "other", outstanding: debt, asOf: date, source: "quick setup estimate" });
  const result = netWorth({ assets, valuations, liabilities, classes, asOf: date });
  if (result.lines.length !== assets.length) throw new Error("A category is not available for wealth calculations.");
  return { result, assets, valuations, liabilities };
}


/** Explicit planned totals only. Split combined spending before storing it. */
export function monthlyPlanDraft(amounts: Amounts, date: string) {
  const income=readAmount(amounts.income), spending=readAmount(amounts.spending), emi=readAmount(amounts.emi);
  if(spending!==null&&(emi===null||emi>spending))throw new Error("Enter the EMI portion of spending (0 if none), no greater than total spending.");
  if(spending===null&&emi!==null)throw new Error("Enter total spending or clear the EMI amount.");
  const rows:Omit<CashFlowRecord,keyof RecordMeta>[]=[];
  const add=(kind:CashFlowRecord["kind"],name:string,amount:Paise)=>rows.push({kind,name,amount,category:"Starting monthly total",date:date.slice(0,7)+"-01",mode:"monthly_plan",essential:false,source:QUICK_SETUP_PLAN_SOURCE});
  if(income!==null)add("income","Take-home income",income);
  if(spending!==null&&emi!==null){
    add("expense","Living expenses (excluding EMIs)",paise(spending-emi));
    add("debt_payment","Loan payments / EMIs",emi);
  }
  return rows;
}
