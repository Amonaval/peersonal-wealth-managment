import { navigate } from "./navigation";
import { expect, test } from "@playwright/test";

test("edit asset, append valuation, snapshot, archive and restore", async ({page}) => {
  await page.goto("/");
 await page.getByRole("button",{name:"Skip for now",exact:true}).click();
  await navigate(page,"Assets & liabilities");
  await page.getByRole("button",{name:"Add asset",exact:true}).click();
  const add=page.getByRole("form",{name:"Add asset"});
  await add.getByLabel("Asset name").fill("Synthetic asset");
  await add.getByLabel("Current value").fill("100000");
  await add.getByRole("button",{name:"Add asset"}).click();
  await expect(page.getByRole("cell",{name:"Synthetic asset",exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Edit Synthetic asset"}).click();
  const edit=page.getByRole("form",{name:"Edit asset"});
  await edit.getByLabel("Asset name").fill("Edited asset");
  await edit.getByRole("button",{name:"Save asset"}).click();
  await expect(page.getByRole("cell",{name:"Edited asset",exact:true})).toBeVisible();
  await navigate(page,"Wealth history");
  await page.getByRole("button",{name:"Capture today's snapshot"}).click();
  await expect(page.getByRole("button",{name:"Today's snapshot saved"})).toBeDisabled();
  await navigate(page,"Assets & liabilities");
  await page.getByRole("button",{name:"Valuations for Edited asset"}).click();
  const v=page.getByRole("form",{name:"Record valuation"});
  await v.getByLabel("Value (₹)").fill("125000");
  await v.getByRole("button",{name:"Record valuation"}).click();
  await page.getByRole("button",{name:"Close history"}).click();
  await expect(page.getByText("Valuation recorded; earlier values are retained.")).toBeVisible();
  await navigate(page,"Overview");
  await expect(page.getByTestId("net-worth")).toHaveText("₹1,25,000");
  await page.getByRole("button",{name:"Hide balances"}).click();
  await expect(page.getByTestId("net-worth")).toHaveText("••••");
  await page.getByRole("button",{name:"Show balances"}).click();
  await navigate(page,"Wealth history");
  await expect(page.getByRole("cell",{name:"₹1,00,000",exact:true}).first()).toBeVisible();
  await navigate(page,"Assets & liabilities");
  await page.getByRole("button",{name:"Archive Edited asset"}).click();
  await expect(page.getByRole("cell",{name:"Edited asset",exact:true})).toHaveCount(0);
  await page.getByLabel("Show archived").check();
  await page.getByRole("button",{name:"Restore Edited asset"}).click();
  await expect(page.getByRole("cell",{name:"Edited asset",exact:true})).toBeVisible();
});


test("registry rejects combined overflow and preserves committed balances", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Skip for now", exact: true }).click();
  await navigate(page, "Assets & liabilities");
  const add = async (name: string, value: string) => {
    await page.getByRole("button", { name: "Add asset", exact: true }).click();
    const form = page.getByRole("form", { name: "Add asset" });
    await form.getByLabel("Asset name").fill(name);
    await form.getByLabel("Current value").fill(value);
    await form.getByRole("button", { name: "Add asset" }).click();
  };
  await add("Maximum supported balance", "90071992547409.91");
  await expect(page.getByRole("cell", { name: "Maximum supported balance", exact: true })).toBeVisible();
  await expect(page.getByRole("form", { name: "Add asset" })).toBeHidden();
  await add("Overflow balance", "0.01");
  await expect(page.getByRole("dialog").getByText(/combined household balances exceed/i)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("form", { name: "Add asset" })).toBeHidden();
  await expect(page.getByRole("cell", { name: "Overflow balance", exact: true })).toHaveCount(0);
  await page.reload();
  await navigate(page, "Assets & liabilities");
  await expect(page.getByRole("cell", { name: "Maximum supported balance", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Overflow balance", exact: true })).toHaveCount(0);
});
