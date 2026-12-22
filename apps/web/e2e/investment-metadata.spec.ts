import { expect, test } from "@playwright/test";
import type { InvestmentAccount, Instrument } from "@wealth/domain";
import { backupAt, exportFile, familySample, importJson, openCleanWorkspace, openFamily, restoreExcel, expectExcelRecords } from "./family-fixture";
import { navigate, optedInTools } from "./navigation";

test.use({timezoneId:"Asia/Kolkata",viewport:{width:390,height:844}});

test.beforeEach(async({page})=>{await optedInTools(page);});

test("SJ10 investment metadata maintenance protects ledger and linked wealth, archives unused IDs and restores backups",async({page,browser},info)=>{
 await openFamily(page);
 await navigate(page,"Home");
 const net=await page.getByTestId("net-worth").textContent();
 await navigate(page,"Portfolio intelligence");
 // Compare all numeric and dated position cells before and after display correction.
 const position=page.getByRole("table").filter({has:page.getByRole("columnheader",{name:"Market value",exact:true})});
 const beforeRow=position.getByRole("row").filter({hasText:"Arjun demat / Demo equity"});
 await expect(beforeRow).toBeVisible();
 const before=(await beforeRow.getByRole("cell").allTextContents()).slice(1);
 expect(before.length).toBeGreaterThan(4);
 await navigate(page,"Investments");
 const button=(name:string)=>page.getByRole("button",{name,exact:true});
 const edit=(type:string)=>page.getByRole("dialog",{name:"Edit "+type});
 const archive=(type:string)=>page.getByRole("dialog",{name:"Archive "+type});
 for(const width of [360,390,1440]){
  await page.setViewportSize({width,height:900});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(process.env.QA02_SCREENSHOTS)await page.screenshot({path:process.env.QA02_SCREENSHOTS+"/sj10-"+width+".png",animations:"disabled"});
 }
 await page.setViewportSize({width:390,height:844});
 await button("Edit account Arjun demat").click();
 await expect(edit("account").getByRole("combobox",{name:"Owner",exact:true})).toBeDisabled();
 await expect(edit("account").getByRole("combobox",{name:"Account type",exact:true})).toBeDisabled();
 await edit("account").getByLabel("Account name").fill("Arjun corrected");
 await edit("account").getByLabel("Provider").fill("Corrected broker");
 await edit("account").getByRole("button",{name:"Save changes"}).click();
 await expect(page.getByText("Arjun corrected · Corrected broker · Arjun Rao",{exact:true})).toBeVisible();
 await button("Edit instrument Demo equity").click();
 await expect(edit("instrument").getByLabel("Symbol or unique key")).toBeDisabled();
 await expect(edit("instrument").getByLabel("ISIN (optional)")).toBeDisabled();
 await expect(edit("instrument").getByRole("combobox",{name:"Instrument type",exact:true})).toBeDisabled();
 await edit("instrument").getByLabel("Instrument name").fill("Equity corrected");
 await edit("instrument").getByRole("button",{name:"Save changes"}).click();
 await expect(page.getByText("Equity corrected · DEMO-EQ",{exact:true})).toBeVisible();
 for(const [type,name] of [["account","Arjun corrected"],["instrument","Equity corrected"]]){
  await button("Archive "+type+" "+name).click();
  await archive(type).getByRole("button",{name:"Archive "+type,exact:true}).click();
  await expect(archive(type).getByRole("alert")).toContainText("financial history");
  await archive(type).getByRole("button",{name:"Cancel",exact:true}).click();
 }
 await page.getByLabel("Account name",{exact:true}).fill("Unused account");
 await page.getByLabel("Provider",{exact:true}).fill("Synthetic");
 await button("Add account").click();
 await expect(button("Edit account Unused account")).toBeVisible();
 await button("Edit account Unused account").click();
 await edit("account").getByLabel("Account name").fill("Unused corrected");
 await edit("account").getByRole("combobox",{name:"Owner",exact:true}).selectOption({label:"Meera Rao"});
 await edit("account").getByRole("combobox",{name:"Account type",exact:true}).selectOption("mutual_fund");
 await edit("account").getByRole("button",{name:"Save changes"}).click();
 await expect(page.getByText("Unused corrected · Synthetic · Meera Rao",{exact:true})).toBeVisible();
 await page.getByLabel("Instrument name",{exact:true}).fill("Unused instrument");
 await page.getByLabel("Symbol or unique key").fill("UNUSED");
 await button("Add instrument").click();
 await button("Edit instrument Unused instrument").click();
 await edit("instrument").getByLabel("ISIN (optional)").fill("BAD");
 await edit("instrument").getByRole("button",{name:"Save changes"}).click();
 await expect(edit("instrument").getByRole("alert")).toContainText("ISIN");
 await edit("instrument").getByLabel("ISIN (optional)").fill("");
 await edit("instrument").getByLabel("Symbol or unique key").fill("DEMO-EQ");
 await edit("instrument").getByRole("button",{name:"Save changes"}).click();
 await expect(edit("instrument").getByRole("alert")).toContainText("already registered");
 await edit("instrument").getByLabel("Symbol or unique key").fill("CORRECTED");
 await edit("instrument").getByLabel("Instrument name").fill("Unused security");
 await edit("instrument").getByRole("combobox",{name:"Instrument type",exact:true}).selectOption("mutual_fund");
 await edit("instrument").getByRole("button",{name:"Save changes"}).click();
 await expect(page.getByText("Unused security · CORRECTED",{exact:true})).toBeVisible();
 for(const [type,name] of [["account","Unused corrected"],["instrument","Unused security"]]){
  await button("Archive "+type+" "+name).click();
  await archive(type).getByRole("button",{name:"Cancel",exact:true}).click();
  await expect(button("Archive "+type+" "+name)).toBeVisible();
  await button("Archive "+type+" "+name).click();
  await archive(type).getByRole("button",{name:"Archive "+type,exact:true}).click();
  await expect(button("Archive "+type+" "+name)).toHaveCount(0);
 }
 await page.reload();await navigate(page,"Investments");
 await expect(page.getByLabel("Ledger account").locator("option",{hasText:"Unused corrected"})).toHaveCount(0);
 await expect(page.getByLabel("Ledger instrument").locator("option",{hasText:"Unused security"})).toHaveCount(0);
 await button("Show archived accounts (1)").click();await button("Show archived instruments (1)").click();
 await expect(button("Restore account Unused corrected")).toBeVisible();await expect(button("Restore instrument Unused security")).toBeVisible();
 await navigate(page,"Portfolio intelligence");
 await expect(page.getByLabel("Portfolio account").locator("option",{hasText:"Unused corrected"})).toHaveCount(0);
 await expect(page.getByLabel("Portfolio instrument").locator("option",{hasText:"Unused security"})).toHaveCount(0);
 const afterRow=position.getByRole("row").filter({hasText:"Arjun corrected / Equity corrected"});
 await expect(afterRow).toBeVisible();
 const after=(await afterRow.getByRole("cell").allTextContents()).slice(1);
 expect(after).toEqual(before);
 await navigate(page,"Home");await expect(page.getByTestId("net-worth")).toHaveText(net??"");
 const json=info.outputPath("metadata.json"),xlsx=info.outputPath("metadata.xlsx");
 await exportFile(page,"Download backup",json);await exportFile(page,"Export to Excel",xlsx);
 const source=await backupAt(json);
 const accounts=source.tables.investmentAccounts as InvestmentAccount[],instruments=source.tables.instruments as Instrument[];
 expect(accounts.find(x=>x.id==="arjun-demat")).toMatchObject({name:"Arjun corrected",provider:"Corrected broker",profileId:"arjun",kind:"demat"});
 expect(instruments.find(x=>x.id==="DEMO-EQ")).toMatchObject({name:"Equity corrected",key:"DEMO-EQ",kind:"equity"});
 const unusedAccount=accounts.find(x=>x.name==="Unused corrected")!,unusedInstrument=instruments.find(x=>x.name==="Unused security")!;
 expect(unusedAccount.deletedAt).toBeTruthy();expect(unusedInstrument.deletedAt).toBeTruthy();
 for(const key of ["investmentEvents","investmentPrices","holdingObservations","portfolioLinks","ownerships","snapshots"] as const){
  expect(source.tables[key]).toHaveLength(familySample.tables[key].length);
  expect(source.tables[key]).toEqual(expect.arrayContaining(familySample.tables[key]));
 }
 for(const format of ["JSON","Excel"]){
  const ctx=await browser.newContext({timezoneId:"Asia/Kolkata"});
  try{
   const clean=await ctx.newPage();await openCleanWorkspace(clean);
   if(format==="JSON")await importJson(clean,json);else await restoreExcel(clean,xlsx);
   const reexport=info.outputPath("metadata-"+format+".xlsx");await exportFile(clean,"Export to Excel",reexport);await expectExcelRecords(reexport,source);
   await navigate(clean,"Investments");await clean.getByRole("button",{name:"Show archived accounts (1)",exact:true}).click();await clean.getByRole("button",{name:"Show archived instruments (1)",exact:true}).click();
   await clean.getByRole("button",{name:"Restore account Unused corrected",exact:true}).click();await clean.getByRole("button",{name:"Restore instrument Unused security",exact:true}).click();
   const restored=info.outputPath("restored-"+format+".json");await exportFile(clean,"Download backup",restored);
   const back=await backupAt(restored);
   expect((back.tables.investmentAccounts as InvestmentAccount[]).find(x=>x.id===unusedAccount.id)).toMatchObject({deletedAt:null,name:unusedAccount.name,version:unusedAccount.version+1});
   expect((back.tables.instruments as Instrument[]).find(x=>x.id===unusedInstrument.id)).toMatchObject({deletedAt:null,key:unusedInstrument.key,version:unusedInstrument.version+1});
  }finally{await ctx.close();}
 }
 await navigate(page,"Investments");await page.context().setOffline(true);
 await button("Show archived accounts (1)").click();await button("Restore account Unused corrected").click();
 await button("Show archived instruments (1)").click();await button("Restore instrument Unused security").click();
 await expect(button("Edit account Unused corrected")).toBeVisible();await expect(button("Edit instrument Unused security")).toBeVisible();
 await page.context().setOffline(false);await page.reload();await navigate(page,"Investments");
 await expect(button("Edit instrument Unused security")).toBeVisible();
 await page.getByRole("button",{name:"Hide balances"}).click();await expect(button("Edit instrument Unused security")).toHaveCount(0);
});
