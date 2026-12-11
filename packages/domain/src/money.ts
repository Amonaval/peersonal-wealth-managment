/**
 * Money is an INTEGER number of paise (1 INR = 100 paise), branded so raw numbers can't be mixed in.
 * Safe range: |value| <= Number.MAX_SAFE_INTEGER paise (~9.0e13 INR), far beyond personal wealth.
 * Rounding policy: half away from zero, applied only when converting to paise (see `roundPaise`).
 */
export type Paise = number & { readonly __brand: "Paise" };

export function roundPaise(x: number): Paise {
  if (!Number.isFinite(x)) throw new RangeError("roundPaise: non-finite input");
  const r = x < 0 ? -Math.round(-x) : Math.round(x);
  if (!Number.isSafeInteger(r)) throw new RangeError("roundPaise: outside safe integer range");
  return (r === 0 ? 0 : r) as Paise; // normalise -0
}

export function paise(n: number): Paise {
  if (!Number.isInteger(n)) throw new RangeError(`paise(): expected integer, got ${n}`);
  if (!Number.isSafeInteger(n)) throw new RangeError("paise(): outside safe integer range");
  return n as Paise;
}

/** Convert a numeric rupee input using its shortest decimal representation. */
export function fromRupees(rupees: number): Paise {
  if (!Number.isFinite(rupees)) throw new RangeError("Non-finite rupee amount");
  const [digits, exponent = "0"] = Math.abs(rupees).toString().split("e");
  const [whole, fraction = ""] = digits!.split(".");
  const shift = Number(exponent) + 2 - fraction.length;
  const significant = BigInt(whole! + fraction);
  const divisor = shift < 0 ? 10n ** BigInt(-shift) : 1n;
  const magnitude = shift < 0
    ? (significant + divisor / 2n) / divisor
    : significant * 10n ** BigInt(shift);
  const result = paise(Number(magnitude));
  return rupees < 0 && result !== 0 ? paise(-result) : result;
}

export function toRupees(p: Paise): number {
  return p / 100;
}

/** Exact decimal text for editable inputs and interchange. */
export function formatRupeesDecimal(value: Paise): string {
  const absolute = Math.abs(value);
  const remainder = absolute % 100;
  const whole = (absolute - remainder) / 100;
  return `${value < 0 ? "-" : ""}${whole}${remainder ? `.${String(remainder).padStart(2, "0")}` : ""}`;
}

export function addPaise(...xs: Paise[]): Paise {
  let s = 0;
  for (const x of xs) s += x;
  return paise(s);
}

export const ZERO: Paise = 0 as Paise;

/** Parse a decimal string such as "1,23,456.78" exactly (no float error). Returns null if invalid. */
export function parseRupeesString(input: string): Paise | null {
  const s = input.replace(/[₹,\s]/g, "");
  const m = /^(-)?(\d+)(?:\.(\d{1,2}))?$/.exec(s);
  if (!m) return null;
  const whole = Number(m[2]);
  const frac = Number((m[3] ?? "").padEnd(2, "0") || "0");
  const total = whole * 100 + frac;
  if (!Number.isSafeInteger(total)) return null;
  return (m[1] ? -total : total) as Paise;
}
