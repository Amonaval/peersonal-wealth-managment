import { expect, test, type Download, type Locator, type Page } from "@playwright/test";
import type { WealthDb } from "@wealth/data";
import type { MonthlyObservation, Paise } from "@wealth/domain";
import type { BackupEnvelope } from "@wealth/io";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { navigate } from "./navigation";

declare global { interface Window { __db: WealthDb } }

const bookButton = (page: Page) => page.getByRole("button", { name: "Open monthly wealth book", exact: true });
const cell = (page: Page, month: string, label: string, editable = true) =>
  page.getByRole("button", { name: month + " " + label + (editable ? ", editable" : ", read only"), exact: true });
const editor = (page: Page, month: string, label: string) =>
  page.getByRole("textbox", { name: "Edit " + month + " " + label, exact: true });

async function setup(page: Page, path = "/") {
  await page.goto(path);
  await page.getByRole("button", { name: "Understand my money" }).click();
  await page.getByLabel("Bank savings (₹)").fill("50000");
  await page.getByLabel("Fixed deposits (₹)").fill("100000");
  await page.getByLabel("Outstanding loans (₹)").fill("30000");
  await page.getByRole("button", { name: "Save my starting balances" }).click();
  await page.getByRole("button", { name: "Confirm and save" }).click();
  await expect(page.getByTestId("net-worth")).toHaveText("₹1,20,000");
}

async function months(page: Page) {
  return page.evaluate(() => {
    const d = new Date();
    d.setDate(1);
    const local = () => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0")].join("-");
    const current = local();
    d.setMonth(d.getMonth() - 1);
    const prior = local();
    d.setMonth(d.getMonth() - 2);
    return { current, prior, older: local() };
  });
}

async function addMonth(page: Page, month: string) {
  await page.getByLabel("Add a past month").fill(month);
  await page.getByRole("button", { name: "Add month", exact: true }).click();
  const reuse = page.getByRole("dialog", { name: "Reuse monthly balances" });
  if (await reuse.isVisible()) await page.keyboard.press("Escape");
}

async function enter(page: Page, month: string, label: string, amount: string) {
  await cell(page, month, label).press("F2");
  const input = editor(page, month, label);
  await input.fill(amount);
  await input.press("Enter");
  await expect(cell(page, month, label)).toBeFocused();
}

async function confirm(page: Page) {
  await page.getByRole("button", { name: "Review & save" }).click();
  const review = page.getByRole("dialog", { name: "Review sheet changes" });
  await review.getByRole("button", { name: "Confirm and save" }).click();
  await expect(review).toBeHidden();
}

async function excelPaste(target: Locator, value: string) {
  await target.focus();
  await target.evaluate((element, text) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", text);
    element.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }));
  }, value);
}

