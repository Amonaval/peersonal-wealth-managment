import type { RecordMeta } from "./entities";
import type { Paise } from "./money";

export interface InvestmentAccount extends RecordMeta {
  name: string;
  provider: string;
  profileId: string;
  kind: "demat" | "mutual_fund" | "other";
}
export interface Instrument extends RecordMeta {
  key: string;
  name: string;
  kind: "equity" | "etf" | "mutual_fund";
  isin?: string;
}
// Quantity is integer millionths of a unit, not a floating point share count.
export const UNIT_SCALE = 1_000_000;
export type InvestmentEventKind = "buy" | "sell" | "opening" | "dividend" | "fee" | "split" | "bonus" | "transfer" | "void";
export interface InvestmentEvent extends RecordMeta {
  accountId: string;
  instrumentId: string;
  date: string;
  kind: InvestmentEventKind;
  units: number;
  gross: Paise;
  charges: Paise;
  externalId: string;
  source: string;
  sequence: number;
  targetAccountId?: string;
  ratioNumerator?: number;
  ratioDenominator?: number;
  voidsId?: string;
}
export function parseUnits(raw: string): number {
  const m = /^(\d+)(?:\.(\d{1,6}))?$/.exec(raw.trim());
  if (!m) throw new Error("Quantity requires up to six decimal places.");
  const exact=BigInt(m[1]!)*BigInt(UNIT_SCALE)+BigInt((m[2]??"").padEnd(6,"0"));
  const n=Number(exact);
  if (!Number.isSafeInteger(n)) throw new Error("Quantity outside supported range.");
  return n;
}
export function formatUnits(n: number): string {
  return String(Math.floor(n/UNIT_SCALE)) + (n%UNIT_SCALE ? "."+String(n%UNIT_SCALE).padStart(6,"0").replace(/0+$/,"") : "");
}
export function isInvestmentDate(d: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0,10)===d;
}

/** Dated, manually observed INR price per whole unit; no automatic market feed. */
export interface InvestmentPrice extends RecordMeta {
  instrumentId: string;
  date: string;
  price: Paise;
  source: string;
}
/** Independently reported closing units, not a ledger event. */
export interface HoldingObservation extends RecordMeta {
  accountId: string;
  instrumentId: string;
  date: string;
  units: number;
  source: string;
}
/** Explicit one-to-one mapping: the linked manual asset is replaced, never added twice. */
export interface PortfolioLink extends RecordMeta {
  assetId: string;
  accountId: string;
  instrumentId: string;
}
