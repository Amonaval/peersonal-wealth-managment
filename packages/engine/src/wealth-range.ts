import type { AssetClassDef, Liability } from "@wealth/domain";
import { netWorth } from "./networth";
import { resolveWealthLinks, type WealthLinkInput } from "./wealth-links";

/** Check the counted household totals, not a sum of every manual and ledger mark. */
export function validateWealthRange(data: WealthLinkInput & { classes: AssetClassDef[]; liabilities: Liability[] }, asOf: string) {
  // Imported data can include future observations. Check each day where the
  // counted projection can change, including temporary peaks between marks.
  const dates = new Set([asOf]);
  const addDate = (date?: string | null) => { if (date && date > asOf) dates.add(date); };
  const assets = new Set(data.assets.filter(asset => !asset.deletedAt).map(asset => asset.id));
  const activeLinks = data.links.filter(link => !link.deletedAt && assets.has(link.assetId));
  const linkedAssets = new Set(activeLinks.map(link => link.assetId));
  const linkedInstruments = new Set(activeLinks.map(link => link.instrumentId));
  for (const asset of data.assets) if (assets.has(asset.id)) addDate(asset.acquisitionDate);
  for (const mark of data.valuations) if (!mark.deletedAt && assets.has(mark.assetId) && !linkedAssets.has(mark.assetId)) addDate(mark.asOf);
  for (const debt of data.liabilities) if (!debt.deletedAt) addDate(debt.asOf);
  for (const event of data.events) if (!event.deletedAt && linkedInstruments.has(event.instrumentId)) addDate(event.date);
  for (const price of data.prices) if (!price.deletedAt && linkedInstruments.has(price.instrumentId)) addDate(price.date);
  for (const date of [...dates].sort()) {
    const linked = resolveWealthLinks(data, date, false);
    // Missing prices are valid. A failed replay can hide a counted position.
    if (linked.links.some(link => link.status === "replay_failed")) {
      throw new Error("Cannot verify linked wealth on " + date + "; resolve the ledger valuation first.");
    }
    try {
      netWorth({ ...data, valuations: linked.valuations, asOf: date });
    } catch (error) {
      if (error instanceof RangeError) throw new Error("Combined household balances exceed the supported amount range on " + date + ".");
      throw error;
    }
  }
}
