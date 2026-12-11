import { expect,test } from "@playwright/test";
import { backupAt,exportFile,openFamily,openCleanWorkspace } from "./family-fixture";
import { navigate } from "./navigation";
test.use({timezoneId:"Asia/Kolkata",viewport:{width:1440,height:960}});
test("encrypted family backup unlock rejection, cancel, clean restore and all-table round trip",async({page,browser},info)=>{
 const secret="synthetic family backup passphrase";
 await openFamily(page);
 const originalPath=info.outputPath("original.json"),encryptedPath=info.outputPath("family.swadhan");
 await exportFile(page,"Download backup",originalPath);
 await page.getByRole("button",{name:"Download encrypted backup",exact:true}).click();
 const protect=page.getByRole("dialog",{name:"Protect your backup"});
 await protect.getByLabel("Backup passphrase",{exact:true}).fill(secret);
 await protect.getByLabel("Repeat passphrase",{exact:true}).fill(secret);
 const download=page.waitForEvent("download");
 await protect.getByRole("button",{name:"Encrypt and download"}).click();
 await (await download).saveAs(encryptedPath);
 await expect(protect).toBeHidden();
 const context=await browser.newContext({timezoneId:"Asia/Kolkata",viewport:{width:1440,height:960}});
 try{
  const clean=await context.newPage();await openCleanWorkspace(clean);await navigate(clean,"Backup & export");
  const unlock=clean.getByRole("dialog",{name:"Unlock encrypted backup"});
  async function choose(){await clean.locator('input[accept=".swadhan"]').setInputFiles(encryptedPath);}
  await choose();
  await unlock.getByLabel("Backup passphrase",{exact:true}).fill("wrong passphrase");
  await unlock.getByRole("button",{name:"Unlock and review"}).click();
  await expect(unlock.getByRole("alert")).toContainText("incorrect passphrase or damaged");
  await unlock.getByLabel("Backup passphrase",{exact:true}).fill(secret);
  clean.once("dialog",d=>d.dismiss());
  await unlock.getByRole("button",{name:"Unlock and review"}).click();
  await expect(unlock).toBeHidden();
  await navigate(clean,"Home");
  await expect(clean.getByTestId("net-worth")).toHaveText("Not recorded");
  await navigate(clean,"Backup & export");await choose();
  await unlock.getByLabel("Backup passphrase",{exact:true}).fill(secret);
  clean.once("dialog",d=>d.accept());
  await unlock.getByRole("button",{name:"Unlock and review"}).click();
  await expect(clean.getByRole("status").filter({hasText:/Restored \d+ records from encrypted backup/})).toBeVisible();
  await clean.reload();await expect(clean.getByTestId("net-worth")).toHaveText("₹1,21,07,131");
  const restoredPath=info.outputPath("restored.json");
  await exportFile(clean,"Download backup",restoredPath);
  const original=await backupAt(originalPath),restored=await backupAt(restoredPath);
  expect(restored.tables).toEqual(original.tables);
  expect(restored.checksum).toBe(original.checksum);
 }finally{await context.close();}
});
