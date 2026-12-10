import { expect, it } from "vitest";
import { WealthDb, createRepos, seedDefaults } from "@wealth/data";
import { applyImport, previewCsvImport, toCsv, createBackup, inspectBackup } from "./index";
import { sha256Hex, stableStringify } from "./hash";

it("rejects stale preview atomically and preserves the newer edit", async()=>{
  const db=new WealthDb("m01-stale");await db.open();await seedDefaults(db);
  const r=createRepos(db);
  const a=await r.assets.create({name:"Original",classKey:"cash",currency:"INR",liquidity:"liquid",tags:[]});
  const p=await previewCsvImport(db,"Assets",toCsv([["id","version","name","classKey","liquidity"],[a.id,"1","Imported","cash","liquid"],["","","New asset","cash","liquid"]]));
  await r.assets.update(a.id,{name:"Newer"},1);
  await expect(applyImport(db,p,"stale.csv")).rejects.toThrow(/stale/);
  expect((await db.assets.get(a.id))?.name).toBe("Newer");
  expect(await db.assets.count()).toBe(1);
  expect(await db.importBatches.count()).toBe(0);
  await db.delete();
});

it("blocks repeating a file containing new rows without ids",async()=>{
  const db=new WealthDb("m01-repeat");await db.open();await seedDefaults(db);
  const csv=toCsv([["name","classKey","liquidity"],["New asset","cash","liquid"]]);
  const p=await previewCsvImport(db,"Assets",csv);
  await applyImport(db,p,"same.csv");
  await expect(applyImport(db,await previewCsvImport(db,"Assets",csv),"same.csv")).rejects.toThrow(/already been applied/);
  expect(await db.assets.count()).toBe(1);
  await db.delete();
});

it("rejects a checksummed backup with a missing table",async()=>{
  const db=new WealthDb("m01-backup");await db.open();
  const env=await createBackup(db);
  const tables:Record<string,unknown[]>={...env.tables};delete tables.assets;
  await expect(inspectBackup(JSON.stringify({...env,tables,checksum:await sha256Hex(stableStringify(tables))}))).rejects.toThrow(/Missing backup table/);
  await db.delete();
});
