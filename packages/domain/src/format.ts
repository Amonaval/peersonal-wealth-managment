import type { Paise } from "./money";

/** Indian digit grouping: 12345678 -> "1,23,45,678". Input must be a non-negative integer string. */
export function groupIndian(digits: string): string {
  if (digits.length <= 3) return digits;
  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${rest},${last3}`;
}

/** Full INR format with lakh/crore grouping, e.g. ₹12,34,567.80 (decimals only when non-zero paise). */
export function formatInr(p: Paise, opts: { showPaise?: boolean } = {}): string {
  const neg = p < 0;
  const abs = Math.abs(p);
  const rupees = Math.floor(abs / 100);
  const ps = abs % 100;
  const body = groupIndian(String(rupees));
  const frac = opts.showPaise || ps !== 0 ? `.${String(ps).padStart(2, "0")}` : "";
  return `${neg ? "-" : ""}₹${body}${frac}`;
}

/** Compact format: ₹1.25 Cr / ₹4.5 L / ₹12,500. Display only; never used in calculations. */
export function formatInrCompact(p: Paise): string {
  const neg = p < 0 ? "-" : "";
  const r = Math.abs(p) / 100;
  const trim = (n: number) => String(Number(n.toFixed(2)));
  if (r >= 1e7) return `${neg}₹${trim(r / 1e7)} Cr`;
  if (r >= 1e5) return `${neg}₹${trim(r / 1e5)} L`;
  return formatInr(p as Paise);
}
