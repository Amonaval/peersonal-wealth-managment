import { expect,it } from "vitest";
import { WealthDb,seedDefaults,createRepos } from "@wealth/data";
import { paise } from "@wealth/domain";
import ExcelJS from "exceljs";
import JSZip from "jszip";
import { previewExcelImport, previewCsvImport, applyImport, toCsv, createBackup, inspectBackup } from "./index";
import { normalizeSpreadsheetPart } from "./workbook";
import { sha256Hex,stableStringify } from "./hash";
const ns="http://schemas.openxmlformats.org/spreadsheetml/2006/main";
it("accepts namespace-prefixed workbook, worksheet, styles and shared strings",async()=>{
 const db=new WealthDb("qa01-prefix");await db.open();await seedDefaults(db);
 try{
  const wb=new ExcelJS.Workbook();wb.addWorksheet("README").addRow(["templateVersion",1]);
  const ws=wb.addWorksheet("Assets");ws.addRow(["name","classKey","liquidity"]);ws.addRow(["Synthetic cash","cash","liquid"]);
  const zip=await JSZip.loadAsync(await wb.xlsx.writeBuffer());
  for(const entry of Object.values(zip.files)){
   if(entry.dir||!/^xl\/(?:workbook|styles|sharedStrings|worksheets\/sheet\d+)\.xml$/.test(entry.name))continue;
   const xml=await entry.async("string");
   const prefixed=xml.replace('xmlns="'+ns+'"','xmlns:x="'+ns+'"').replace(/(<\/?)([A-Za-z_][\w.-]*)(?=[\s/>])/g,"$1x:$2");
   zip.file(entry.name,prefixed);
  }
  const result=await previewExcelImport(db,new Uint8Array(await zip.generateAsync({type:"arraybuffer"})));
  expect(result.counts.new).toBe(1);expect(result.counts.invalid).toBe(0);
 }finally{await db.delete();}
});
it("preserves escaped cell content and relationship attributes during prefix normalization",()=>{
 const xml='<x:workbook xmlns:x="'+ns+'"><x:sheet r:id="R1" xmlns:r="urn:rel"/><x:v>&lt;x:abc&gt;</x:v><!--<x:comment>--></x:workbook>';
 const result=normalizeSpreadsheetPart(xml);
 expect(result).toContain('<workbook xmlns="'+ns+'">');expect(result).toContain('<sheet r:id="R1"');expect(result).toContain('&lt;x:abc&gt;');expect(result).toContain('<!--<x:comment>-->');
});
it("rolls back ownership imports that would leave partial attribution",async()=>{
 const db=new WealthDb("qa01-owner");await db.open();await seedDefaults(db);
 try{
  const r=createRepos(db),p=(await r.profiles.list())[0]!;
  const a=await r.assets.create({name:"Test",classKey:"cash",currency:"INR",liquidity:"liquid",tags:[]});
  const preview=await previewCsvImport(db,"Ownerships",toCsv([["subjectType","subjectId","profileId","legalPct","economicPct","taxPct"],["asset",a.id,p.id,"60","60","60"]]));
  await expect(applyImport(db,preview,"bad.csv")).rejects.toThrow(/ownership shares/);
  expect(await db.ownerships.count()).toBe(0);expect(await db.importBatches.count()).toBe(0);
 }finally{await db.delete();}
});
it("rejects a checksummed but impossible investment ledger before restore",async()=>{
 const db=new WealthDb("qa01-replay");await db.open();await seedDefaults(db);
 try{
  const env=await createBackup(db),meta={version:1,createdAt:"2026-01-01",updatedAt:"2026-01-01"};
  const profile=(await db.profiles.toArray())[0]!;
  const tables={...env.tables,investmentAccounts:[{...meta,id:"a",name:"Test",provider:"Test",profileId:profile.id,kind:"demat"}],instruments:[{...meta,id:"i",key:"TEST",name:"Test",kind:"equity"}],investmentEvents:[{...meta,id:"s",accountId:"a",instrumentId:"i",date:"2026-01-02",kind:"sell",units:1000000,gross:paise(1000),charges:paise(0),sequence:1,externalId:"s",source:"test"}]};
  await expect(inspectBackup(JSON.stringify({...env,tables,checksum:await sha256Hex(stableStringify(tables))}))).rejects.toThrow(/ledger replay failed/i);
 }finally{await db.delete();}
});
