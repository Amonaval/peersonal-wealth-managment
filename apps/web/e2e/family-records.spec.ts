import { expect, test, type Page } from "@playwright/test";
import { choose, familyDate, openFamily, verifyChangedWorkspaceInExcel } from "./family-fixture";
import { navigate } from "./navigation";

test.use({ timezoneId: "Asia/Kolkata", viewport: { width: 1440, height: 960 } });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test("family registry adds, updates, archives and restores assets and loans with independent ownership shares", async ({ page, browser }, info) => {
  await openFamily(page);
  await navigate(page, "Assets & liabilities");

  await page.getByLabel("Category name").fill("Family test reserve");
  await button(page, "Add category").click();
  await expect(page.getByRole("status").filter({ hasText: "Custom category created." })).toBeVisible();
  await button(page, "Add asset").click();
  const addAsset = page.getByRole("form", { name: "Add asset", exact: true });
  await addAsset.getByLabel("Asset name").fill("Family test asset");
  await addAsset.getByLabel("Asset class").selectOption({ label: "Family test reserve" });
  await addAsset.getByLabel("Current value").fill("8000.25");
  await addAsset.getByRole("button", { name: "Add asset", exact: true }).click();
  await expect(addAsset).toBeHidden();
  await expect(page.getByRole("row", { name: /^Family test asset/ })).toContainText("₹8,000.25");

  await button(page, "Edit Family test asset").click();
  const editAsset = page.getByRole("form", { name: "Edit asset", exact: true });
  await editAsset.getByLabel("Asset name").fill("Updated family test asset");
  await editAsset.getByLabel("Notes", { exact: true }).fill("Synthetic lifecycle verification");
  await button(page, "Save asset").click();
  await expect(editAsset).toBeHidden();
  await button(page, "Valuations for Updated family test asset").click();
  const valuation = page.getByRole("form", { name: "Record valuation" });
  await valuation.getByLabel("Value (₹)").fill("9500.75");
  await valuation.getByRole("button", { name: "Record valuation" }).click();
  const history = page.getByRole("dialog", { name: /Valuation history/ });
  await expect(history.getByRole("cell", { name: "₹8,000.25", exact: true })).toBeVisible();
  await expect(history.getByRole("cell", { name: "₹9,500.75", exact: true })).toBeVisible();
  await button(page, "Close history").click();
  await expect(history).toBeHidden();

  await button(page, "Archive Updated family test asset").click();
  await expect(page.getByRole("row", { name: /^Updated family test asset/ })).toHaveCount(0);
  await page.getByRole("checkbox", { name: "Show archived" }).check();
  await button(page, "Restore Updated family test asset").click();
  await expect(page.getByRole("cell", { name: "Updated family test asset", exact: true })).toBeVisible();

  await button(page, "Add liability").click();
  const addLoan = page.getByRole("form", { name: "Add liability", exact: true });
  await addLoan.getByLabel("Liability name").fill("Synthetic bridge loan");
  await addLoan.getByLabel("Type").selectOption("personal_loan");
  await addLoan.getByLabel("Outstanding amount").fill("1200.50");
  await addLoan.getByLabel("Annual interest (%)").fill("8.25");
  await addLoan.getByRole("button", { name: "Add liability" }).click();
  await expect(addLoan).toBeHidden();
  const loan = page.getByRole("row", { name: /^Synthetic bridge loan/ });
  await expect(loan).toContainText("₹1,200.50");
  await button(page, "Edit Synthetic bridge loan").click();
  const editLoan = page.getByRole("form", { name: "Edit liability", exact: true });
  await editLoan.getByLabel("Outstanding amount").fill("850.75");
  await editLoan.getByRole("button", { name: "Save liability" }).click();
  await expect(editLoan).toBeHidden();
  await expect(loan).toContainText("₹850.75");
  await button(page, "Archive Synthetic bridge loan").click();
  await expect(loan).toContainText("archived");
  await button(page, "Restore Synthetic bridge loan").click();
  await expect(page.getByRole("cell", { name: "Synthetic bridge loan", exact: true })).toBeVisible();

  await navigate(page, "Ownership");
  await page.getByLabel("Profile name").fill("Synthetic co-owner");
  await page.getByLabel("Relationship").selectOption("other");
  await button(page, "Add profile").click();
  await expect(page.getByText("Synthetic co-owner (other)", { exact: true })).toBeVisible();
  await page.getByLabel("Select asset or liability").selectOption({ label: "Updated family test asset (asset)" });
  const arjun = page.getByRole("spinbutton", { name: "Arjun Rao economic share", exact: true });
  const newOwner = page.getByRole("spinbutton", { name: "Synthetic co-owner economic share", exact: true });
  // Reject an incomplete split, then persist and update a valid economic allocation.
  for (const share of await page.getByRole("row").filter({ hasText: /Rao|Synthetic co-owner/ }).getByRole("spinbutton").all()) await share.fill("0");
  for (const role of ["legal", "economic", "tax"]) {
    await page.getByRole("spinbutton", { name: "Arjun Rao " + role + " share", exact: true }).fill("100");
  }
  await arjun.fill("60");
  await button(page, "Save ownership").click();
  await expect(page.getByRole("status")).toContainText("must total exactly 100%");
  await newOwner.fill("40");
  await button(page, "Save ownership").click();
  await expect(page.getByRole("status")).toContainText("Ownership recorded.");
  await navigate(page, "Home");
  await expect(page.getByTestId("net-worth")).toHaveText("₹1,21,15,781");
  await navigate(page, "Ownership");
  await page.getByLabel("Select asset or liability").selectOption({ label: "Updated family test asset (asset)" });
  await expect(arjun).toHaveValue("60");
  await expect(newOwner).toHaveValue("40");
  await arjun.fill("50");
  await newOwner.fill("50");
  await button(page, "Save ownership").click();
  await expect(page.getByRole("status")).toContainText("Ownership recorded.");
  await navigate(page, "Home");
  await choose(page, "Economic ownership", "Synthetic co-owner");
  await expect(page.getByTestId("net-worth")).toHaveText("₹4,750.38");
  await verifyChangedWorkspaceInExcel(page, browser, info);
});

