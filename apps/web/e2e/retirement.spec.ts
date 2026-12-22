import { navigate, openGroup, optedInTools } from "./navigation";
import { expect,test } from "@playwright/test";
test.beforeEach(async({page})=>{await optedInTools(page);});

test("retirement scenarios run, compare and remain read-only",async({page})=>{
 await page.goto("/");
 await page.getByRole("button",{name:"Skip for now",exact:true}).click();
 const netWorth=page.getByTestId("net-worth");await expect(netWorth).toBeVisible();
 const before=await netWorth.textContent();
 await navigate(page,"Retirement & FIRE");
 await expect(page.getByText("Live scenario summary",{exact:true})).toBeVisible();
 await expect(page.getByRole("heading",{name:"5. Retirement readiness — deterministic plan"})).toBeVisible();
 await page.getByRole("button",{name:"Pin current scenario"}).click();
 await expect(page.getByRole("img",{name:"Pinned versus current real retirement corpus"})).toBeVisible();
 await page.getByRole("button",{name:"Find earliest funded final-stage age"}).click();
 await page.getByRole("button",{name:"Run simulation",exact:true}).click();
 await expect(page.getByRole("img",{name:"Monte Carlo real corpus percentiles"})).toBeVisible();
 await page.getByRole("tab",{name:"Retirement instruments"}).click();
 await expect(page.getByRole("img",{name:"Retirement instrument accumulation"})).toBeVisible();
 await navigate(page,"Overview");
 await expect(netWorth).toHaveText(before??"");
 await page.getByRole("button",{name:"Hide balances"}).click();
 await openGroup(page,"Explore");
 await expect(page.getByRole("button",{name:"Retirement & FIRE",exact:true})).toBeDisabled();
});
