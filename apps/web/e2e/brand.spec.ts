import { expect, test } from "@playwright/test";
import { navigate } from "./navigation";

test("Swadhan identity, local data explanation and sample isolation", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("/");
  await expect(page).toHaveTitle("Swadhan");
  await expect(page.getByRole("heading", { name: "Swadhan", exact: true })).toBeVisible();
  const manifest = await page.evaluate(async () => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    if (!link) throw new Error("Manifest missing");
    const response = await fetch(link.href);
    return response.json();
  });
  expect(manifest.name).toBe("Swadhan");
  expect(manifest.short_name).toBe("Swadhan");
  await page.getByRole("button", { name: "Understand my money" }).click();
  await page.getByLabel("Bank savings (₹)").fill("12345");
  await page.getByRole("button", { name: "Save my starting balances" }).click();
  await page.getByRole("button", { name: "Confirm and save" }).click();
  await expect(page.getByTestId("net-worth")).toHaveText("₹12,345");
  await page.reload();
  await expect(page.getByTestId("net-worth")).toHaveText("₹12,345");
  await navigate(page, "Guide & What's new");
  await expect(page.getByRole("heading", { name: "About Swadhan" })).toBeVisible();
  await expect(page.getByText(/exported backups are unencrypted/)).toBeVisible();
  await expect(page.getByTestId("release-identity")).toHaveText(/Personal alpha · v0\.1\.0 · Build (?:[a-f0-9]{7,12}(?:-dirty)?|unidentified|dev)/);
  const identity=await page.getByTestId("release-identity").innerText();
  await page.reload();
  await navigate(page,"Guide & What\u0027s new");
  await expect(page.getByTestId("release-identity")).toHaveText(identity);
  await page.getByRole("link", { name: "Playground", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Swadhan", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Exit playground" }).click();
  await expect(page.getByTestId("net-worth")).toHaveText("₹12,345");
});
