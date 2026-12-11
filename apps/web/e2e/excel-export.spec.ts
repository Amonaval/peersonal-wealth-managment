import { expect, test } from "@playwright/test";
import { navigate } from "./navigation";

test("exports saved monthly reports and imports the registry into a seeded workspace", async ({ page, browser }, testInfo) => {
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
  await page.getByRole("dialog", { name: "Review sheet changes" }).getByRole("button", { name: "Confirm and save" }).click();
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

  const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  try {
    const fresh = await context.newPage();
    await fresh.goto("/");
    await fresh.getByRole("button", { name: "Skip for now" }).click();
    await navigate(fresh, "Backup & export");
    const chooser = fresh.waitForEvent("filechooser");
    await fresh.getByRole("button", { name: "Import from Excel" }).click();
    await (await chooser).setFiles(workbook);
    await fresh.getByRole("button", { name: "Apply 3 change(s)", exact: true }).click();
    await expect(fresh.getByRole("status").filter({ hasText: "Imported 3 created, 0 updated and 0 skipped." })).toBeVisible();
    await navigate(fresh, "Home");
    await expect(fresh.getByTestId("net-worth")).toHaveText("₹50,500.25");
  } finally {
    await context.close();
  }
});
