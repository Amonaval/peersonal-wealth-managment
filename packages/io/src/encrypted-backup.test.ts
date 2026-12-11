import { expect,it } from "vitest";
import { WealthDb,seedDefaults,createRepos } from "@wealth/data";
import { paise } from "@wealth/domain";
import { createBackup,restoreBackup,readRestoreBaseline } from "./backup";
import { encryptBackup,decryptBackup,MAX_ENCRYPTED_BACKUP_SIZE } from "./encrypted-backup";

const secret="a synthetic long passphrase";
it("authenticates randomized encrypted backups and rejects wrong secrets, tampering and unsupported versions",async()=>{
 const original=JSON.stringify({name:"Synthetic निजी account",value:1234});
 const a=await encryptBackup(original,secret),b=await encryptBackup(original,secret);
 expect(a).not.toEqual(b);
 expect(new TextDecoder().decode(a)).not.toContain("Synthetic");
 expect(await decryptBackup(a,secret)).toBe(original);
 await expect(decryptBackup(a,"incorrect passphrase")).rejects.toThrow(/incorrect passphrase or damaged/);
 const tampered=a.slice();tampered[tampered.length-1]=tampered[tampered.length-1]!^1;
 await expect(decryptBackup(tampered,secret)).rejects.toThrow(/damaged/);
 const version=a.slice();version[7]=2;
 await expect(decryptBackup(version,secret)).rejects.toThrow(/version/);
 await expect(decryptBackup(a.slice(0,20),secret)).rejects.toThrow(/Invalid/);
 await expect(decryptBackup(new Uint8Array(MAX_ENCRYPTED_BACKUP_SIZE+1),secret)).rejects.toThrow(/oversized/);
 await expect(encryptBackup(original,"short")).rejects.toThrow(/12 characters/);
});
it("keeps the standard restore validator and all-table atomic replacement",async()=>{
 const source=new WealthDb("encrypted-test-source"),target=new WealthDb("encrypted-test-target");
 try{
  await seedDefaults(source);await seedDefaults(target);
  const r=createRepos(source);const a=await r.assets.create({name:"Synthetic",classKey:"cash",currency:"INR",liquidity:"liquid",tags:[]});
  await r.valuations.create({assetId:a.id,value:paise(12345),asOf:"2025-01-01",kind:"manual",source:"test"});
  const original=await createBackup(source);
  const bytes=await encryptBackup(JSON.stringify(original),secret);
  const baseline=await readRestoreBaseline(target);
  await restoreBackup(target,await decryptBackup(bytes,secret),baseline);
  expect((await createBackup(target)).tables).toEqual(original.tables);
  const before=await readRestoreBaseline(target);
  const bad=await encryptBackup(JSON.stringify({...original,checksum:"invalid"}),secret);
  await expect(restoreBackup(target,await decryptBackup(bad,secret),before)).rejects.toThrow();
  expect(await readRestoreBaseline(target)).toBe(before);
 }finally{await source.delete();await target.delete();}
});
