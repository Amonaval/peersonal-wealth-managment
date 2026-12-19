import type { Profile } from "@wealth/domain";
import { expect, test } from "@playwright/test";
import { backupAt, exportFile, familySample, importJson, openCleanWorkspace, openFamily, restoreExcel, expectExcelRecords } from "./family-fixture";
import { navigate } from "./navigation";

test.use({timezoneId:"Asia/Kolkata",viewport:{width:390,height:844}});
test("SJ09 profile corrections, safe archive and restore preserve ownership and backup history",async({page,browser},info)=>{
 await openFamily(page);
 await navigate(page,"Home");
 const total=await page.getByTestId("net-worth").textContent();
 await navigate(page,"Ownership");
 const button=(name:string)=>page.getByRole("button",{name,exact:true});
 await expect(button("Archive Arjun Rao")).toHaveCount(0);
 for(const width of [360,390,1440]){
  await page.setViewportSize({width,height:900});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(process.env.QA02_SCREENSHOTS)await page.screenshot({path:process.env.QA02_SCREENSHOTS+"/sj09-"+width+".png",animations:"disabled"});
 }
 await page.setViewportSize({width:390,height:844});
 await button("Edit Meera Rao").click();
 const edit=page.getByRole("dialog",{name:"Edit profile"});
 await edit.getByLabel("Profile name").fill("   ");
 await edit.getByRole("button",{name:"Save changes"}).click();
 await expect(edit.getByRole("alert")).toContainText("Name required");
 await edit.getByLabel("Profile name").fill("Meera Corrected");
 await edit.getByRole("button",{name:"Save changes"}).click();
 await expect(page.getByText("Meera Corrected (spouse)",{exact:true})).toBeVisible();
 await button("Archive Meera Corrected").click();
 const archive=page.getByRole("dialog",{name:"Archive profile"});
 await archive.getByRole("button",{name:"Archive profile",exact:true}).click();
 await expect(archive.getByRole("alert")).toContainText("active ownership assignment");
 await expect(archive.getByRole("alert")).toContainText("investment account");
 await archive.getByRole("button",{name:"Cancel",exact:true}).click();
 await button("Archive Tara Rao").click();
 await archive.getByRole("button",{name:"Archive profile",exact:true}).click();
 await expect(archive.getByRole("alert")).toContainText("active ownership assignment");
 await archive.getByRole("button",{name:"Cancel",exact:true}).click();
 await page.getByLabel("Profile name",{exact:true}).fill("Temporary owner");
 await button("Add profile").click();
 await button("Edit Temporary owner").click();
 await edit.getByLabel("Profile name").fill("Corrected owner");
 await edit.getByLabel("Relationship").click();
 await page.getByRole("listbox").getByRole("option",{name:"Parent",exact:true}).click();
 await edit.getByRole("button",{name:"Save changes"}).click();
 await expect(page.getByText("Corrected owner (parent)",{exact:true})).toBeVisible();
 await button("Archive Corrected owner").click();
 await archive.getByRole("button",{name:"Cancel",exact:true}).click();
 await expect(button("Archive Corrected owner")).toBeVisible();
 await button("Archive Corrected owner").click();
 await archive.getByRole("button",{name:"Archive profile",exact:true}).click();
 await expect(button("Archive Corrected owner")).toHaveCount(0);
 await page.reload();
 await navigate(page,"Ownership");
 await button("Show archived profiles (1)").click();
 await expect(button("Restore Corrected owner")).toBeVisible();
 await navigate(page,"Investments");
 await expect(page.getByLabel("Owner",{exact:true}).locator("option",{hasText:"Corrected owner"})).toHaveCount(0);
 await expect(page.getByText("Meera MF folio · Synthetic AMC · Meera Corrected",{exact:true})).toBeVisible();
 await navigate(page,"Home");
 await expect(page.getByTestId("net-worth")).toHaveText(total??"");
 await page.getByRole("textbox",{name:"Economic ownership",exact:true}).click();
 await expect(page.getByRole("option",{name:"Corrected owner",exact:true})).toHaveCount(0);
 await page.keyboard.press("Escape");
 const json=info.outputPath("profiles.json"),xlsx=info.outputPath("profiles.xlsx");
 await exportFile(page,"Download backup",json);
 await exportFile(page,"Export to Excel",xlsx);
 const source=await backupAt(json);
 const original=(source.tables.profiles as Profile[]).find(p=>p.id==="meera");
 expect(original).toMatchObject({name:"Meera Corrected",relation:"spouse",id:"meera"});
 const archived=(source.tables.profiles as Profile[]).find(p=>p.name==="Corrected owner")!;
 expect(archived.deletedAt).toBeTruthy();
 for(const key of ["ownerships","snapshots","investmentAccounts"] as const){
  expect(source.tables[key]).toHaveLength(familySample.tables[key].length);
  expect(source.tables[key]).toEqual(expect.arrayContaining(familySample.tables[key]));
 }
 for(const format of ["JSON","Excel"]){
  const ctx=await browser.newContext({timezoneId:"Asia/Kolkata"});
  try{
   const clean=await ctx.newPage();await openCleanWorkspace(clean);
   if(format==="JSON")await importJson(clean,json);else await restoreExcel(clean,xlsx);
   const reexport=info.outputPath("profiles-"+format+".xlsx");
   await exportFile(clean,"Export to Excel",reexport);await expectExcelRecords(reexport,source);
   await navigate(clean,"Ownership");await clean.getByRole("button",{name:"Show archived profiles (1)"}).click();
   await clean.getByRole("button",{name:"Restore Corrected owner",exact:true}).click();
   await expect(clean.getByText("Corrected owner (parent)",{exact:true})).toBeVisible();
   const restored=info.outputPath("restored-"+format+".json");await exportFile(clean,"Download backup",restored);
   expect(((await backupAt(restored)).tables.profiles as Profile[]).find(p=>p.id===archived.id)).toMatchObject({deletedAt:null,name:"Corrected owner",version:archived.version+1});
  }finally{await ctx.close();}
 }
 await navigate(page,"Ownership");await page.context().setOffline(true);
 await button("Show archived profiles (1)").click();await button("Restore Corrected owner").click();
 await expect(page.getByText("Corrected owner (parent)",{exact:true})).toBeVisible();
 await page.context().setOffline(false);await page.reload();await navigate(page,"Ownership");
 await expect(button("Edit Corrected owner")).toBeVisible();
 await page.getByRole("button",{name:"Hide balances"}).click();
 await expect(button("Edit Corrected owner")).toHaveCount(0);
});
