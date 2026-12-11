import { expect, test } from "@playwright/test";

test("Chromium upgrades a synthetic native v4 workspace without rewriting records", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.route("**/qa03-v4-fixture", route => route.fulfill({ contentType: "text/html", body: "<title>QA03 synthetic v4 fixture</title>" }));
  await page.goto("/qa03-v4-fixture");
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    // Dexie uses the declared schema version multiplied by ten as the native IDB version.
    const request = indexedDB.open("wealth-os", 40);
    const indexes: Record<string, Array<[string, string | string[], boolean?]>> = {
      profiles: [["relation", "relation"]],
      assetClasses: [["key", "key", true], ["parentKey", "parentKey"]],
      assets: [["classKey", "classKey"], ["deletedAt", "deletedAt"]],
      valuations: [["assetId", "assetId"], ["asOf", "asOf"], ["[assetId+asOf]", ["assetId", "asOf"]]],
      liabilities: [["kind", "kind"], ["deletedAt", "deletedAt"]],
      ownerships: [["subjectId", "subjectId"], ["profileId", "profileId"], ["[subjectType+subjectId]", ["subjectType", "subjectId"]]],
      transactions: [["assetId", "assetId"], ["date", "date"], ["importBatchId", "importBatchId"]],
      importBatches: [["fileHash", "fileHash"]],
      snapshots: [["date", "date", true]],
      investmentAccounts: [["profileId", "profileId"]],
      instruments: [["key", "key", true]],
      investmentEvents: [["accountId", "accountId"], ["instrumentId", "instrumentId"], ["date", "date"], ["[accountId+externalId]", ["accountId", "externalId"], true]],
      investmentPrices: [["instrumentId", "instrumentId"], ["date", "date"]],
      holdingObservations: [["accountId", "accountId"], ["instrumentId", "instrumentId"], ["date", "date"]],
      portfolioLinks: [["assetId", "assetId", true], ["[accountId+instrumentId]", ["accountId", "instrumentId"], true]],
      cashFlowRecords: [["date", "date"], ["mode", "mode"], ["kind", "kind"]],
      protectionPolicies: [["kind", "kind"], ["endDate", "endDate"]],
    };
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const [table, definitions] of Object.entries(indexes)) {
        const store = db.createObjectStore(table, { keyPath: "id" });
        for (const [name, keyPath, unique = false] of definitions) store.createIndex(name, keyPath, { unique });
      }
      const meta = { version: 1, createdAt: "2025-02-01T00:00:00.000Z", updatedAt: "2025-02-01T00:00:00.000Z", deletedAt: null };
      const tx = request.transaction!;
      tx.objectStore("profiles").put({ ...meta, id: "v4-person", name: "Me", relation: "self" });
      tx.objectStore("assets").put({ ...meta, id: "v4-bank", name: "V4 synthetic bank", classKey: "cash", currency: "INR", liquidity: "liquid", tags: [] });
      tx.objectStore("valuations").put({ ...meta, id: "v4-mark", assetId: "v4-bank", value: 100023, asOf: "2025-02-01", kind: "manual", source: "test" });
      tx.objectStore("cashFlowRecords").put({ ...meta, id: "v4-cash-flow", name: "V4 synthetic income", date: "2025-02-01", mode: "actual", kind: "income", amount: 770023, category: "Test", essential: false, source: "test" });
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => { request.result.close(); resolve(); };
  }));

  await page.goto("/");
  await expect(page.getByTestId("net-worth")).toHaveText("₹1,000.23");
  await expect(page.getByRole("button", { name: "Understand my money" })).toHaveCount(0);
  await page.getByRole("button", { name: "Open monthly wealth book", exact: true }).click();
  await expect(page.getByRole("button", { name: "2025-02 Income, read only", exact: true })).toHaveText("₹7,700.23");
  const version = await page.evaluate(() => new Promise<{ version: number; indexes: string[] }>((resolve, reject) => {
    const request = indexedDB.open("wealth-os");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const table = db.transaction("monthlyObservations").objectStore("monthlyObservations");
      resolve({ version: db.version, indexes: [...table.indexNames] });
      db.close();
    };
  }));
  expect(version).toEqual({ version: 50, indexes: ["[month+subjectKey]", "month"] });
});
