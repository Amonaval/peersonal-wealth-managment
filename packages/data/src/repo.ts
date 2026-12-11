import type { Table } from "dexie";
import { uuidv7, type RecordMeta } from "@wealth/domain";

export interface Clock {
  now(): Date;
}
export const systemClock: Clock = { now: () => new Date() };

export function randomBytes(n: number): Uint8Array {
  const b = new Uint8Array(n);
  globalThis.crypto.getRandomValues(b);
  return b;
}

export function newId(clock: Clock = systemClock): string {
  return uuidv7(clock.now().getTime(), randomBytes);
}

export type NewRecord<T extends RecordMeta> = Omit<T, keyof RecordMeta> & Partial<Pick<RecordMeta, "id">>;

/**
 * Generic repository enforcing record hygiene: stable ids, monotonically increasing `version`,
 * timestamps, soft delete (tombstone). Optimistic concurrency: `update` fails if the caller's
 * `expectedVersion` is stale (conflict detection instead of silent last-write-wins).
 */
export class ConflictError extends Error {
  constructor(public readonly id: string, public readonly expected: number, public readonly actual: number) {
    super(`Version conflict for ${id}: expected ${expected}, found ${actual}`);
  }
}

/** Deterministic comparison of persisted JSON-like records (including restored records). */
export function recordState(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return "[" + value.map(recordState).join(",") + "]";
  const obj = value as Record<string, unknown>;
  return "{" + Object.keys(obj).filter(k => obj[k] !== undefined).sort().map(k => JSON.stringify(k) + ":" + recordState(obj[k])).join(",") + "}";
}

function assertReviewed<T extends RecordMeta>(id: string, current: T | undefined, expected: number | T | undefined) {
  if (expected === undefined) return;
  const version = typeof expected === "number" ? expected : expected.version;
  if (current?.version !== version) throw new ConflictError(id, version, current?.version ?? 0);
  if (typeof expected !== "number" && recordState(current) !== recordState(expected)) {
    throw new Error("Record changed since review. Reopen the editor; nothing was saved.");
  }
}

export class Repo<T extends RecordMeta> {
  constructor(private readonly table: Table<T, string>, private readonly clock: Clock = systemClock) {}

  async create(data: NewRecord<T>): Promise<T> {
    const ts = this.clock.now().toISOString();
    const rec = { ...data, id: data.id ?? newId(this.clock), version: 1, createdAt: ts, updatedAt: ts, deletedAt: null } as unknown as T;
    await this.table.add(rec);
    return rec;
  }

  async get(id: string): Promise<T | undefined> {
    return this.table.get(id);
  }

  /** All non-deleted records. */
  async list(): Promise<T[]> {
    return this.table.filter((r) => !r.deletedAt).toArray();
  }

  async update(id: string, patch: Partial<Omit<T, keyof RecordMeta>>, expectedVersion: number | T): Promise<T> {
    return this.table.db.transaction("rw", this.table, async () => {
      const cur = await this.table.get(id);
      if (!cur) throw new Error(`Record ${id} not found`);
      assertReviewed(id, cur, expectedVersion);
      const next = { ...cur, ...patch, id: cur.id, version: cur.version + 1, createdAt: cur.createdAt, updatedAt: this.clock.now().toISOString() } as T;
      await this.table.put(next);
      return next;
    });
  }

  /** Soft delete (tombstone). Data stays for audit/sync; use `restore` to undo. */
  async remove(id: string, expectedVersion?: number | T): Promise<void> {
    await this.table.db.transaction("rw", this.table, async () => {
      const cur = await this.table.get(id);
      assertReviewed(id, cur, expectedVersion);
      if (!cur || cur.deletedAt) return;
      const ts = this.clock.now().toISOString();
      await this.table.put({ ...cur, version: cur.version + 1, updatedAt: ts, deletedAt: ts });
    });
  }

  async restore(id: string, expectedVersion?: number | T): Promise<void> {
    await this.table.db.transaction("rw", this.table, async () => {
      const cur = await this.table.get(id);
      assertReviewed(id, cur, expectedVersion);
      if (!cur || !cur.deletedAt) return;
      await this.table.put({ ...cur, version: cur.version + 1, updatedAt: this.clock.now().toISOString(), deletedAt: null });
    });
  }
}
