export type Id<T extends string = string> = string & { readonly __id: T };

/**
 * UUIDv7 (RFC 9562): 48-bit unix-ms timestamp + random. Time-ordered, stable, sync-friendly.
 * Randomness is injected so this package stays free of platform APIs and tests stay deterministic.
 */
export function uuidv7(nowMs: number, randomBytes: (n: number) => Uint8Array): string {
  const rnd = randomBytes(10);
  if (rnd.length < 10) throw new RangeError("uuidv7: need 10 random bytes");
  const b = new Uint8Array(16);
  let t = Math.floor(nowMs);
  for (let i = 5; i >= 0; i--) {
    b[i] = t % 256;
    t = Math.floor(t / 256);
  }
  b.set(rnd.subarray(0, 10), 6);
  b[6] = (b[6]! & 0x0f) | 0x70; // version 7
  b[8] = (b[8]! & 0x3f) | 0x80; // variant 10
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
