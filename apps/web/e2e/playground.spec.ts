import { expect, test, type Page } from "@playwright/test";
import { backupAt, choose, exportFile } from "./family-fixture";
import { navigate } from "./navigation";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const novemberCash = (page: Page) => button(page, "2026-11 Cash & bank, editable");

test("sample is discoverable from mobile welcome and can be explored before starting personal setup", async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install({ time: new Date("2026-06-01T12:00:00Z") });
  await page.goto("/");
  const entry = page.getByRole("link", { name: "Try a sample household", exact: true });
  await entry.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("net-worth")).toHaveText("₹1,21,07,131");
  await expect(page.getByText("Fictional Rao family · separate from your records")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await button(page, "Playground").click();
  await expect(page.getByRole("heading", { name: "Meet the Rao family" })).toBeVisible();

  // A cached app shell can reopen the sample URL without network access.
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId("net-worth")).toHaveText("₹1,21,07,131");
  await button(page, "Playground").click();
  await button(page, "Explore freely").click();
  await expect(page.getByTestId("net-worth")).toHaveText("₹1,21,07,131");
  await context.setOffline(false);

  await page.getByRole("link", { name: "Exit playground", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Make sense of your money." })).toBeVisible();
  await button(page, "Skip for now").click();
  await expect(page.getByTestId("net-worth")).toHaveText("Not recorded");
});

test("guided activities persist their sample edits, support cancel and reset, and preserve personal records", async ({ page, context }, info) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("/");
  await button(page, "Understand my money").click();
  await page.getByLabel("Bank savings (₹)").fill("45000.25");
  await button(page, "Save my starting balances").click();
  await button(page, "Confirm and save").click();
  await expect(page.getByTestId("net-worth")).toHaveText("₹45,000.25");
  const originalPath = info.outputPath("original-personal.json");
  await exportFile(page, "Download backup", originalPath);

  await button(page, "Hide balances").click();
  await navigate(page, "Guide & What's new");
  await expect(page.getByRole("link", { name: "Playground", exact: true })).toHaveCount(0);
  await button(page, "Show balances").click();
  await page.getByRole("link", { name: "Playground", exact: true }).click();
  await button(page, "See what the family owns").click();
  await expect(page.getByTestId("net-worth")).toHaveText("₹1,21,07,131");
  await choose(page, "Economic ownership", "Rao Family HUF");
  await expect(page.getByTestId("net-worth")).toHaveText("₹33,96,000");
  await expect(page.getByRole("status").filter({ hasText: "selected owner’s economic share" })).toBeVisible();
  await button(page, "Playground").click();

  await button(page, "Update a monthly balance").click();
  await expect(novemberCash(page)).toHaveText("₹3,00,000");
  await novemberCash(page).press("F2");
  await page.getByRole("textbox", { name: "Edit 2026-11 Cash & bank", exact: true }).fill("301234.56");
  await button(page, "Review & save").click();
  await page.getByRole("dialog", { name: "Review sheet changes" }).getByRole("button", { name: "Confirm and save", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "November cash balance updated" })).toBeVisible();
  await expect(novemberCash(page)).toHaveText("₹3,01,234.56");
  await navigate(page, "Home");
  await expect(page.getByTestId("net-worth")).toHaveText("₹1,21,07,131");
  await page.reload();
  await button(page, "Update a monthly balance").click();
  await expect(novemberCash(page)).toHaveText("₹3,01,234.56");

  await button(page, "Reset example").click();
  const reset = page.getByRole("dialog", { name: "Reset the sample workspace?" });
  await reset.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(novemberCash(page)).toHaveText("₹3,01,234.56");

  const personal = await context.newPage();
  await personal.goto("/");
  await expect(personal.getByTestId("net-worth")).toHaveText("₹45,000.25");
  await button(page, "Reset example").click();
  await reset.getByRole("button", { name: "Reset sample", exact: true }).click();
  await button(page, "Update a monthly balance").click();
  await expect(novemberCash(page)).toHaveText("₹3,00,000");
  await page.getByRole("link", { name: "Exit playground", exact: true }).click();
  await expect(page.getByTestId("net-worth")).toHaveText("₹45,000.25");
  await expect(personal.getByTestId("net-worth")).toHaveText("₹45,000.25");

  const afterPath = info.outputPath("personal-after-playground.json");
  await exportFile(page, "Download backup", afterPath);
  const original = await backupAt(originalPath);
  const after = await backupAt(afterPath);
  expect(after.tables).toEqual(original.tables);
  expect(after.checksum).toBe(original.checksum);
});
