import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { navigate, openGroup } from "./navigation";

test("modest household sees one coherent picture and four destinations",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto("/");
  await page.getByRole("button",{name:"Understand my money"}).click();
  await page.getByLabel("Bank savings (₹)").fill("50000");
  await page.getByLabel("Fixed deposits (₹)").fill("100000");
  await page.getByLabel("Outstanding loans (₹)").fill("30000");
  await page.getByRole("button",{name:"Save my starting balances"}).click();
  await page.getByRole("button",{name:"Confirm and save"}).click();
  const summary=page.getByRole("region",{name:"Financial summary"});
  await expect(summary.getByTestId("net-worth")).toHaveText("₹1,20,000");
  await expect(summary.getByText("₹1,50,000",{exact:true})).toBeVisible();
  await expect(summary.getByText("₹30,000",{exact:true})).toBeVisible();
  await expect(summary.getByText("₹50,000",{exact:true})).toBeVisible();
  const nav=page.getByRole("navigation",{name:"Primary navigation"});
  await expect(nav.locator("[data-primary]")).toHaveCount(4);
  await expect(nav.getByRole("button",{name:"Home"})).toHaveAttribute("aria-current","page");
  await expect(page.getByRole("img",{name:"Recorded net worth over time"})).toHaveCount(0);
  await expect(page.getByRole("heading",{name:"Money this month"})).toHaveCount(0);
  await expect(page.getByRole("img",{name:"Asset allocation by recorded value"}).locator("canvas").first()).toBeVisible();
  const screenshots=process.env.QA02_SCREENSHOTS;
  if(screenshots){await mkdir(screenshots,{recursive:true});await page.screenshot({path:join(screenshots,"consumer-home-modest-mobile.png"),animations:"disabled",fullPage:true});}
  await page.getByRole("button",{name:/Fixed deposits.*₹1,00,000/}).click();
  await expect(page.getByText(/Fixed deposits:.*₹1,00,000/)).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await openGroup(page,"My Money");
  await expect(page.getByRole("button",{name:"Assets & liabilities",exact:true})).toBeVisible();
  await navigate(page,"Investments");
  await expect(page.getByRole("heading",{name:"Investment accounts"})).toBeVisible();
  await expect(nav.getByRole("button",{name:"My Money"})).toHaveAttribute("aria-current","page");
  await page.getByRole("button",{name:"Back to My Money"}).click();
  await expect(page.getByRole("heading",{name:"My Money",exact:true})).toBeVisible();
  await navigate(page,"Overview");
  await page.getByRole("button",{name:"Hide balances"}).click();
  await expect(page.getByTestId("net-worth")).toHaveText("••••");
  await expect(page.getByText("₹1,50,000",{exact:true})).toHaveCount(0);
  await expect(page.locator("canvas")).toHaveCount(0);
  await openGroup(page,"Explore");
  await expect(page.getByRole("button",{name:"Portfolio intelligence"})).toBeDisabled();
  await navigate(page,"Overview");
  await page.getByRole("button",{name:"Show balances"}).click();
  await expect(page.getByTestId("net-worth")).toHaveText("₹1,20,000");
});

test("an empty home shows missing data rather than an invented zero",async({page})=>{
  await page.goto("/");
  await page.getByRole("button",{name:"Skip for now"}).click();
  await expect(page.getByTestId("net-worth")).toHaveText("Not recorded");
  await expect(page.getByRole("button",{name:"Quick setup"})).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.getByRole("heading",{name:"Your wealth journey"})).toHaveCount(0);
});

test("loan-only and explicit zero are valid recorded balances",async({page})=>{
  await page.goto("/");
  await page.getByRole("button",{name:"Understand my money"}).click();
  await page.getByLabel("Outstanding loans (₹)").fill("25000");
  await page.getByRole("button",{name:"Save my starting balances"}).click();
  await page.getByRole("button",{name:"Confirm and save"}).click();
  await expect(page.getByTestId("net-worth")).toHaveText("-₹25,000");
  await expect(page.getByRole("img",{name:"Asset allocation by recorded value"})).toHaveCount(0);
  await navigate(page,"Assets & liabilities");
  await page.getByRole("button",{name:"Add asset",exact:true}).click();
  const form=page.getByRole("form",{name:"Add asset"});
  await form.getByLabel("Asset name").fill("Empty savings");
  await form.getByLabel("Asset class").selectOption("cash");
  await form.getByLabel("Current value").fill("0");
  await form.getByRole("button",{name:"Add asset"}).click();
  await expect(page.getByRole("cell",{name:"Empty savings",exact:true})).toBeVisible();
  await navigate(page,"Overview");
  await expect(page.getByRole("region",{name:"Financial summary"}).getByText("₹0",{exact:true})).toHaveCount(2);
  await expect(page.getByTestId("net-worth")).toHaveText("-₹25,000");
});
