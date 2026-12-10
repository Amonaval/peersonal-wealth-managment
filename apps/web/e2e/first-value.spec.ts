import { navigate } from "./navigation";
import { expect, test } from "@playwright/test";

test("focused welcome and isolated example; skipping persists", async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"Make sense of your money."})).toBeVisible();
  await expect(page.getByRole("heading",{name:"Wealth overview"})).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Assets & liabilities",exact:true})).toHaveCount(0);
  await page.getByRole("button",{name:"Explore an example"}).click();
  await expect(page.getByTestId("quick-net-worth")).toHaveText("₹1,20,000");
  await page.getByLabel("Outstanding loans (₹)").fill("200000");
  await expect(page.getByTestId("quick-net-worth")).toHaveText("-₹50,000");
  await page.getByRole("button",{name:"Try with my own money"}).click();
  await expect(page.getByTestId("quick-net-worth")).toHaveCount(0);
  await page.getByLabel("Bank savings (₹)").fill("0");
  await expect(page.getByTestId("quick-net-worth")).toHaveText("₹0");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.getByRole("button",{name:"Continue without saving"}).click();
  await expect(page.getByTestId("net-worth")).toHaveText("Not recorded");
  await page.reload();
  await expect(page.getByRole("heading",{name:"Wealth overview"})).toBeVisible();
  await page.getByRole("button",{name:"Quick setup",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Make sense of your money."})).toBeVisible();
});

test("personal starting balances persist without duplicating on reload",async({page})=>{
  await page.goto("/");
  await page.getByRole("button",{name:"Understand my money"}).click();
  await page.getByLabel("Bank savings (₹)").fill("50000");
  await page.getByLabel("Fixed deposits (₹)").fill("100000");
  await page.getByLabel("Outstanding loans (₹)").fill("30000");
  await expect(page.getByTestId("quick-net-worth")).toHaveText("₹1,20,000");
  await page.getByRole("button",{name:"Save my starting balances"}).click();
  await expect(page.getByRole("button",{name:"Confirm and save"})).toBeVisible();
  await expect(page.getByTestId("net-worth")).toHaveCount(0);
  await page.getByRole("button",{name:"Confirm and save"}).click();
  await expect(page.getByTestId("net-worth")).toHaveText("₹1,20,000");
  await page.reload();
  await expect(page.getByTestId("net-worth")).toHaveText("₹1,20,000");
  await expect(page.getByRole("heading",{name:"Make sense of your money."})).toHaveCount(0);
  await navigate(page,"Assets & liabilities");
  await expect(page.getByRole("cell",{name:"Bank savings",exact:true})).toHaveCount(1);
  await expect(page.getByRole("row").filter({has:page.getByRole("cell",{name:"Fixed deposits",exact:true})})).toHaveCount(1);
  await expect(page.getByRole("cell",{name:"Outstanding loans",exact:true})).toHaveCount(1);
});
