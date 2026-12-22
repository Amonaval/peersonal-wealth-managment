import { navigate, openGroup, optedInTools } from "./navigation";
import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

test.beforeEach(async({page})=>{await optedInTools(page);});

test("populated workspace renders across sections, themes and a narrow viewport", async ({ page, context }) => {
  const exterior = new Set<string>();
  const pageErrors: string[] = [];
  context.on("request", request => {
    const url = new URL(request.url());
    if (["http:", "https:"].includes(url.protocol) && url.origin !== "http://localhost:4173") exterior.add(url.origin);
  });
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 960 });
  const screenshots = process.env.QA02_SCREENSHOTS;
  if (screenshots) await mkdir(screenshots, { recursive: true });
  async function capture(name: string) {
    if (screenshots) await page.screenshot({ path: join(screenshots, name + ".png"), animations: "disabled" });
  }
  const nav = (name: string) => page.getByRole("button", { name, exact: true });

  await page.goto("/");
 await page.getByRole("button",{name:"Skip for now",exact:true}).click();
  await expect(page.getByTestId("net-worth")).toHaveText("Not recorded");

  const workbook = process.env.QA02_EXTERNAL_XLSX;
  if (workbook) {
    await navigate(page,"Backup & export");
    await page.locator('input[accept=".xlsx"]').setInputFiles(workbook);
    await page.getByRole("button", { name: /Apply \d+ change/ }).click();
    await expect(page.getByRole("status").filter({ hasText: "6 created" })).toBeVisible();
  } else {
    await navigate(page,"Assets & liabilities");
    for (const asset of [
      { name: "Illustrative equity holding", classKey: "equity", value: "500000" },
      { name: "Illustrative term deposit", classKey: "fixed_deposit", value: "300000" },
      { name: "Illustrative residence", classKey: "real_estate.residential", value: "2500000" },
    ]) {
      await nav("Add asset").click();
      const form = page.getByRole("form", { name: "Add asset" });
      await form.getByLabel("Asset name").fill(asset.name);
      await form.getByLabel("Asset class").selectOption(asset.classKey);
      await form.getByLabel("Current value").fill(asset.value);
      await form.getByRole("button", { name: "Add asset" }).click();
      await expect(form).toBeHidden();
      await expect(page.getByRole("cell", { name: asset.name, exact: true })).toBeVisible();
    }
  }

  await navigate(page,"Overview");
  await expect(page.getByTestId("net-worth")).toHaveText("₹33,00,000");
  await expect(page.getByRole("img", { name: "Asset allocation by recorded value" }).locator("canvas").first()).toBeVisible();
  await capture("overview-desktop-light");

  for (const [screen, heading, file] of [
    ["Assets & liabilities", "Assets & liabilities", "registry-desktop-light"],
    ["Investments", "Investment accounts", ""],
    ["Portfolio intelligence", "Portfolio intelligence", ""],
    ["Wealth history", "Wealth history", ""],
    ["Asset intelligence", "Asset intelligence", "asset-intelligence-desktop-light"],
    ["Financial planning", "Financial planning", ""],
    ["Retirement & FIRE", "Retirement & FIRE", "retirement-desktop-light"],
    ["Ownership", "Local ownership profiles", ""],
    ["Backup & export", "Complete backup (JSON)", ""],
    ["Settings", "Settings", ""],
    ["Guide & What's new", "Getting started", ""],
  ]) {
    await navigate(page,screen!);
    await expect(page.getByRole("heading", { name: heading!, exact: true })).toBeVisible();
    if (file) await capture(file);
  }
  await navigate(page,"Wealth history");
  await nav("Capture today's snapshot").click();
  await expect(nav("Today's snapshot saved")).toBeDisabled();
  await navigate(page,"Backup & export");
  const backupFile = page.waitForEvent("download");
  await nav("Download backup").click();
  const downloaded = await backupFile;
  await navigate(page,"Assets & liabilities");
  await nav("Archive Illustrative equity holding").click();
  await expect(page.getByRole("cell", { name: "Illustrative equity holding", exact: true })).toHaveCount(0);
  await navigate(page,"Backup & export");
  page.once("dialog", dialog => dialog.accept());
  await page.locator('input[accept="application/json,.json"]').setInputFiles((await downloaded.path())!);
  await expect(page.getByRole("status").filter({ hasText: /Restored \d+ records/ })).toBeVisible();


  await navigate(page,"Overview");
  await nav("Hide balances").click();
  await expect(page.getByTestId("net-worth")).toHaveText("••••");
  await expect(page.getByText("Illustrative equity holding")).toHaveCount(0);
  await expect(page.locator("canvas")).toHaveCount(0);
  await openGroup(page,"More");
  await expect(nav("Backup & export")).toBeDisabled();
  await navigate(page,"Wealth history");
  await expect(page.getByText("Snapshot details are hidden while balance masking is on.")).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);

  await nav("Show balances").click();
  await nav("Switch appearance").click();
  await navigate(page,"Overview");
  await expect(page.locator("html")).toHaveAttribute("data-mantine-color-scheme", "dark");
  await expect(page.getByRole("img", { name: "Asset allocation by recorded value" }).locator("canvas").first()).toBeVisible();
  await capture("overview-desktop-dark");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await capture("overview-mobile-dark");
  await navigate(page,"Settings");
  const label = "Illustrative annual return (%)";
  const slider = page.getByRole("slider", { name: label + " slider" });
  const precise = page.getByLabel(label, { exact: true });
  await page.getByText("Sliders", { exact: true }).click();
  await expect(precise).toHaveCount(0);
  await slider.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuenow", "8.25");
  await nav(label + " enter exact value").click();
  await precise.fill("9.37");
  await expect(slider).toHaveAttribute("aria-valuenow", "9.37");
  await precise.fill("41.11");
  await expect(slider).toHaveCount(0);
  await expect(precise).toHaveValue("41.11");
  await page.reload();
  await navigate(page,"Settings");
  await expect(page.getByRole("radio", { name: "Sliders" })).toBeChecked();
  await page.getByText("Both", { exact: true }).click();
  await expect(slider).toBeVisible();
  await expect(precise).toBeVisible();
  await capture("settings-mobile-dark");

  for (const screen of ["Assets & liabilities", "Investments", "Portfolio intelligence", "Wealth history", "Asset intelligence",
    "Financial planning", "Retirement & FIRE", "Ownership", "Backup & export", "Guide & What's new"]) {
      await navigate(page,screen!);
    await expect(page.getByRole("navigation",{name:"Primary navigation"}).locator("[data-primary]")).toHaveCount(4);
    await expect(page.getByRole("button",{name:/Back to (My Money|Explore|More)/})).toBeVisible();
    await expect(page.getByText("Opening screen…",{exact:true})).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), screen).toBe(true);
  }
  expect([...exterior]).toEqual([]);
  expect(pageErrors).toEqual([]);
});
