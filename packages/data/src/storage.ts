/**
 * Browser storage durability. IndexedDB can be evicted under storage pressure unless the origin is
 * granted "persistent" storage; even then users can clear site data. Regular backups remain essential.
 */
export interface StorageStatus {
  persisted: boolean | null; // null = API unavailable
  usageBytes: number | null;
  quotaBytes: number | null;
}

export async function requestPersistence(): Promise<boolean | null> {
  const s = (globalThis as { navigator?: Navigator }).navigator?.storage;
  if (!s?.persist) return null;
  try {
    return (await s.persisted?.()) || (await s.persist());
  } catch {
    return false;
  }
}

export async function storageStatus(): Promise<StorageStatus> {
  const s = (globalThis as { navigator?: Navigator }).navigator?.storage;
  const persisted = s?.persisted ? await s.persisted() : null;
  const est = s?.estimate ? await s.estimate() : undefined;
  return { persisted, usageBytes: est?.usage ?? null, quotaBytes: est?.quota ?? null };
}

/** Days since last backup → nudge level. `null` last backup means never. */
export function backupNudge(lastBackupIso: string | null, now: Date, recordCount: number): "none" | "gentle" | "strong" {
  if (recordCount === 0) return "none";
  if (!lastBackupIso) return recordCount >= 5 ? "strong" : "gentle";
  const days = (now.getTime() - Date.parse(lastBackupIso)) / 86_400_000;
  return days > 30 ? "strong" : days > 7 ? "gentle" : "none";
}
