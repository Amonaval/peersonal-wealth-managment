import { expect,it } from "vitest";
import { WealthDb,seedDefaults,createRepos } from "@wealth/data";
import { paise } from "@wealth/domain";
import { createBackup,restoreBackup,readRestoreBaseline } from "./backup";
import { encryptBackup,decryptBackup,MAX_ENCRYPTED_BACKUP_SIZE } from "./encrypted-backup";

const secret="a synthetic long passphrase";
it("authenticates randomized encrypted backups and rejects wrong secrets, tampering and unsupported versions",async()=>{
 const original=JSON.stringify({name:"Synthetic निजी account",value:1234});
 const a=await encryptBackup(original,secret),b=await encryptBackup(original,secret);
 expect(a.subarray(8,24)).not.toEqual(b.subarray(8,24));
 expect(a.subarray(24,36)).not.toEqual(b.subarray(24,36));
 expect(new TextDecoder().decode(a)).not.toContain("Synthetic");
 expect(await decryptBackup(a,secret)).toBe(original);
 await expect(decryptBackup(a,"incorrect passphrase")).rejects.toThrow(/incorrect passphrase or damaged/);
 for(const offset of [8,24,36,a.length-1]){
  const tampered=a.slice();tampered[offset]=tampered[offset]!^1;
  await expect(decryptBackup(tampered,secret)).rejects.toThrow(/damaged/);
 }
 const backed=new Uint8Array(a.length+14);backed.set(a,7);
 expect(await decryptBackup(backed.subarray(7,7+a.length),secret)).toBe(original);
 const version=a.slice();version[7]=2;
 await expect(decryptBackup(version,secret)).rejects.toThrow(/version/);
 await expect(decryptBackup(a.slice(0,20),secret)).rejects.toThrow(/Invalid/);
 await expect(decryptBackup(new Uint8Array(MAX_ENCRYPTED_BACKUP_SIZE+1),secret)).rejects.toThrow(/oversized/);
 await expect(encryptBackup(original,"short")).rejects.toThrow(/12 characters/);
 await expect(encryptBackup(original,"अ".repeat(342))).rejects.toThrow(/1024 UTF-8 bytes/);
 await expect(encryptBackup(original,secret+"\ud800")).rejects.toThrow(/valid backup passphrase/);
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
  await createRepos(target).assets.update(a.id,{name:"Concurrent deposit update"},a);
  const modified=await readRestoreBaseline(target);
  await expect(restoreBackup(target,await decryptBackup(bytes,secret),before)).rejects.toThrow(/changed/);
  expect(await readRestoreBaseline(target)).toBe(modified);
 }finally{await source.delete();await target.delete();}
});
