import { expect,test } from "@playwright/test";
import { navigate } from "./navigation";

test("production preview security policy and local financial journey",async({page,context})=>{
  const foreign:string[]=[];
  const violations:string[]=[];
  const errors:string[]=[];
  const origin="http://localhost:4173";
  page.on("request",r=>{const u=new URL(r.url());if(["http:","https:"].includes(u.protocol)&&u.origin!==origin)foreign.push(r.url());});
  page.on("pageerror",e=>errors.push(e.message));
  await page.exposeFunction("recordPolicyViolation",(directive:string)=>violations.push(directive));
  await page.addInitScript(()=>document.addEventListener("securitypolicyviolation",e=>{
    void (window as unknown as {recordPolicyViolation:(value:string)=>Promise<void>}).recordPolicyViolation(e.violatedDirective);
  }));
  const response=await page.goto("/");
  expect(response?.headers()["content-security-policy"]).toContain("connect-src 'self'");
  expect(response?.headers()["x-content-type-options"]).toBe("nosniff");
  expect(response?.headers()["x-frame-options"]).toBe("DENY");
  await page.getByRole("button",{name:"Understand my money"}).click();
  await page.getByLabel("Bank savings (₹)").fill("12345");
  await page.getByRole("button",{name:"Save my starting balances"}).click();
  await page.getByRole("button",{name:"Confirm and save"}).click();
  await expect(page.getByTestId("net-worth")).toHaveText("₹12,345");
  await page.getByRole("button",{name:"Open monthly wealth book",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Monthly Wealth Book"})).toBeVisible();
  await navigate(page,"Guide & What's new");
  await expect(page.getByTestId("release-identity")).toBeVisible();
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>undefined));
  await page.reload();
  await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId("net-worth")).toHaveText("₹12,345");
  await navigate(page,"Guide & What's new");
  await expect(page.getByTestId("release-identity")).toBeVisible();
  expect(foreign).toEqual([]);
  expect(violations).toEqual([]);
  expect(errors).toEqual([]);
});