test("family planning exercises all actual flow kinds, budget edits, and policy lifecycle", async ({ page, browser }, info) => {
  test.slow(); // Seven transaction lifecycles followed by a full workspace transfer.
  await openFamily(page);
  await navigate(page, "Financial planning");
  for (const kind of ["Income", "Expense", "Tax", "Debt payment", "Investment", "Withdrawal", "Transfer"]) {
    await test.step(kind + " addition, edit, archive and restore", async () => {
      const name = "Synthetic QA " + kind;
      await button(page, "Add transaction").click();
      let drawer = page.getByRole("dialog", { name: "Add cash flow", exact: true });
      await choose(page, "Type", kind);
      await drawer.getByRole("textbox", { name: "Name", exact: true }).fill(name);
      await drawer.getByRole("textbox", { name: "Category", exact: true }).fill("Lifecycle example");
      await drawer.getByRole("textbox", { name: "Amount (₹)", exact: true }).fill("120.25");
      await drawer.getByLabel("Date / first month").fill(familyDate);
      if (kind === "Expense") await drawer.getByLabel("Essential expense").check();
      await button(page, "Save cash flow").click();
      await expect(drawer).toBeHidden();
      const row = page.getByRole("row").filter({ has: page.getByRole("cell", { name, exact: true }) });
      await expect(row).toContainText("₹120.25");
      await row.getByRole("button", { name: "Edit", exact: true }).click();
      drawer = page.getByRole("dialog", { name: "Edit cash flow", exact: true });
      await drawer.getByRole("textbox", { name: "Amount (₹)", exact: true }).fill("125.75");
      await button(page, "Save cash flow").click();
      await expect(drawer).toBeHidden();
      await expect(row).toContainText("₹125.75");
      await row.getByRole("button", { name: "Archive", exact: true }).click();
      await page.getByRole("dialog",{ name:"Archive entry?" }).getByRole("button",{name:"Archive entry",exact:true}).click();
      await expect(row).toHaveCount(0);
      await page.getByRole("checkbox", { name: "Show archived", exact: true }).check();
      const archived = page.getByRole("row").filter({ has: page.getByRole("cell", { name: name + " (archived)", exact: true }) });
      await archived.getByRole("button", { name: "Restore", exact: true }).click();
      await expect(row).toContainText("₹125.75");
      await page.getByRole("checkbox", { name: "Show archived", exact: true }).uncheck();
    });
  }

  await page.getByLabel("Reporting month").fill("2026-11");
  await button(page, "Add transaction").click();
  const blocked = page.getByRole("dialog", { name: "Add cash flow", exact: true });
  await blocked.getByRole("textbox", { name: "Name", exact: true }).fill("Overlapping November income");
  await blocked.getByRole("textbox", { name: "Category", exact: true }).fill("Duplicate entry check");
  await blocked.getByRole("textbox", { name: "Amount (₹)", exact: true }).fill("100");
  await blocked.getByLabel("Date / first month").fill("2026-11-20");
  await button(page, "Save cash flow").click();
  await expect(blocked.getByText(/overlapping total/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(blocked).toBeHidden();

  await choose(page, "View", "Monthly budget");
  await button(page, "Add budget item").click();
  const budget = page.getByRole("dialog", { name: "Add cash flow", exact: true });
  await choose(page, "Type", "Expense");
  await budget.getByRole("textbox", { name: "Name", exact: true }).fill("QA family budget");
  await budget.getByRole("textbox", { name: "Category", exact: true }).fill("Synthetic utilities");
  await budget.getByRole("textbox", { name: "Amount (₹)", exact: true }).fill("450.06");
  await budget.getByLabel("End date (optional, inclusive month)").fill("2027-05-31");
  await button(page, "Save cash flow").click();
  await expect(budget).toBeHidden();
  const plan = page.getByRole("row").filter({ hasText: "QA family budget" });
  await expect(plan).toContainText("₹450.06");
  await plan.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByRole("dialog", { name: "Edit cash flow" }).getByRole("textbox", { name: "Amount (₹)", exact: true }).fill("460.09");
  await button(page, "Save cash flow").click();
  await expect(plan).toContainText("₹460.09");
  await plan.getByRole("button", { name: "Archive", exact: true }).click();
  await page.getByRole("dialog",{ name:"Archive entry?" }).getByRole("button",{name:"Archive entry",exact:true}).click();
  await expect(plan).toHaveCount(0);
  await page.getByRole("checkbox", { name: "Show archived", exact: true }).check();
  await plan.getByRole("button", { name: "Restore", exact: true }).click();
  await expect(plan.getByRole("button", { name: "Edit", exact: true })).toBeVisible();

  await page.getByRole("tab", { name: "Protection", exact: true }).click();
  for (const name of ["Arjun term cover", "Family health cover", "Meera income protection", "Leela accident cover"]) {
    await expect(page.getByRole("row").filter({ hasText: name })).toBeVisible();
  }
  await button(page, "Add policy").click();
  const policy = page.getByRole("dialog", { name: "Add policy", exact: true });
  await choose(page, "Policy type", "Health");
  await policy.getByLabel("Policy name").fill("QA family policy");
  await policy.getByLabel("Provider").fill("Synthetic QA");
  await policy.getByLabel("Insured person / family").fill("Tara Rao");
  await policy.getByRole("textbox", { name: "Coverage (₹)", exact: true }).fill("350000.75");
  await policy.getByRole("textbox", { name: "Annual premium (₹)", exact: true }).fill("1500.50");
  await policy.getByLabel("Expiry date").fill("2027-04-01");
  await button(page, "Save policy").click();
  await expect(policy).toBeHidden();
  const policyRow = page.getByRole("row").filter({ hasText: "QA family policy" });
  await expect(policyRow).toContainText("₹3,50,000.75");
  await policyRow.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByRole("dialog", { name: "Edit policy" }).getByRole("textbox", { name: "Annual premium (₹)", exact: true }).fill("1600.25");
  await button(page, "Save policy").click();
  await expect(policyRow).toContainText("₹1,600.25");
  await policyRow.getByRole("button", { name: "Archive", exact: true }).click();
  await expect(policyRow).toHaveCount(0);
  await page.getByLabel("Show archived policies").check();
  await policyRow.getByRole("button", { name: "Restore", exact: true }).click();
  await expect(policyRow.getByRole("button", { name: "Edit", exact: true })).toBeVisible();

  await navigate(page, "Home");
  await expect(page.getByTestId("net-worth")).toHaveText("₹1,21,07,131");
  await verifyChangedWorkspaceInExcel(page, browser, info);
});
