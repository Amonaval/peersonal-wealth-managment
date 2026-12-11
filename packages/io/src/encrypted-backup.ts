import { MAX_BACKUP_SIZE } from "./backup";

/**
 * Swadhan encrypted container v1 (binary, all integers implied by version):
 * ASCII SWADHAN + one version byte, salt[16], IV[12], AES-GCM ciphertext+tag[16].
 * All 36 header bytes are authenticated as AAD. No financial metadata in header.
 * PBKDF2-HMAC-SHA-256 600,000 iterations, AES-256-GCM, random salt and IV each export.
 * Existing complete backup JSON (including its checksum) is the plaintext.
 * Never persist keys or passphrases. No application-level database encryption.
 */
const MAGIC = new TextEncoder().encode("SWADHAN");
const VERSION=1, HEADER=36, TAG=16, ITERATIONS=600_000;
export const MAX_ENCRYPTED_BACKUP_SIZE=MAX_BACKUP_SIZE+HEADER+TAG;
const buffer=(value:Uint8Array):ArrayBuffer=>Uint8Array.from(value).buffer;
const encoder=new TextEncoder();
function passBytes(passphrase:string, exporting:boolean) {
 const bytes=encoder.encode(passphrase);
 if(!passphrase.trim()||bytes.length>1024||exporting&&[...passphrase].length<12)
  throw new Error(exporting?"Use a passphrase of at least 12 characters and at most 1024 UTF-8 bytes.":"Enter a valid backup passphrase.");
 return bytes;
}
async function keyFor(passphrase:string,salt:Uint8Array,exporting:boolean){
 const bytes=passBytes(passphrase,exporting);
 try{
  const material=await crypto.subtle.importKey("raw",buffer(bytes),"PBKDF2",false,["deriveKey"]);
  return await crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt:buffer(salt),iterations:ITERATIONS},material,{name:"AES-GCM",length:256},false,[exporting?"encrypt":"decrypt"]);
 }finally{bytes.fill(0);}
}
export async function encryptBackup(json:string,passphrase:string):Promise<Uint8Array>{
 const plain=encoder.encode(json);
 if(!plain.length||plain.length>MAX_BACKUP_SIZE)throw new Error("Backup exceeds the supported encrypted payload size (50 MiB).");
 try{
  const header=new Uint8Array(HEADER);header.set(MAGIC);header[7]=VERSION;
  header.set(crypto.getRandomValues(new Uint8Array(16)),8);
  header.set(crypto.getRandomValues(new Uint8Array(12)),24);
  const key=await keyFor(passphrase,header.slice(8,24),true);
  const encrypted=await crypto.subtle.encrypt({name:"AES-GCM",iv:buffer(header.slice(24)),additionalData:buffer(header),tagLength:128},key,buffer(plain));
  const result=new Uint8Array(HEADER+encrypted.byteLength);result.set(header);result.set(new Uint8Array(encrypted),HEADER);return result;
 }finally{plain.fill(0);}
}
export async function decryptBackup(file:Uint8Array,passphrase:string):Promise<string>{
 if(file.length<=HEADER+TAG||file.length>MAX_ENCRYPTED_BACKUP_SIZE||!MAGIC.every((value,i)=>file[i]===value))
  throw new Error("Invalid or oversized Swadhan encrypted backup.");
 if(file[7]!==VERSION)throw new Error("Unsupported encrypted backup version.");
 const header=file.slice(0,HEADER);
 const key=await keyFor(passphrase,header.slice(8,24),false);
 try{
  const result=await crypto.subtle.decrypt({name:"AES-GCM",iv:buffer(header.slice(24)),additionalData:buffer(header),tagLength:128},key,buffer(file.subarray(HEADER)));
  const bytes=new Uint8Array(result);
  try{return new TextDecoder("utf-8",{fatal:true}).decode(bytes);}finally{bytes.fill(0);}
 }catch{throw new Error("Could not unlock backup: incorrect passphrase or damaged file. No records were changed.");}
}
