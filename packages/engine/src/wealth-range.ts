import type { AssetClassDef, Liability } from "@wealth/domain";
import { netWorth } from "./networth";
import { resolveWealthLinks, type WealthLinkInput } from "./wealth-links";

/** Check the counted household totals, not a sum of every manual and ledger mark. */
export function validateWealthRange(data: WealthLinkInput & { classes: AssetClassDef[]; liabilities: Liability[] }, asOf: string) {
  const linked = resolveWealthLinks(data, asOf, false);
  // Unpriced linked positions may legitimately be missing, but failed replay can
  // hide an overflowing position. Do not accept a write on that basis.
  if (linked.reviewUnavailable && data.links.some(link => !link.deletedAt)) {
    throw new Error("Cannot verify linked wealth; resolve the ledger valuation first.");
  }
  try {
    netWorth({ ...data, valuations: linked.valuations, asOf });
  } catch (error) {
    if (error instanceof RangeError) throw new Error("Combined household balances exceed the supported amount range.");
    throw error;
  }
}
