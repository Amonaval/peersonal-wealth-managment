import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { expect, test, type Browser, type Page, type TestInfo } from "@playwright/test";
import type { Profile } from "@wealth/domain";
import type { BackupEnvelope } from "@wealth/io";
import { inspectBackup } from "../../../packages/io/src/backup";
import { loadWorkbook } from "../../../packages/io/src/workbook";
import { readWorkspaceSheet } from "../../../packages/io/src/workspace-sheet";
import { navigate } from "./navigation";

export const familyDate = "2026-12-11";
export const familyTime = new Date("2026-12-11T18:00:00.000+05:30");
export const familySamplePath = resolve("docs/examples/rao-family.synthetic.json");
export const familySample = JSON.parse(await readFile(familySamplePath, "utf8")) as {
  tables: Record<string, unknown[]> & { profiles: Profile[] };
};

export async function openCleanWorkspace(page: Page) {
  await page.clock.install({ time: familyTime });
  await page.goto("/");
  await page.getByRole("button", { name: "Skip for now", exact: true }).click();
  await expect(page.getByTestId("net-worth")).toHaveText("Not recorded");
}

export async function importJson(page: Page, path: string) {
  await navigate(page, "Backup & export");
  const confirm = page.waitForEvent("dialog");
  await page.locator('input[accept="application/json,.json"]').setInputFiles(path);
  const dialog = await confirm;
  expect(dialog.message()).toMatch(/replaces all data/);
  await dialog.accept();
  await expect(page.getByRole("status").filter({ hasText: /Restored \d+ records/ })).toBeVisible();
}

export async function openFamily(page: Page) {
  await openCleanWorkspace(page);
  await importJson(page, familySamplePath);
}

export async function exportFile(page: Page, button: "Download backup" | "Export to Excel", path: string) {
  await navigate(page, "Backup & export");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: button, exact: true }).click();
  await (await download).saveAs(path);
}

export async function backupAt(path: string): Promise<BackupEnvelope> {
  return JSON.parse(await readFile(path, "utf8")) as BackupEnvelope;
}

export async function restoreExcel(page: Page, path: string) {
  await navigate(page, "Backup & export");
  await page.locator('input[accept=".xlsx"]').setInputFiles(path);
  await expect(page.getByText("Complete workspace ready to restore", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Replace local workspace", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: /Restored \d+ records from Excel/ })).toBeVisible();
}

export async function expectExcelRecords(path: string, source: BackupEnvelope) {
  const workbook = await loadWorkbook(new Uint8Array(await readFile(path)));
  const { envelope } = await inspectBackup(readWorkspaceSheet(workbook));
  expect(envelope.tables).toEqual(source.tables);
  expect(envelope.checksum).toBe(source.checksum);
}

export async function verifyChangedWorkspaceInExcel(page: Page, browser: Browser, info: TestInfo) {
  await test.step("Transfer the edited workspace through Excel and compare its re-export", async () => {
    const sourceJson = info.outputPath("edited-family.json");
    const sourceExcel = info.outputPath("edited-family.xlsx");
    await exportFile(page, "Download backup", sourceJson);
    await exportFile(page, "Export to Excel", sourceExcel);
    const source = await backupAt(sourceJson);
    const destination = await browser.newContext({ timezoneId: "Asia/Kolkata" });
    try {
      expect(await destination.storageState()).toEqual({ cookies: [], origins: [] });
      const clean = await destination.newPage();
      await openCleanWorkspace(clean);
      await restoreExcel(clean, sourceExcel);
      await clean.reload();
      const restored = info.outputPath("restored-family.xlsx");
      await exportFile(clean, "Export to Excel", restored);
      await expectExcelRecords(restored, source);
    } finally {
      await destination.close();
    }
  });
}

export async function choose(page: Page, label: string, option: string | RegExp) {
  await page.getByRole("textbox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option, exact: typeof option === "string" }).click();
}
