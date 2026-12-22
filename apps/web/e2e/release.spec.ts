import { expect,test } from "@playwright/test";
import { once } from "node:events";
import { createServer, get } from "node:http";
import type { AddressInfo } from "node:net";
import { readFile } from "node:fs/promises";
import { exportFile, familySamplePath, importJson } from "./family-fixture";
import { navigate, optedInTools } from "./navigation";

const hosting=JSON.parse(await readFile("vercel.json","utf8")) as {headers:{source:string;headers:{key:string;value:string}[]}[]};

test.beforeEach(async({page})=>{await optedInTools(page);});

test("production preview security policy and local financial journey",async({page,context})=>{
  const foreign:string[]=[];
  const violations:string[]=[];
  const errors:string[]=[];
  const origin="http://localhost:4173";
  page.on("request",r=>{const u=new URL(r.url());if(["http:","https:"].includes(u.protocol)&&u.origin!==origin)foreign.push(r.url());});
  page.on("pageerror",e=>errors.push(e.message));
  await page.exposeFunction("recordPolicyViolation",(directive:string)=>violations.push(directive));
  await page.addInitScript(()=>document.addEventListener("securitypolicyviolation",e=>{
    void (window as unknown as {recordPolicyViolation:(value:string)=>Promise<void>}).recordPolicyViolation([e.violatedDirective,e.blockedURI,e.sourceFile,e.lineNumber,e.columnNumber].join(" "));
  }));
  const response=await page.goto("/");
  for(const header of hosting.headers[0]!.headers)expect(response?.headers()[header.key.toLowerCase()]).toBe(header.value);
  for(const rule of hosting.headers.slice(1)){
    const asset=await context.request.head(rule.source+"?verify=preview");
    expect(asset.ok()).toBe(true);
    for(const header of [...hosting.headers[0]!.headers,...rule.headers])expect(asset.headers()[header.key.toLowerCase()]).toBe(header.value);
  }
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
  await context.setOffline(false);
  await importJson(page,familySamplePath);
  await navigate(page,"Financial planning");
  await expect(page.getByRole("img",{name:"Monthly actual income expenses and cash surplus"}).locator("canvas")).toBeVisible();
  await navigate(page,"Portfolio intelligence");
  await expect(page.getByRole("heading",{name:"Position analytics"})).toBeVisible();
  await exportFile(page,"Export to Excel",test.info().outputPath("csp-family.xlsx"));
  expect(foreign).toEqual([]);
  expect(violations).toEqual([]);
  expect(errors).toEqual([]);
});

test("the production worker waits through Later and both update cancellations",async({page,baseURL})=>{
  const upstream=new URL(baseURL!);
  const worker=await readFile("apps/web/dist/sw.js","utf8");
  let secondWorker=false;
  const server=createServer((request,response)=>{
    if(request.url==="/sw.js"){
      response.writeHead(200,{"Content-Type":"application/javascript","Cache-Control":"no-store"});
      response.end(secondWorker ? worker+"\n/* Playwright second worker revision */\n" : worker);
      return;
    }
    get(upstream,{path:request.url??"/"},asset=>{
      response.writeHead(asset.statusCode??502,asset.headers);
      asset.pipe(response);
    }).on("error",()=>{response.writeHead(502);response.end();});
  });
  server.listen(0,"127.0.0.1");
  await once(server,"listening");
  try{
    await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`);
    await page.getByRole("button",{name:"Understand my money"}).click();
    await page.getByLabel("Bank savings (₹)").fill("12345");
    await page.getByRole("button",{name:"Save my starting balances"}).click();
    await page.getByRole("button",{name:"Confirm and save"}).click();
    await expect(page.getByTestId("net-worth")).toHaveText("₹12,345");
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>undefined));
    await page.reload();
    await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
    secondWorker=true;
    await page.evaluate(async()=>{await (await navigator.serviceWorker.ready).update();});
    const update=page.getByRole("button",{name:"Reload to update"});
    const waiting=()=>page.evaluate(async()=> (await navigator.serviceWorker.ready).waiting?.state);
    await expect(update).toBeVisible();
    await page.getByRole("button",{name:"Later",exact:true}).click();
    await expect(update).toBeHidden();
    expect(await waiting()).toBe("installed");
    await page.reload();
    await expect(update).toBeVisible();
    const ordinaryCancel=page.waitForEvent("dialog");
    const ordinaryAttempt=update.click();
    const ordinaryPrompt=await ordinaryCancel;
    expect(ordinaryPrompt.message()).toContain("Reload Swadhan");
    await ordinaryPrompt.dismiss();
    await ordinaryAttempt;
    expect(await waiting()).toBe("installed");
    await page.getByRole("button",{name:"Open monthly wealth book",exact:true}).click();
    await page.getByText("Accounts",{exact:true}).click();
    await page.getByRole("button",{name:/^\d{4}-\d{2} Bank savings, editable$/}).press("F2");
    const draft=page.getByRole("textbox",{name:/^Edit \d{4}-\d{2} Bank savings$/});
    await draft.fill("54321");
    await draft.press("Enter");
    const discard=page.waitForEvent("dialog");
    const attempt=update.click();
    const dialog=await discard;
    expect(dialog.message()).toContain("Discard unsaved sheet changes");
    await dialog.dismiss();
    await attempt;
    expect(await waiting()).toBe("installed");
    await expect(page.getByText("1 unsaved cells",{exact:true})).toBeVisible();
    await page.getByRole("button",{name:"Discard",exact:true}).click();
    const confirmation=page.waitForEvent("dialog");
    const reload=page.waitForEvent("load");
    const activate=update.click();
    const confirm=await confirmation;
    expect(confirm.message()).toContain("Reload Swadhan");
    await confirm.accept();
    await Promise.all([activate,reload]);
    await expect(page.getByTestId("net-worth")).toHaveText("₹12,345");
    expect(await waiting()).toBeUndefined();
  }finally{
    await page.close();
    server.closeAllConnections();
    await new Promise<void>((resolve,reject)=>server.close(error=>error?reject(error):resolve()));
  }
});
