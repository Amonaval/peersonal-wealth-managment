import { WealthDb, createRepos, seedDefaults, requestPersistence } from "@wealth/data";

import { isPlayground } from "./playground";

export const db = new WealthDb(isPlayground ? "wealth-os-playground" : undefined);
export const repos = createRepos(db);

export async function initDb(): Promise<void> {
  await db.open();
  if (isPlayground) {
    if (await db.assetClasses.count()) return;
    const { readRestoreBaseline, restoreBackup } = await import("@wealth/io");
    const baseline = await readRestoreBaseline(db);
    if (await db.assetClasses.count()) return;
    try {
      await restoreBackup(db, await readExample(), baseline);
    } catch (error) {
      // A second tab may have initialized the same sample while this tab was loading.
      if (!(await db.assetClasses.count())) throw error;
    }
    return;
  }
  await seedDefaults(db);
  void requestPersistence();
}

async function readExample() {
  return (await import("../../../docs/examples/rao-family.synthetic.json?raw")).default;
}

export async function resetExample() {
  if (!isPlayground) throw new Error("Sample reset requires the Playground.");
  const { restoreBackup, readRestoreBaseline } = await import("@wealth/io");
  const baseline = await readRestoreBaseline(db);
  await restoreBackup(db, await readExample(), baseline);
}

/** Exposed for tests (Playwright) only when the URL has ?e2e. */
if (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("e2e")) {
  (window as unknown as { __db: WealthDb }).__db = db;
}
