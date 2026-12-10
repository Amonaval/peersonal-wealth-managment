import { WealthDb, createRepos, seedDefaults, requestPersistence } from "@wealth/data";

export const db = new WealthDb();
export const repos = createRepos(db);

export async function initDb(): Promise<void> {
  await db.open();
  await seedDefaults(db);
  void requestPersistence();
}

/** Exposed for tests (Playwright) only when the URL has ?e2e. */
if (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("e2e")) {
  (window as unknown as { __db: WealthDb }).__db = db;
}
