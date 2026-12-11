import { expect, test } from "@playwright/test";
import { backupAt, choose, expectExcelRecords, exportFile, familySample, importJson, openCleanWorkspace, openFamily, restoreExcel } from "./family-fixture";
import { navigate } from "./navigation";

test.use({ timezoneId: "Asia/Kolkata", viewport: { width: 1440, height: 960 } });

test("family transfer restores each saved table in a clean browser and re-exports the same records", async ({ page, browser }, info) => {
  await openFamily(page);
  await navigate(page, "Home");
  await expect(page.getByTestId("net-worth")).toHaveText("₹1,21,07,131");
  await choose(page, "Economic ownership", "Rao Family HUF");
  await expect(page.getByTestId("net-worth")).toHaveText("₹33,96,000");
  await choose(page, "Economic ownership", "All household records");

  await navigate(page, "Monthly Wealth Book");
  const historicalBank = page.getByRole("button", { name: "2026-11 Cash & bank, editable", exact: true });
  await expect(historicalBank).toHaveText("₹3,00,000");
  await historicalBank.press("F2");
  const historicalEdit = page.getByRole("textbox", { name: "Edit 2026-11 Cash & bank", exact: true });
  await historicalEdit.fill("301234.56");
  await historicalEdit.press("Enter");
  await expect(historicalBank).toBeFocused();
  const income = page.getByRole("button", { name: "2026-11 Income, editable", exact: true });
  await income.press("F2");
  await page.getByRole("textbox", { name: "Edit 2026-11 Income", exact: true }).fill("160010.25");
  await page.getByRole("button", { name: "Review & save" }).click();
  const review = page.getByRole("dialog", { name: "Review sheet changes" });
  await expect(review).toContainText("₹1,60,010.25");
  await review.getByRole("button", { name: "Confirm and save", exact: true }).click();
  await expect(historicalBank).toHaveText("₹3,01,234.56");
  await expect(income).toHaveText("₹1,60,010.25");

  await navigate(page, "Assets & liabilities");
  await page.getByRole("button", { name: "Archive Meera card balance", exact: true }).click();
  await expect(page.getByRole("cell", { name: "Meera card balance", exact: true })).toBeHidden();
  await navigate(page, "Wealth history");
  await page.getByRole("button", { name: "Capture today's snapshot", exact: true }).click();
  await expect(page.getByRole("button", { name: "Today's snapshot saved", exact: true })).toBeDisabled();

  const sourceJson = info.outputPath("rao-family-updated.json");
  const sourceExcel = info.outputPath("rao-family-updated.xlsx");
  await exportFile(page, "Download backup", sourceJson);
  await exportFile(page, "Export to Excel", sourceExcel);
  const source = await backupAt(sourceJson);
  expect(Object.keys(source.tables)).toEqual(Object.keys(familySample.tables));
  expect(Object.values(source.tables).every(rows => rows.length > 0)).toBe(true);
  expect(source.tables.snapshots).toHaveLength(4);
  expect(source.tables.monthlyObservations).toHaveLength(7);
  expect(source.tables.liabilities).toContainEqual(expect.objectContaining({ id: "loan-credit_card", deletedAt: expect.any(String) }));

  for (const format of ["Excel", "JSON"] as const) {
    await test.step("Restore and re-export " + format + " in a new browser context", async () => {
      const destination = await browser.newContext({
        storageState: { cookies: [], origins: [] }, timezoneId: "Asia/Kolkata", viewport: { width: 1440, height: 960 },
      });
      try {
        expect(await destination.storageState()).toEqual({ cookies: [], origins: [] });
        const clean = await destination.newPage();
        await openCleanWorkspace(clean);
        if (format === "Excel") await restoreExcel(clean, sourceExcel);
        else await importJson(clean, sourceJson);

        await clean.reload();
        await expect(clean.getByTestId("net-worth")).toHaveText("₹1,21,25,500");
        await navigate(clean, "Monthly Wealth Book");
        await expect(clean.getByRole("button", { name: "2026-11 Cash & bank, editable", exact: true })).toHaveText("₹3,01,234.56");
        await expect(clean.getByRole("button", { name: "2026-11 Income, editable", exact: true })).toHaveText("₹1,60,010.25");
        await navigate(clean, "Ownership");
        for (const profile of familySample.tables.profiles) {
          await expect(clean.getByText(profile.name + " (" + profile.relation + ")", { exact: true })).toBeVisible();
        }
        await navigate(clean, "Investments");
        await expect(clean.getByText(/Rao HUF demat · Synthetic broker · Rao Family HUF/)).toBeVisible();

        const reexportJson = info.outputPath("rao-family-restored-" + format + ".json");
        await exportFile(clean, "Download backup", reexportJson);
        const roundTrip = await backupAt(reexportJson);
        expect(roundTrip.tables).toEqual(source.tables);
        expect(roundTrip.checksum).toBe(source.checksum);
        const reexportExcel = info.outputPath("rao-family-restored-" + format + ".xlsx");
        await exportFile(clean, "Export to Excel", reexportExcel);
        await expectExcelRecords(reexportExcel, source);
      } finally {
        await destination.close();
      }
    });
  }
});
