import { expect, test, type Page } from "@playwright/test";
import { navigate } from "./navigation";

async function savedWorkspace(page: Page): Promise<Record<string, unknown[]>> {
  return page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("wealth-os");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      const names = Array.from(database.objectStoreNames);
      const tx = database.transaction(names);
      const entries = await Promise.all(names.map(name => new Promise<[string, unknown[]]>((resolve, reject) => {
        const request = tx.objectStore(name).getAll();
        request.onsuccess = () => resolve([name, request.result]);
        request.onerror = () => reject(request.error);
      })));
      return JSON.parse(JSON.stringify(Object.fromEntries(entries))) as Record<string, unknown[]>;
    } finally {
      database.close();
    }
  });
}

test("restores the complete Excel workspace even after registry rows match", async ({ page, browser }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("/");
  await page.getByRole("button", { name: "Understand my money" }).click();
  await page.getByLabel("Bank savings (₹)").fill("50500.25");
  await page.getByRole("button", { name: "Save my starting balances" }).click();
  await page.getByRole("button", { name: "Confirm and save" }).click();
  await page.getByRole("button", { name: "Open monthly wealth book", exact: true }).click();
  const month = await page.evaluate(() => {
    const previous = new Date();
    previous.setDate(1);
    previous.setMonth(previous.getMonth() - 1);
    return [previous.getFullYear(), String(previous.getMonth() + 1).padStart(2, "0")].join("-");
  });
  await page.getByLabel("Add a past month").fill(month);
  await page.getByRole("button", { name: "Add month", exact: true }).click();
  const cash = page.getByRole("button", { name: month + " Cash & bank, editable", exact: true });
  await cash.press("F2");
  await page.getByRole("textbox", { name: "Edit " + month + " Cash & bank", exact: true }).fill("30000.50");
  await page.getByRole("button", { name: "Review & save" }).click();
  const review = page.getByRole("dialog", { name: "Review sheet changes" });
  await expect(review.getByText("₹30,000.50", { exact: true })).toBeVisible();
  await review.getByRole("button", { name: "Confirm and save" }).click();
  await expect(cash).toHaveText("₹30,000.50");

  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open("wealth-os");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const database = request.result;
      const tx = database.transaction("monthlyObservations", "readwrite");
      tx.oncomplete = () => { database.close(); resolve(); };
      tx.onerror = () => { database.close(); reject(tx.error); };
      // Early sheet builds stored this shape before the reporting month was included.
      tx.objectStore("monthlyObservations").add({
        id: "synthetic-legacy-undated", version: 1, name: "Synthetic legacy bank",
        kind: "category", subjectKey: "category:cash", classKey: "cash",
        value: 212345, createdAt: "2026-02-05T12:00:00.000Z",
        updatedAt: "2026-02-05T12:00:00.000Z", deletedAt: null,
      });
    };
  }));

  await navigate(page, "Backup & export");
  const download = page.waitForEvent("download", { timeout: 10_000 });
  await page.getByRole("button", { name: "Export to Excel" }).click();
  const workbook = testInfo.outputPath("synthetic-registry.xlsx");
  await (await download).saveAs(workbook);
  const source = await savedWorkspace(page);

  const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  try {
    const fresh = await context.newPage();
    await fresh.goto("/");
    await fresh.getByRole("button", { name: "Skip for now" }).click();
    await navigate(fresh, "Backup & export");
    async function openWorkbook() {
      const chooser = fresh.waitForEvent("filechooser");
      await fresh.getByRole("button", { name: "Import from Excel" }).click();
      await (await chooser).setFiles(workbook);
      await expect(fresh.getByText("Complete workspace ready to restore", { exact: true })).toBeVisible();
    }
    await openWorkbook();
    await fresh.getByRole("button", { name: "Preview registry edits" }).click();
    await fresh.getByRole("button", { name: "Apply 3 change(s)", exact: true }).click();
    await expect(fresh.getByRole("status").filter({ hasText: "Imported 3 created, 0 updated and 0 skipped." })).toBeVisible();
    const before = await savedWorkspace(fresh);
    expect(before.monthlyObservations).toEqual([]);

    await openWorkbook();
    await expect(fresh.getByText(/1 legacy balance record without a reporting month/)).toBeVisible();
    expect(await savedWorkspace(fresh)).toEqual(before);
    await fresh.getByRole("button", { name: "Cancel", exact: true }).click();
    expect(await savedWorkspace(fresh)).toEqual(before);

    await openWorkbook();
    await fresh.getByRole("button", { name: "Replace local workspace" }).click();
    await expect(fresh.getByRole("status").filter({ hasText: /Restored \d+ records from Excel/ })).toBeVisible();
    expect(await savedWorkspace(fresh)).toEqual(source);
    await fresh.reload();
    expect(await savedWorkspace(fresh)).toEqual(source);
    await navigate(fresh, "Home");
    await expect(fresh.getByTestId("net-worth")).toHaveText("₹50,500.25");
    await fresh.getByRole("button", { name: "Open monthly wealth book", exact: true }).click();
    await expect(fresh.getByRole("button", { name: month + " Cash & bank, editable", exact: true })).toHaveText("₹30,000.50");
  } finally {
    await context.close();
  }
});
