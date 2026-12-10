import { expect,test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { navigate } from "./navigation";

test("direct desktop menu and hierarchical chart exploration reconcile",async({page})=>{
  await page.setViewportSize({width:1440,height:960});
  await page.goto("/");
  await page.getByRole("button",{name:"Skip for now"}).click();
  const nav=page.getByRole("navigation",{name:"Primary navigation"});
  await expect(nav.locator("[data-primary]")).toHaveCount(4);
  await nav.getByTestId("direct-registry").click();
  await expect(page.getByRole("heading",{name:"Assets & liabilities",exact:true})).toBeVisible();
  await expect(nav.getByTestId("direct-registry")).toHaveAttribute("aria-current","page");
  for(const [name,key,value] of [["Parent property","real_estate","200000"],["Home","real_estate.residential","600000"],["Land parcel","real_estate.land","100000"]]){
    await page.getByRole("button",{name:"Add asset",exact:true}).click();
    const form=page.getByRole("form",{name:"Add asset"});
    await form.getByLabel("Asset name").fill(name!);
    await form.getByLabel("Asset class").selectOption(key!);
    await form.getByLabel("Current value").fill(value!);
    await form.getByRole("button",{name:"Add asset"}).click();
    await expect(page.getByRole("cell",{name:name!,exact:true})).toBeVisible();
  }
  await navigate(page,"Home");
  await expect(page.getByTestId("net-worth")).toHaveText("₹9,00,000");
  const donut=page.getByRole("img",{name:"Asset allocation by recorded value",exact:true}).locator("canvas").first();
  await expect(donut).toBeVisible();
  const bounds=await donut.boundingBox();
  if(!bounds)throw new Error("Donut canvas unavailable");
  await donut.click({position:{x:bounds.width/2+Math.min(bounds.width,bounds.height)*.24,y:bounds.height/2-Math.min(bounds.width,bounds.height)*.23}});
  await expect(page.getByRole("button",{name:"Back one asset level"})).toBeVisible();
  await expect(page.getByTestId("allocation-total")).toHaveText("₹9,00,000");
  await expect(page.getByText(/Parent property:.*₹2,00,000/)).toBeVisible();
  await page.getByText("Bars",{exact:true}).click();
  await page.getByRole("button",{name:/Residential.*₹6,00,000/}).press("Enter");
  await expect(page.getByTestId("allocation-total")).toHaveText("₹6,00,000");
  await expect(page.getByText(/Home:.*₹6,00,000/)).toBeVisible();
  await page.getByRole("button",{name:"Back one asset level"}).click();
  await expect(page.getByTestId("allocation-total")).toHaveText("₹9,00,000");
  await page.getByRole("button",{name:"All assets",exact:true}).click();
  await page.getByText("Treemap",{exact:true}).click();
  await expect(page.getByRole("img",{name:"Asset allocation by recorded value — Treemap"}).locator("canvas").first()).toBeVisible();
  await page.getByRole("button",{name:/Real estate.*₹9,00,000/}).click();
  await expect(page.getByText(/Parent property:.*₹2,00,000/)).toBeVisible();
  const screenshots=process.env.QA02_SCREENSHOTS;
  if(screenshots){
    await mkdir(screenshots,{recursive:true});
    await page.screenshot({path:join(screenshots,"wealth-treemap-desktop.png"),animations:"disabled",fullPage:true});
  }
  await page.setViewportSize({width:390,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(screenshots)await page.screenshot({path:join(screenshots,"wealth-treemap-mobile.png"),animations:"disabled",fullPage:true});
  await page.getByRole("button",{name:"Hide balances"}).click();
  await expect(page.getByTestId("allocation-total")).toHaveCount(0);
  await expect(page.locator("canvas")).toHaveCount(0);
  await page.getByRole("button",{name:"Open all pages"}).click();
  const menu=page.getByRole("navigation",{name:"All pages navigation"});
  await expect(menu.getByTestId("direct-financial_planning")).toBeDisabled();
  await expect(menu.getByTestId("direct-settings")).toBeEnabled();
  await menu.getByTestId("direct-settings").click();
  await expect(page.getByRole("dialog",{name:"All pages"})).toBeHidden();
  await expect(page.getByRole("heading",{name:"Settings",exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Show balances"}).click();
  await page.getByRole("button",{name:"Open all pages"}).click();
  await menu.getByTestId("direct-financial_planning").click();
  await expect(page.getByRole("heading",{name:"Financial planning",exact:true})).toBeVisible();
  await expect(page.getByRole("dialog",{name:"All pages"})).toBeHidden();
});
