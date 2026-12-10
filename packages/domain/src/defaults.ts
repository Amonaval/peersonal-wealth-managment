/** Built-in asset classes (seeded into the registry; users may add custom ones). */
export interface BuiltInClass {
  key: string;
  name: string;
  parentKey?: string;
  valuationMethod: "market_price" | "manual" | "accrual" | "none";
  countsTowardsNetWorth: boolean;
}

export const BUILT_IN_CLASSES: BuiltInClass[] = [
  { key: "equity", name: "Equity (direct)", valuationMethod: "market_price", countsTowardsNetWorth: true },
  { key: "mutual_fund", name: "Mutual funds", valuationMethod: "market_price", countsTowardsNetWorth: true },
  { key: "etf", name: "ETFs", valuationMethod: "market_price", countsTowardsNetWorth: true },
  { key: "debt", name: "Debt instruments", valuationMethod: "accrual", countsTowardsNetWorth: true },
  { key: "fixed_deposit", name: "Fixed deposits", valuationMethod: "accrual", countsTowardsNetWorth: true },
  { key: "cash", name: "Cash & bank", valuationMethod: "manual", countsTowardsNetWorth: true },
  { key: "gold", name: "Gold & precious metals", valuationMethod: "manual", countsTowardsNetWorth: true },
  { key: "gold.jewellery", name: "Gold jewellery", parentKey: "gold", valuationMethod: "manual", countsTowardsNetWorth: true },
  { key: "gold.coins_bars", name: "Gold coins & bars", parentKey: "gold", valuationMethod: "manual", countsTowardsNetWorth: true },
  { key: "gold.etf_fund", name: "Gold ETF / fund", parentKey: "gold", valuationMethod: "market_price", countsTowardsNetWorth: true },
  { key: "gold.sgb", name: "Sovereign Gold Bonds", parentKey: "gold", valuationMethod: "market_price", countsTowardsNetWorth: true },
  { key: "silver", name: "Silver", valuationMethod: "manual", countsTowardsNetWorth: true },
  { key: "real_estate", name: "Real estate", valuationMethod: "manual", countsTowardsNetWorth: true },
  { key: "real_estate.residential", name: "Residential", parentKey: "real_estate", valuationMethod: "manual", countsTowardsNetWorth: true },
  { key: "real_estate.commercial", name: "Commercial", parentKey: "real_estate", valuationMethod: "manual", countsTowardsNetWorth: true },
  { key: "real_estate.land", name: "Land", parentKey: "real_estate", valuationMethod: "manual", countsTowardsNetWorth: true },
  { key: "epf", name: "EPF", valuationMethod: "accrual", countsTowardsNetWorth: true },
  { key: "ppf", name: "PPF", valuationMethod: "accrual", countsTowardsNetWorth: true },
  { key: "nps", name: "NPS", valuationMethod: "market_price", countsTowardsNetWorth: true },
  { key: "ssy", name: "Sukanya Samriddhi (SSY)", valuationMethod: "accrual", countsTowardsNetWorth: true },
  { key: "business", name: "Business ownership", valuationMethod: "manual", countsTowardsNetWorth: true },
  { key: "loan_receivable", name: "Loans receivable", valuationMethod: "manual", countsTowardsNetWorth: true },
  { key: "insurance_cover", name: "Insurance coverage (not an asset)", valuationMethod: "none", countsTowardsNetWorth: false },
  { key: "other", name: "Other assets", valuationMethod: "manual", countsTowardsNetWorth: true },
];