test("account copy protects drafts and leaves loan subtotals derived; paste and transpose share the same drafts", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await setup(page);
  const { current, prior, older } = await months(page);
  await bookButton(page).click();
  await addMonth(page, prior);
  await addMonth(page, older);
  await page.getByText("Accounts", { exact: true }).click();
  await expect(cell(page, prior, "Bank savings")).toHaveText("—");
  await enter(page, prior, "Bank savings", "45000.23");

  await page.getByRole("button", { name: "Copy month" }).click();
  const copy = page.getByRole("dialog", { name: "Reuse monthly balances" });
  await copy.getByLabel("Copy from").click();
  await page.getByRole("option", { name: current, exact: true }).click();
  await copy.getByLabel("Copy to").click();
  await page.getByRole("option", { name: prior, exact: true }).click();
  await copy.getByRole("checkbox", { name: /Replace saved balances/ }).check();
  await expect(copy.getByText(/2 balances to copy/)).toBeVisible();
  await copy.getByRole("button", { name: "Copy to sheet" }).click();
  await expect(cell(page, prior, "Bank savings")).toHaveText("₹45,000.23");
  await expect(cell(page, prior, "Fixed deposits")).toHaveText("₹1,00,000");
  await expect(cell(page, prior, "Outstanding loans")).toHaveText("₹30,000");

  await excelPaste(cell(page, prior, "Bank savings"), "45000.23\t100000.05\r\n0\t42.07");
  await expect(cell(page, older, "Bank savings")).toHaveText("₹0");
  await expect(cell(page, older, "Fixed deposits")).toHaveText("₹42.07");
  await expect(cell(page, older, "Outstanding loans")).toHaveText("—");
  await excelPaste(cell(page, older, "Bank savings"), "1\t2\n3");
  await expect(page.getByRole("alert").filter({ hasText: "rectangular range" })).toBeVisible();
  await expect(cell(page, older, "Bank savings")).toHaveText("₹0");

  await cell(page, current, "Bank savings").press("F2");
  await editor(page, current, "Bank savings").fill("51000.35");
  await editor(page, current, "Bank savings").press("Tab");
  await expect(cell(page, current, "Fixed deposits")).toBeFocused();

  await page.getByText("Assets as rows", { exact: true }).click();
  await expect(page.getByRole("rowheader", { name: "Bank savings", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Columns", exact: true }).click();
  await page.getByRole("checkbox", { name: "Fixed deposits", exact: true }).uncheck();
  await expect(page.getByRole("rowheader", { name: "Fixed deposits", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Default columns", exact: true }).click();
  await expect(page.getByRole("rowheader", { name: "Fixed deposits", exact: true })).toBeVisible();
  await expect(cell(page, prior, "Change*", false)).toHaveText("—");
  // Both projected months contain the same three individually reported accounts.
  await expect(cell(page, current, "Change*", false)).toHaveText("₹6,000.07");
  await expect(cell(page, older, "Change*", false)).toHaveText("—");
  await page.getByRole("button", { name: "Show chart" }).click();
  await expect(page.getByRole("img", { name: "Monthly wealth book balance trends" })).toBeVisible();
  await page.getByText("Relative change", { exact: true }).click();
  await expect(page.getByRole("img", { name: "Monthly wealth book balance trends" })).toBeVisible();
  await confirm(page);
  await expect(page.getByRole("status").filter({ hasText: "6 changes saved." })).toBeVisible();
  await expect(cell(page, older, "Bank savings")).toHaveText("₹0");
  await expect(cell(page, current, "Bank savings")).toHaveText("₹51,000.35");
});

test("leaving the sheet confirms discard, and concurrent writes cannot replace an active input's baseline", async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await setup(page);
  const { current } = await months(page);
  await bookButton(page).click();
  await page.getByText("Accounts", { exact: true }).click();
  await enter(page, current, "Bank savings", "60000.01");
  let prompt = "";
  page.once("dialog", async dialog => { prompt = dialog.message(); await dialog.dismiss(); });
  await page.getByRole("button",{name:"Open Swadhan welcome",exact:true}).click();
  expect(prompt).toMatch(/Discard unsaved sheet changes/);
  await expect(cell(page, current, "Bank savings")).toHaveText("₹60,000.01");
  page.once("dialog", async dialog => { await dialog.dismiss(); });
  await navigate(page, "Home");
  await expect(cell(page, current, "Bank savings")).toHaveText("₹60,000.01");
  await page.getByRole("button", { name: "Discard", exact: true }).click();
  await expect(cell(page, current, "Bank savings")).toHaveText("₹50,000");

  await cell(page, current, "Bank savings").dblclick();
  await editor(page, current, "Bank savings").fill("61000.25");
  const peer = await context.newPage();
  await peer.setViewportSize({ width: 1440, height: 960 });
  await peer.goto("/");
  await expect(peer.getByTestId("net-worth")).toHaveText("₹1,20,000");
  await bookButton(peer).click();
  await peer.getByText("Accounts", { exact: true }).click();
  await enter(peer, current, "Bank savings", "70000.19");
  await confirm(peer);
  await expect(cell(peer, current, "Bank savings")).toHaveText("₹70,000.19");
  await confirm(page);
  await expect(page.getByRole("alert").filter({ hasText: /balance changed since review/i })).toBeVisible();
  await expect(cell(page, current, "Bank savings")).toHaveText("₹61,000.25");
  await page.getByRole("button", { name: "Discard", exact: true }).click();
  await expect(cell(page, current, "Bank savings")).toHaveText("₹70,000.19");
});

async function downloadBackup(page: Page): Promise<{ envelope: BackupEnvelope; json: string }> {
  const download: Promise<Download> = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download backup" }).click();
  const stream = await (await download).createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  const json = Buffer.concat(chunks).toString("utf8");
  return { envelope: JSON.parse(json) as BackupEnvelope, json };
}

test("historical corrections preserve the captured class and profile, and v5 restores exactly in a fresh workspace", async ({ page, browser }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await setup(page, "/?e2e");
  const { current, prior } = await months(page);
  await page.evaluate(async month => {
    const db = window.__db;
    const asset = (await db.assets.toArray()).find(a => a.name === "Bank savings")!;
    const profile = (await db.profiles.toArray())[0]!;
    const meta = { version: 1, createdAt: month + "-20T12:00:00.000Z", updatedAt: month + "-20T12:00:00.000Z", deletedAt: null };
    // Synthetic capture predates the same account's current registry classification.
    const value = 910000 as Paise;
    const scope = { accounts: [{ id: asset.id, name: asset.name, kind: "asset" as const, classKey: "fixed_deposit", value }], totalAssets: value, totalLiabilities: 0 as Paise, netWorth: value, byClass: { fixed_deposit: value } };
    await db.snapshots.add({ ...meta, id: "qa03-captured", date: month + "-20", totalAssets: value, totalLiabilities: scope.totalLiabilities, netWorth: value, byClass: scope.byClass, completeness: 1, details: { household: scope, profiles: [{ id: profile.id, name: profile.name, scope }] } });
  }, prior);
  await bookButton(page).click();
  await page.getByText("Accounts", { exact: true }).click();
  await enter(page, prior, "Bank savings", "9200.25");
  await confirm(page);
  await enter(page, prior, "Bank savings", "9300.20");
  await confirm(page);
  await expect(cell(page, current, "Bank savings")).toHaveText("₹50,000");
  await page.getByText("Categories", { exact: true }).click();
  await expect(cell(page, prior, "Fixed deposits")).toHaveText("₹9,300.20");
  await page.getByRole("textbox", { name: "Whose wealth?", exact: true }).click();
  await page.getByRole("option", { name: "Me", exact: true }).click();
  await expect(cell(page, prior, "Fixed deposits", false)).toHaveText("₹9,100");
  await page.getByRole("textbox", { name: "Whose wealth?", exact: true }).click();
  await page.getByRole("option", { name: "Family / household" }).click();
  await enter(page, prior, "Living expenses", "0");
  await enter(page, prior, "Fixed deposits", "0");
  await expect(cell(page, prior, "Net worth", false)).toHaveText("₹0");
  await confirm(page);

  await navigate(page, "Backup & export");
  const { envelope, json } = await downloadBackup(page);
  expect(envelope.schemaVersion).toBe(5);
  const observations = envelope.tables.monthlyObservations as MonthlyObservation[];
  expect(observations).toHaveLength(3);
  const revisions = observations.filter(r => r.kind === "asset");
  expect(revisions).toHaveLength(2);
  expect(revisions.map(r => [r.month, r.classKey, r.value])).toEqual([[prior, "fixed_deposit", 920025], [prior, "fixed_deposit", 930020]]);
  expect(revisions[1]?.supersedesId).toBe(revisions[0]?.id);
  expect(observations.find(r => r.kind === "category")).toMatchObject({ month: prior, subjectKey: "category:fixed_deposit", value: 0 });
  expect(envelope.tables.cashFlowRecords).toMatchObject([{ date: prior + "-01", kind: "expense", amount: 0 }]);
  expect(envelope.tables.snapshots).toMatchObject([{ netWorth: 910000, details: { profiles: [{ scope: { netWorth: 910000 } }] } }]);

  const target = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  try {
    const restored = await target.newPage();
    await restored.goto("/");
    await restored.getByRole("button", { name: "Skip for now" }).click();
    await navigate(restored, "Backup & export");
    restored.once("dialog", dialog => dialog.accept());
    const chooser = restored.waitForEvent("filechooser");
    await restored.getByRole("button", { name: "Restore from file" }).click();
    await (await chooser).setFiles({ name: "qa03-synthetic-v5.json", mimeType: "application/json", buffer: Buffer.from(json) });
    await expect(restored.getByRole("status").filter({ hasText: /Restored \d+ records/ })).toBeVisible();
    const roundTrip = (await downloadBackup(restored)).envelope;
    expect(roundTrip.tables).toEqual(envelope.tables);
    expect(roundTrip.checksum).toBe(envelope.checksum);
    await navigate(restored, "Home");
    await expect(restored.getByTestId("net-worth")).toHaveText("₹1,20,000");
    await bookButton(restored).click();
    await expect(cell(restored, prior, "Fixed deposits")).toHaveText("₹0");
    await restored.getByText("Accounts", { exact: true }).click();
    await expect(cell(restored, prior, "Bank savings", false)).toHaveText("—");
    await expect(cell(restored, prior, "Living expenses")).toHaveText("₹0");
  } finally {
    await target.close();
  }
});

test.describe("touch layout", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test("tap edits a sheet cell and Escape cancels only the active input", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error" || /validateDOMNesting/i.test(message.text())) errors.push(message.text()); });
    await setup(page);
    const { current } = await months(page);
    await bookButton(page).tap();
    await page.getByText("Accounts", { exact: true }).tap();
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
    const sheet = page.locator(".monthly-sheet");
    const monthHeading = sheet.getByRole("rowheader", { name: new RegExp("^" + current) });
    await expect(monthHeading).toBeVisible();
    const heading = await monthHeading.boundingBox();
    expect(heading!.width).toBeGreaterThanOrEqual(96);
    expect(heading!.width).toBeLessThanOrEqual(112);
    const lines = await monthHeading.evaluate(element => {
      const range = document.createRange();
      range.selectNodeContents(element.firstChild!);
      const month = range.getClientRects().length;
      range.selectNodeContents(element.querySelector("p")!.firstChild!);
      return {month, note:range.getClientRects().length};
    });
    expect(lines.month).toBe(1);
    expect(lines.note).toBeLessThanOrEqual(6);
    expect(await sheet.evaluate(element => {
      const rowHeading = element.querySelector("tbody th")!;
      const left = rowHeading.getBoundingClientRect().left;
      element.scrollLeft = 160;
      const isSticky = element.scrollLeft > 0 && Math.abs(rowHeading.getBoundingClientRect().left - left) < 1;
      element.scrollLeft = 0;
      return isSticky;
    })).toBe(true);
    await cell(page, current, "Bank savings").tap();
    await editor(page, current, "Bank savings").fill("0");
    await page.getByRole("button", { name: "Apply", exact: true }).tap();
    await expect(cell(page, current, "Bank savings")).toHaveText("₹0");
    await cell(page, current, "Fixed deposits").tap();
    await editor(page, current, "Fixed deposits").fill("1.24");
    await editor(page, current, "Fixed deposits").press("Escape");
    await expect(cell(page, current, "Fixed deposits")).toHaveText("₹1,00,000");
    await expect(cell(page, current, "Fixed deposits")).toBeFocused();
    await expect(cell(page, current, "Bank savings")).toHaveText("₹0");
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    const screenshots = process.env.QA02_SCREENSHOTS;
    if (screenshots) {
      await mkdir(screenshots, { recursive: true });
      await page.screenshot({ path: join(screenshots, "qa03-sheet-touch.png"), fullPage: true, animations: "disabled" });
    }
    await confirm(page);
    await expect(cell(page, current, "Bank savings")).toHaveText("₹0");
    expect(errors).toEqual([]);
  });
});


test("selective month copy, single-step undo and layout preferences survive reload",async({page})=>{
 await page.setViewportSize({width:1440,height:960});
 await setup(page);
 const {current,prior}=await months(page);
 await bookButton(page).click();
 await addMonth(page,prior);
 await page.getByText("Accounts",{exact:true}).click();
 await enter(page,prior,"Bank savings","45000");
 await page.getByRole("button",{name:"Copy month",exact:true}).click();
 const copy=page.getByRole("dialog",{name:"Reuse monthly balances"});
 await copy.getByLabel("Copy from").click();
 await page.getByRole("option",{name:current,exact:true}).click();
 await copy.getByLabel("Copy to").click();
 await page.getByRole("option",{name:prior,exact:true}).click();
 await copy.getByRole("button",{name:"Deselect all"}).click();
 await expect(copy.getByRole("button",{name:"Copy to sheet"})).toBeDisabled();
 await copy.getByRole("checkbox",{name:"Fixed deposits",exact:true}).check();
 await expect(copy.getByText(/1 selected/)).toBeVisible();
 await copy.getByRole("button",{name:"Copy to sheet"}).click();
 await expect(cell(page,prior,"Bank savings")).toHaveText("₹45,000");
 await expect(cell(page,prior,"Fixed deposits")).toHaveText("₹1,00,000");
 await expect(cell(page,prior,"Outstanding loans")).toHaveText("—");
 await page.getByRole("button",{name:"Undo last draft change"}).click();
 await expect(cell(page,prior,"Bank savings")).toHaveText("₹45,000");
 await expect(cell(page,prior,"Fixed deposits")).toHaveText("—");
 await page.getByRole("button",{name:"Copy month",exact:true}).click();
 await copy.getByRole("button",{name:"Cancel copy"}).click();
 await expect(cell(page,prior,"Fixed deposits")).toHaveText("—");
 await confirm(page);
 await page.getByText("Assets as rows",{exact:true}).click();
 await page.getByRole("button",{name:"More cash-flow columns"}).click();
 await page.getByRole("button",{name:"Columns",exact:true}).click();
 await page.getByRole("checkbox",{name:"Fixed deposits",exact:true}).uncheck();
 await expect(page.getByRole("rowheader",{name:"Fixed deposits",exact:true})).toHaveCount(0);
 await page.reload();
 await bookButton(page).click();
 await expect(page.getByRole("rowheader",{name:"Bank savings",exact:true})).toBeVisible();
 await expect(page.getByRole("rowheader",{name:"Fixed deposits",exact:true})).toHaveCount(0);
 await expect(page.getByRole("rowheader",{name:"Additional tax",exact:true})).toBeVisible();
 await expect(cell(page,prior,"Bank savings")).toHaveText("₹45,000");
 await expect(cell(page,prior,"Outstanding loans")).toHaveText("—");
 await page.getByRole("button",{name:"Columns",exact:true}).click();
 await page.getByRole("button",{name:"Reset sheet layout"}).click();
 await expect(page.getByRole("columnheader",{name:"Cash & bank",exact:true})).toBeVisible();
});
