import { expect, test } from "@playwright/test";

test("works with the network disabled after first load (PWA offline + persistence)", async ({ page, context }) => {
  await page.goto("/");
 await page.getByRole("button",{name:"Skip for now",exact:true}).click();
  await expect(page.getByRole("heading", { name: "Wealth OS" })).toBeVisible();

  // wait until the service worker controls the page (app shell is precached)
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await context.setOffline(true);
  await page.reload(); // must load from the cache
  await expect(page.getByRole("heading", { name: "Wealth OS" })).toBeVisible();

  await page.getByRole("button", { name: "Assets & liabilities" }).click();
  await page.getByRole("button",{name:"Add asset",exact:true}).click();
  const form = page.getByRole("form", { name: "Add asset" });
  await form.getByLabel("Asset name").fill("Test FD");
  await form.getByLabel("Current value").fill("1,23,456.78");
  await form.getByRole("button", { name: "Add asset" }).click();
  await expect(page.getByRole("cell", { name: "Test FD", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Overview" }).click();
  await expect(page.getByTestId("net-worth")).toHaveText("₹1,23,456.78");

  // data survives a reload while offline
  await page.reload();
  await expect(page.getByTestId("net-worth")).toHaveText("₹1,23,456.78");
});
