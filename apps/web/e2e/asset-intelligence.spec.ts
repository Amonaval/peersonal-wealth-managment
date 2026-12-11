import { expect,test } from "@playwright/test";
test("asset intelligence opens scenario tabs without changing actual wealth",async({page})=>{
 await page.goto("/");
 await page.getByRole("button",{name:"Skip for now",exact:true}).click();
 const before=await page.getByTestId("net-worth").textContent();
 await page.getByRole("button",{name:"Asset intelligence",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Financial lens"})).toBeVisible();
 await expect(page.getByRole("img",{name:"Property decision terminal wealth"})).toBeVisible();
 await page.getByRole("tab",{name:"Prepayment"}).click();
 await expect(page.getByRole("heading",{name:"Equal-budget comparison"})).toBeVisible();
 await page.getByRole("tab",{name:"Gold & silver"}).click();
 await expect(page.getByRole("heading",{name:"Estimated terminal proceeds"})).toBeVisible();
 await page.getByRole("tab",{name:"Fixed income"}).click();
 await expect(page.getByRole("heading",{name:"After-tax projection"})).toBeVisible();
 await page.getByRole("button",{name:"Overview",exact:true}).click();
 await expect(page.getByTestId("net-worth")).toHaveText(before??"");
 await page.getByRole("button",{name:"Hide balances"}).click();
 await expect(page.getByRole("button",{name:"Asset intelligence",exact:true})).toBeDisabled();
});
