import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { navigate } from "./navigation";
import { expect, test } from "@playwright/test";

test("focused welcome and optional personal preview; skipping persists", async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"Make sense of your money."})).toBeVisible();
  await expect(page.getByRole("heading",{name:"Wealth overview"})).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Assets & liabilities",exact:true})).toHaveCount(0);
  await page.getByRole("button",{name:"Understand my money"}).click();
  await expect(page.getByTestId("quick-net-worth")).toHaveCount(0);
  await page.getByLabel("Outstanding loans (₹)").fill("50000");
  await expect(page.getByTestId("quick-net-worth")).toHaveText("-₹50,000");
  await page.getByLabel("Outstanding loans (₹)").clear();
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

test("welcome explains value with isolated example and direct question entry", async ({page},info)=>{
  for(const width of [360,1440]){
    await page.setViewportSize({width,height:width===360?800:960});
    await page.goto("/");
    const example=page.getByRole("region",{name:"Illustrative financial overview"});
    await expect(example.getByText("Example only")).toBeVisible();
    await expect(example.getByTestId("welcome-example-net-worth")).toHaveText("₹1,20,000");
    await expect(example.getByText("₹1,50,000",{exact:true})).toBeVisible();
    await expect(example.getByText("₹30,000",{exact:true})).toBeVisible();
    await expect(page.getByText(/keep a backup before clearing browser data/i)).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    const primary=page.getByRole("button",{name:"Understand my money",exact:true});
    const bounds=await primary.boundingBox();
    expect(bounds?.height??0).toBeGreaterThanOrEqual(44);
    if(width===360)expect((bounds?.y??Infinity)+(bounds?.height??0)).toBeLessThanOrEqual(800);
    const dir=process.env.QA02_SCREENSHOTS;
    if(dir){await mkdir(dir,{recursive:true});await page.screenshot({path:join(dir,`grow01a-welcome-${width}.png`),animations:"disabled",fullPage:true});}
    await info.attach(`welcome-${width}`,{body:await page.screenshot({animations:"disabled",fullPage:true}),contentType:"image/png"});
  }
  await page.getByRole("button",{name:"Understand my money",exact:true}).click();
  await expect(page.getByRole("region",{name:"Illustrative financial overview"})).toHaveCount(0);
  await expect(page.getByTestId("quick-net-worth")).toHaveCount(0);
  await page.getByRole("button",{name:"Back",exact:true}).click();
  await expect(page.getByRole("region",{name:"Illustrative financial overview"})).toBeVisible();
  await page.getByRole("button",{name:"Explore a money question",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Explore your possibilities"})).toBeVisible();
  await expect(page.getByRole("button",{name:"Explore my deposit"})).toBeVisible();
  await navigate(page,"Overview");
  await expect(page.getByTestId("net-worth")).toHaveText("Not recorded");
  await page.reload();
  await expect(page.getByTestId("net-worth")).toHaveText("Not recorded");
});
