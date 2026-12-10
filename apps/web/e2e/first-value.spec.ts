import { expect, test } from "@playwright/test";

test("first value example is isolated and unknown is not zero", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", {name:"Make sense of your money."})).toBeVisible();
  await page.getByRole("button",{name:"Explore an example"}).click();
  await expect(page.getByTestId("quick-net-worth")).toHaveText("₹1,20,000");
  await page.getByLabel("Outstanding loans (₹)").fill("200000");
  await expect(page.getByTestId("quick-net-worth")).toContainText("50,000");
  await page.getByRole("button",{name:"Back",exact:true}).click();
  await page.getByRole("button",{name:"Understand my money"}).click();
  await expect(page.getByTestId("quick-net-worth")).toHaveCount(0);
  await page.getByLabel("Bank savings (₹)").fill("0");
  await expect(page.getByTestId("quick-net-worth")).toHaveText("₹0");
  await page.getByRole("button",{name:"Continue to my workspace"}).click();
  await expect(page.getByTestId("net-worth")).toHaveText("₹0");
});
