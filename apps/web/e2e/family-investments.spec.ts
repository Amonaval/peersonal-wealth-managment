import { expect, test } from "@playwright/test";
import { openFamily, verifyChangedWorkspaceInExcel } from "./family-fixture";
import { navigate, optedInTools } from "./navigation";

test.use({ timezoneId: "Asia/Kolkata", viewport: { width: 1440, height: 960 } });

test.beforeEach(async({page})=>{await optedInTools(page);});

test("family ledger verifies every event kind, CSV retries, price reconciliation and reversible links", async ({ page, browser }, info) => {
  await openFamily(page);
  await navigate(page, "Investments");
  await page.getByLabel("Account name").fill("HUF lifecycle demat");
  await page.getByLabel("Provider", { exact: true }).fill("Synthetic lifecycle broker");
  await page.getByRole("combobox", { name: "Owner", exact: true }).selectOption({ label: "Rao Family HUF" });
  await page.getByRole("button", { name: "Add account", exact: true }).click();
  await expect(page.getByText("Account created.", { exact: true })).toBeVisible();
  await page.getByLabel("Instrument name").fill("Synthetic lifecycle equity");
  await page.getByLabel("Symbol or unique key").fill("FAMILY-QA");
  await page.getByRole("button", { name: "Add instrument", exact: true }).click();
  await expect(page.getByText("Instrument registered.", { exact: true })).toBeVisible();
  await expect(page.getByText(/HUF lifecycle demat · Synthetic lifecycle broker · Rao Family HUF/)).toBeVisible();

  const form = page.getByRole("form", { name: "Record investment" });
  type Draft = { kind: string; day: string; id: string; quantity?: string; gross?: string; ratio?: [string, string]; destination?: string };
  async function record(draft: Draft) {
    await form.getByLabel("Event kind").selectOption(draft.kind);
    await form.getByLabel(draft.kind === "opening" ? "Original acquisition date" : "Event date").fill("2026-12-" + draft.day);
    await form.getByLabel("External trade ID (optional)").fill(draft.id);
    if (draft.quantity) await form.getByLabel("Quantity", { exact: true }).fill(draft.quantity);
    if (draft.gross) await form.getByLabel("Gross amount (₹)", { exact: true }).fill(draft.gross);
    if (draft.ratio) {
      await form.getByLabel("New units numerator").fill(draft.ratio[0]);
      await form.getByLabel(draft.kind === "split" ? "Old units denominator" : "Existing units denominator").fill(draft.ratio[1]);
    }
    if (draft.destination) await form.getByLabel("Destination account").selectOption({ label: draft.destination });
    await form.getByRole("button", { name: "Record event", exact: true }).click();
  }

  for (const draft of [
    { kind: "opening", day: "01", id: "qa-opening", quantity: "10", gross: "10000.25" },
    { kind: "buy", day: "02", id: "qa-buy", quantity: "4", gross: "4200.75" },
    { kind: "sell", day: "03", id: "qa-sell", quantity: "2", gross: "2400.11" },
    { kind: "dividend", day: "04", id: "qa-dividend", gross: "31.25" },
    { kind: "fee", day: "05", id: "qa-fee", gross: "5.50" },
    { kind: "split", day: "06", id: "qa-split", ratio: ["2", "1"] as [string, string] },
    { kind: "bonus", day: "07", id: "qa-bonus", ratio: ["1", "2"] as [string, string] },
  ]) {
    await test.step("Record " + draft.kind, async () => {
      await record(draft);
      await expect(page.getByRole("row").filter({ has: page.getByRole("cell", { name: draft.id, exact: true }) }))
        .toContainText(draft.kind);
    });
  }

  await record({ kind: "transfer", day: "08", id: "qa-bad-transfer", quantity: "6", destination: "Arjun demat" });
  await expect(page.getByRole("alert")).toContainText("Transfer requires two accounts of the same owner.");
  await expect(page.getByRole("cell", { name: "qa-bad-transfer", exact: true })).toHaveCount(0);
  await record({ kind: "transfer", day: "08", id: "qa-transfer", quantity: "6", destination: "Rao HUF demat" });
  await expect(page.getByRole("row").filter({ hasText: "qa-transfer" })).toContainText("transfer → Rao HUF demat");
  await record({ kind: "sell", day: "09", id: "qa-oversell", quantity: "99", gross: "100000" });
  await expect(page.getByRole("alert")).toContainText(/insufficient|exceeds|available/i);
  await expect(page.getByRole("cell", { name: "qa-oversell", exact: true })).toHaveCount(0);
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("row").filter({ hasText: "qa-fee" }).getByRole("button", { name: "Void event" }).click();
  await expect(page.getByText("Correction appended.", { exact: true })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: "qa-fee" }).getByRole("button", { name: "Void event" })).toHaveCount(0);

  const template = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download example CSV", exact: true }).click();
  const header = (await (await template).createReadStream());
  const chunks: Buffer[] = [];
  for await (const chunk of header) chunks.push(Buffer.from(chunk));
  const csvHeader = Buffer.concat(chunks).toString("utf8").split(/\r?\n/)[0];
  const csvImport = { name: "synthetic-family-trade.csv", mimeType: "text/csv", buffer: Buffer.from(csvHeader + "\nqa-file-buy,2026-12-10,buy,2,2401.36,9.74,10\n") };
  await page.getByLabel("Choose file").setInputFiles(csvImport);
  await page.getByRole("button", { name: "Preview import", exact: true }).click();
  await expect(page.getByText("1 parsed rows · 0 errors", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Apply all valid rows", exact: true }).click();
  await expect(page.getByText("Investment file applied atomically.", { exact: true })).toBeVisible();
  await page.getByLabel("Choose file").setInputFiles(csvImport);
  await page.getByRole("button", { name: "Preview import", exact: true }).click();
  await expect(page.getByText("Duplicate ID: qa-file-buy", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Apply all valid rows", exact: true })).toBeDisabled();

  await navigate(page, "Home");
  await expect(page.getByTestId("net-worth")).toHaveText("₹1,21,07,131");
  await navigate(page, "Portfolio intelligence");
  await page.getByLabel("Portfolio account").selectOption({ label: "Rao HUF demat" });
  await page.getByLabel("Portfolio instrument").selectOption({ label: "Demo index ETF" });
  await page.getByLabel("Price per unit (₹)").fill("320");
  await page.getByRole("button", { name: "Save price", exact: true }).click();
  await expect(page.getByRole("row").filter({ hasText: "Rao HUF demat / Demo index ETF" }).getByRole("cell", { name: "₹96,000", exact: true })).toBeVisible();
  await page.getByLabel("Reported units").fill("299");
  await page.getByLabel("Statement source").fill("Synthetic HUF reconciliation");
  await page.getByRole("button", { name: "Record statement balance", exact: true }).click();
  await expect(page.getByRole("row").filter({ hasText: "Synthetic HUF reconciliation" })).toContainText("Mismatch");
  await navigate(page, "Home");
  await expect(page.getByTestId("net-worth")).toHaveText("₹1,21,13,131");

  await navigate(page, "Portfolio intelligence");
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("listitem").filter({ hasText: "HUF index ETF" }).getByRole("button", { name: "Unlink", exact: true }).click();
  await expect(page.getByText("Link removed.", { exact: true })).toBeVisible();
  await navigate(page, "Home");
  await expect(page.getByTestId("net-worth")).toHaveText("₹1,21,07,131");
  await navigate(page, "Portfolio intelligence");
  await page.getByLabel("Portfolio account").selectOption({ label: "Rao HUF demat" });
  await page.getByLabel("Portfolio instrument").selectOption({ label: "Demo index ETF" });
  await page.getByLabel("Manual asset").selectOption({ label: "HUF index ETF" });
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Link position", exact: true }).click();
  await expect(page.getByText(/Manual asset linked/)).toBeVisible();
  await navigate(page, "Home");
  await expect(page.getByTestId("net-worth")).toHaveText("₹1,21,13,131");
  await verifyChangedWorkspaceInExcel(page, browser, info);
});
