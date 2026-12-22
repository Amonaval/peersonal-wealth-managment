import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { choose, openFamily } from "./family-fixture";
import { navigate, optedInTools } from "./navigation";

test.use({ timezoneId: "Asia/Kolkata", viewport: { width: 1440, height: 960 } });

test.beforeEach(async({page})=>{await optedInTools(page);});

test("family Explore scenarios use saved property, loan and planning data without changing wealth", async ({ page }, info) => {
  await openFamily(page);
  await navigate(page, "Asset intelligence");
  await page.getByRole("button", { name: /Keep my property or sell and invest/ }).click();
  await page.getByRole("button", { name: "Use my recorded property or loan" }).click();
  await choose(page, "Recorded property", "Rao family home");
  await choose(page, "Recorded home loan", "Rao home loan");
  await page.getByRole("button", { name: "Copy selected values" }).click();
  await expect(page.getByRole("status").filter({hasText:/Property value dated/})).toContainText("Loan balance dated");
  await page.getByRole("button", { name: "Hide recorded values" }).click();
  for(const question of [/Buy a home or keep renting/,/Keep my property or sell and invest/,/Buy for rent or invest elsewhere/]){
    await page.getByRole("button",{name:question}).click();
    await expect(page.getByRole("heading",{name:"Your comparison after 10 years",exact:true})).toBeVisible();
    await expect(page.getByRole("img",{name:"Property wealth comparison over time",exact:true})).toBeVisible();
  }
  await page.getByRole("button",{name:"See full cost breakdown & family preferences"}).click();
  await choose(page, "Home stability / suitability", "Neutral");
  const propertyDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export scenario", exact: true }).click();
  const propertyPath = info.outputPath("synthetic-property-scenario.json");
  await (await propertyDownload).saveAs(propertyPath);
  expect(await readFile(propertyPath, "utf8")).toMatch(/property/);

  await page.getByRole("tab", { name: "Prepayment", exact: true }).click();
  await page.getByLabel("Available lump sum (₹)", { exact: true }).fill("125000.25");
  await expect(page.getByRole("heading", { name: "Equal-budget comparison", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "See projection and calculation details" }).click();
  await expect(page.getByRole("img", { name: "Loan prepayment versus investment net position" })).toBeVisible();

  await page.getByRole("tab", { name: "Gold & silver", exact: true }).click();
  await expect(page.getByRole("cell", { name: "Gold jewellery", exact: true }).first()).toBeVisible();
  await choose(page, "Underlying metal", "Silver");
  await expect(page.getByRole("cell", { name: "Gold jewellery", exact: true })).toHaveCount(0);
  await expect(page.getByRole("cell", { name: "Silver physical", exact: true }).first()).toBeVisible();

  await page.getByRole("tab", { name: "Fixed income", exact: true }).click();
  await page.getByRole("button", { name: "Change additional assumptions" }).click();
  await choose(page, "Interest handling", "Payout — retain as cash");
  await choose(page, "Interest frequency", "Quarterly");
  await expect(page.getByRole("heading", { name: "After-tax projection", exact: true })).toBeVisible();

  await navigate(page, "Financial planning");
  await page.getByRole("tab", { name: "Tax estimator", exact: true }).click();
  const tax = page.getByRole("tabpanel", { name: "Tax estimator" });
  await expect(tax.getByRole("heading", { name: "Estimated tax", exact: true })).toBeVisible();
  await tax.getByRole("button", { name: "Add band", exact: true }).click();
  await expect(tax.getByRole("heading", { name: "Estimated tax", exact: true })).toBeHidden();
  await tax.getByRole("button", { name: "Remove", exact: true }).last().click();
  await expect(tax.getByRole("heading", { name: "Estimated tax", exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "Protection", exact: true }).click();
  await expect(page.getByRole("heading", { name: "How long can my household manage without income?" })).toBeVisible();
  await page.getByRole("button", { name: "Use recorded cash & bank as starting amount", exact: true }).click();
  await page.getByRole("button", { name: "Use recorded essential outgo as starting amount", exact: true }).click();
  await expect(page.getByLabel("Money I can actually use (₹)",{exact:true})).toHaveValue("3,05,000");
  await expect(page.getByLabel("Essential monthly spending (₹)",{exact:true})).toHaveValue("42,500");
  await expect(page.getByTestId("reserve-coverage")).toHaveText("7.2 months");
  await page.getByRole("button", { name: "Copy household debt", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Independent protection gaps" })).toBeVisible();
  await navigate(page, "Financial planning");
  await expect(page.getByRole("tab", {name:"Cash flow"})).toHaveAttribute("aria-selected","true");

  await navigate(page, "Home");
  await expect(page.getByTestId("net-worth")).toHaveText("₹1,21,07,131");
});

test("family retirement copies real balances, edits and removes scenario rows, and round-trips its scenario file", async ({ page }, info) => {
  await openFamily(page);
  await navigate(page, "Retirement & FIRE");
  await expect(page.getByText("Live scenario summary", { exact: true })).toBeVisible();
  await choose(page, "Select recorded assets to copy (optional)", /Family joint savings/);
  await page.getByRole("button", { name: "Copy selected balances", exact: true }).click();
  await expect(page.getByLabel("Accessible starting capital (₹)", { exact: true })).toHaveValue(/(?:180,000|1,80,000|180000)/);
  await page.getByRole("button", { name: "Copy monthly budget to first stage", exact: true }).click();
  await expect(page.getByText(/First-stage income, expenses and debt copied/)).toBeVisible();

  const stages = page.getByRole("textbox", { name: "Stage name", exact: true });
  const stageCount = await stages.count();
  await page.getByRole("button", { name: "Add career / retirement stage", exact: true }).click();
  await expect(stages).toHaveCount(stageCount + 1);
  await stages.last().fill("Synthetic second retirement phase");
  await expect(stages.last()).toHaveValue("Synthetic second retirement phase");
  await page.getByRole("button", { name: "Remove stage", exact: true }).last().click();
  await expect(stages).toHaveCount(stageCount);

  const buckets = page.getByRole("textbox", { name: "Bucket name", exact: true });
  const bucketCount = await buckets.count();
  await page.getByRole("button", { name: "Add locked asset", exact: true }).click();
  await expect(buckets).toHaveCount(bucketCount + 1);
  await page.getByRole("textbox", { name: "Copy recorded retirement balance (optional)", exact: true }).last().click();
  await page.getByRole("option", { name: /Arjun EPF/ }).click();
  await expect(buckets.last()).toHaveValue("Arjun EPF");

  const goals = page.getByRole("textbox", { name: "Obligation name", exact: true });
  const goalCount = await goals.count();
  await page.getByRole("button", { name: "Add future obligation", exact: true }).click();
  await expect(goals).toHaveCount(goalCount + 1);
  await goals.last().fill("Synthetic family repairs");
  await page.getByLabel("Cost in today's money (₹)", { exact: true }).last().fill("89000.25");
  await page.getByRole("button", { name: "Remove", exact: true }).last().click();
  await expect(goals).toHaveCount(goalCount);

  await page.getByLabel("Scenario name", { exact: true }).fill("Rao family retirement example");
  const scenario = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export scenario", exact: true }).click();
  const path = info.outputPath("rao-family-retirement.synthetic.json");
  await (await scenario).saveAs(path);
  await page.getByLabel("Scenario name", { exact: true }).fill("Temporary comparison");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Import scenario", exact: true }).click();
  await (await chooser).setFiles(path);
  await expect(page.getByLabel("Scenario name", { exact: true })).toHaveValue("Rao family retirement example");
  await expect(buckets.last()).toHaveValue("Arjun EPF");

  await page.getByRole("tab", { name: "Retirement instruments", exact: true }).click();
  for (const instrument of ["Arjun EPF", "Meera PPF", "Arjun NPS", "Tara SSY"]) {
    await choose(page, "Copy recorded balance (optional)", new RegExp(instrument));
    await expect(page.getByRole("img", { name: "Retirement instrument accumulation" })).toBeVisible();
  }
  await navigate(page, "Home");
  await expect(page.getByTestId("net-worth")).toHaveText("₹1,21,07,131");
});
