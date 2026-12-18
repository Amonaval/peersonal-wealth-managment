import { useRef, useState } from "react";
import { Alert, Button, FileButton, Group, Modal, PasswordInput, Stack, Text, TextInput } from "@mantine/core";
import { useLiveQuery } from "dexie-react-hooks";
import { backupNudge } from "@wealth/data";
import type { BackupSummary, ImportPreview } from "@wealth/io";

// Loaded on demand: the Excel library is large and only needed on this screen.
const loadIo = () => import("@wealth/io");
import { Banner, Card } from "@wealth/ui";
import { db, resetPersonalWorkspace } from "../db";

import { isPlayground, personalWelcomeUrl } from "../playground";
import { writeWelcomeDismissed } from "../firstRun";

const LAST_BACKUP_KEY = "wealthos.lastBackupAt";
type WorkbookPreview =
  | { kind: "registry"; p: ImportPreview; name: string; dup: boolean; legacy: boolean }
  | { kind: "workspace"; json: string; summary: BackupSummary; baseline: string; file: File };

function recordCount(summary: BackupSummary) {
  return Object.values(summary.counts).reduce((total, count) => total + count, 0);
}

function download(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function Backup() {
  const [busy, setBusy] = useState(false);
  const [resetBaseline,setResetBaseline]=useState<string|null>(null);
  const [resetText,setResetText]=useState("");
  const resetLock=useRef(false);
  const [failure, setFailure] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [preview, setPreview] = useState<WorkbookPreview | null>(null);
  const [encrypted,setEncrypted]=useState<{kind:"export"}|{kind:"restore";file:File}|null>(null);
  const [passphrase,setPassphrase]=useState(""),[repeat,setRepeat]=useState("");
  const encryptedInputReset=useRef<()=>void>(null);
  const encryptionLock=useRef(false);
  function closeEncrypted(){setEncrypted(null);setPassphrase("");setRepeat("");}
  function startEncrypted(mode:{kind:"export"}|{kind:"restore";file:File}){setPreview(null);setMsg(null);setFailure(false);setPassphrase("");setRepeat("");setEncrypted(mode);}
  const jsonInputReset = useRef<() => void>(null);
  const excelInputReset = useRef<() => void>(null);
  const records = useLiveQuery(async () => (await db.assets.count()) + (await db.liabilities.count()) + (await db.investmentEvents.count()) + (await db.cashFlowRecords.count()) + (await db.protectionPolicies.count()), [], 0);
  const nudge = backupNudge(localStorage.getItem(LAST_BACKUP_KEY), new Date(), records ?? 0);

  async function perform(action: () => Promise<void>) {
    setBusy(true);
    setMsg(null);
    setFailure(false);
    try { await action(); }
    catch (error) {
      setFailure(true);
      setMsg(error instanceof Error ? error.message : "The operation failed.");
    } finally { setBusy(false); }
  }

  function openReset(){
    setResetText("");
    return perform(async()=>{const {readRestoreBaseline}=await loadIo();setResetBaseline(await readRestoreBaseline(db));});
  }
  async function resetWorkspace(){
    if(resetBaseline===null||resetText!=="RESET"||resetLock.current||busy)return;
    resetLock.current=true;
    try{await perform(async()=>{
      await resetPersonalWorkspace(resetBaseline);
      writeWelcomeDismissed(false);
      try{localStorage.removeItem(LAST_BACKUP_KEY);}catch{/* record reset already committed */}
      window.location.assign(personalWelcomeUrl);
    });}finally{resetLock.current=false;}
  }
  function jsonBackup() {
    return perform(async () => {
      const { createBackup } = await loadIo();
      const env = await createBackup(db);
      download(`wealthos-backup-${env.createdAt.slice(0, 10)}.json`, JSON.stringify(env), "application/json");
      localStorage.setItem(LAST_BACKUP_KEY, env.createdAt);
      setMsg("Backup downloaded. Keep the unencrypted file somewhere private.");
    });
  }

  function restore(file: File | null) {
    if (!file) return;
    setPreview(null);
    return perform(async () => {
      const { inspectBackup, readRestoreBaseline, restoreBackup, MAX_BACKUP_SIZE } = await loadIo();
      if (file.size > MAX_BACKUP_SIZE) throw new Error("Backup exceeds the 50 MB restore limit.");
      const text = await file.text();
      const { summary } = await inspectBackup(text);
      const baseline = await readRestoreBaseline(db);
      const total = recordCount(summary);
      if (!window.confirm(`Restore ${total} records from ${summary.createdAt}? This replaces all data on this device.`)) return;
      await restoreBackup(db, text, baseline);
      setMsg(`Restored ${total} records.`);
    });
  }

  async function submitEncrypted() {
    if(!encrypted||encryptionLock.current||busy)return;
    encryptionLock.current=true;
    const mode=encrypted,secret=passphrase,confirmation=repeat;
    setPassphrase("");setRepeat("");
    try{await perform(async()=>{
      const {createBackup,encryptBackup,decryptBackup,inspectBackup,readRestoreBaseline,restoreBackup,MAX_ENCRYPTED_BACKUP_SIZE}=await loadIo();
      if(mode.kind==="export"){
        if(secret!==confirmation)throw new Error("Passphrases do not match. Enter both again.");
        const env=await createBackup(db);
        const bytes=await encryptBackup(JSON.stringify(env),secret);
        download("swadhan-encrypted-"+env.createdAt.slice(0,10)+".swadhan",bytes,"application/octet-stream");
        localStorage.setItem(LAST_BACKUP_KEY,env.createdAt);
        closeEncrypted();setMsg("Encrypted backup downloaded. Keep the file and passphrase separately.");
      }else{
        if(mode.file.size>MAX_ENCRYPTED_BACKUP_SIZE)throw new Error("Encrypted backup exceeds the supported size limit.");
        const baseline=await readRestoreBaseline(db);
        const json=await decryptBackup(new Uint8Array(await mode.file.arrayBuffer()),secret);
        const {summary}=await inspectBackup(json);
        const total=recordCount(summary);
        if(!window.confirm("Restore "+total+" records from "+summary.createdAt+"? This replaces all data on this device.")){closeEncrypted();return;}
        await restoreBackup(db,json,baseline);
        closeEncrypted();setMsg("Restored "+total+" records from encrypted backup.");
      }
    });}finally{encryptionLock.current=false;}
  }

  function excelExport() {
    return perform(async () => {
      const { exportExcel } = await loadIo();
      const bytes = await exportExcel(db);
      download("wealthos-export.xlsx", Uint8Array.from(bytes).buffer, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      setMsg("Excel workbook downloaded with complete workspace data. Keep it somewhere private.");
    });
  }

  function excelPreview(file: File | null, registryOnly = false) {
    if (!file) return;
    setPreview(null);
    return perform(async () => {
      const { previewExcelImport, previewExcelTransfer, readRestoreBaseline, wasFileImported, MAX_WORKBOOK_SIZE } = await loadIo();
      if (file.size > MAX_WORKBOOK_SIZE) throw new Error("Workbook exceeds the 20 MB import limit.");
      const bytes = new Uint8Array(await file.arrayBuffer());
      const result = registryOnly
        ? { kind: "registry" as const, preview: await previewExcelImport(db, bytes) }
        : await previewExcelTransfer(db, bytes);
      if (result.kind === "workspace") {
        setPreview({ ...result, file, baseline: await readRestoreBaseline(db) });
      } else {
        const p = result.preview;
        setPreview({ kind: "registry", p, name: file.name, dup: await wasFileImported(db, p.fileHash), legacy: !registryOnly });
      }
    });
  }

  function apply() {
    if (!preview) return;
    setPreview(null);
    return perform(async () => {
      if (preview.kind === "workspace") {
        const { restoreBackup } = await loadIo();
        const summary = await restoreBackup(db, preview.json, preview.baseline);
        setMsg(`Restored ${recordCount(summary)} records from Excel.`);
        return;
      }
      const { applyImport } = await loadIo();
      const r = await applyImport(db, preview.p, preview.name);
      setMsg(`Imported ${r.created} created, ${r.updated} updated and ${r.skipped} skipped.`);
    });
  }

  return (
    <>
      {nudge !== "none" && <Banner>{nudge === "strong" ? "You haven't backed up recently (or ever). Browser storage can be cleared — download a backup." : "Consider downloading a fresh backup."}</Banner>}
      {msg && !encrypted && <Alert mb="md" color={failure ? "red" : "teal"} role={failure ? "alert" : "status"}>{msg}</Alert>}
      <Card title="Encrypted backup (recommended)">
        <p className="muted">Protect a complete backup with a passphrase. Encryption happens in this browser; your live records and ordinary JSON/Excel exports are not encrypted. There is no password reset. Keep the passphrase separately from the file.</p>
        <Group><Button disabled={busy} onClick={()=>startEncrypted({kind:"export"})}>Download encrypted backup</Button><FileButton onChange={file=>{encryptedInputReset.current?.();if(file)startEncrypted({kind:"restore",file});}} resetRef={encryptedInputReset} accept=".swadhan">{props=><Button {...props} disabled={busy} variant="default">Restore encrypted backup</Button>}</FileButton></Group>
      </Card>
      {encrypted&&<Modal opened title={encrypted.kind==="export"?"Protect your backup":"Unlock encrypted backup"} onClose={()=>{if(!busy)closeEncrypted();}} closeOnEscape={!busy} closeOnClickOutside={false} withCloseButton={!busy}><Stack><Text size="sm">{encrypted.kind==="export"?"Choose a unique passphrase of at least 12 characters. Keep it safe; Swadhan cannot recover it.":"Enter the passphrase used when this file was exported. Unlocking does not replace data until you confirm."}</Text><PasswordInput label="Backup passphrase" autoComplete="off" value={passphrase} disabled={busy} onChange={e=>setPassphrase(e.currentTarget.value)}/>{encrypted.kind==="export"&&<PasswordInput label="Repeat passphrase" autoComplete="off" value={repeat} disabled={busy} onChange={e=>setRepeat(e.currentTarget.value)}/>} {failure&&msg&&<Alert color="red" role="alert">{msg}</Alert>}<Button loading={busy} disabled={!passphrase.trim()||encrypted.kind==="export"&&!repeat.trim()} onClick={()=>void submitEncrypted()}>{encrypted.kind==="export"?"Encrypt and download":"Unlock and review"}</Button><Button variant="subtle" disabled={busy} onClick={closeEncrypted}>Cancel</Button></Stack></Modal>}
      <Card title="Complete backup (JSON)">
        <p className="muted">Lossless and checksummed. Use this to move to another device or recover from data loss.</p>
        <Group>
          <Button disabled={busy} onClick={jsonBackup}>Download backup</Button>
          <FileButton onChange={file => { jsonInputReset.current?.(); void restore(file); }} resetRef={jsonInputReset} accept="application/json,.json">{props =>
            <Button {...props} disabled={busy} variant="default">Restore from file</Button>}
          </FileButton>
        </Group>
      </Card>
      <Card title="Excel workbook">
        <p className="muted">Download reports and carry your complete saved financial workspace to another device. Save any open edits before exporting.</p>
        <Group>
          <Button disabled={busy} onClick={excelExport}>Export to Excel</Button>
          <FileButton onChange={file => { excelInputReset.current?.(); void excelPreview(file); }} resetRef={excelInputReset} accept=".xlsx">{props =>
            <Button {...props} disabled={busy} variant="default">Import from Excel</Button>}
          </FileButton>
        </Group>
        {preview?.kind === "workspace" && (
          <Alert mt="md" title="Complete workspace ready to restore">
            <p>Restore {recordCount(preview.summary)} records from the workbook exported on {new Date(preview.summary.createdAt).toLocaleString()}. This replaces all saved financial records on this device.</p>
            <p>Includes {preview.summary.counts.profiles ?? 0} profiles, {preview.summary.counts.monthlyObservations ?? 0} monthly balance records and {preview.summary.counts.cashFlowRecords ?? 0} cash flow entries.</p>
            {preview.summary.undatedMonthlyObservations > 0 &&
              <p>The Rows to review report lists {preview.summary.undatedMonthlyObservations} legacy balance {preview.summary.undatedMonthlyObservations === 1 ? "record" : "records"} without a reporting month.</p>}
            <Group>
              <Button disabled={busy} onClick={apply}>Replace local workspace</Button>
              <Button disabled={busy} variant="subtle" onClick={() => setPreview(null)}>Cancel</Button>
              <Button disabled={busy} variant="subtle" onClick={() => excelPreview(preview.file, true)}>Preview registry edits</Button>
            </Group>
          </Alert>
        )}
        {preview?.kind === "registry" && (
          <div style={{ marginTop: 12 }}>
            {preview.legacy && <Banner>This older workbook can import registry edits only. To transfer the whole workspace, export a fresh workbook or a JSON backup from the original device.</Banner>}
            {preview.dup && <Banner>This exact file was imported before. Applying again is blocked to prevent duplicate new records.</Banner>}
            <p>
              <strong>{preview.p.counts.new}</strong> new · <strong>{preview.p.counts.changed}</strong> changed · {preview.p.counts.unchanged} unchanged · <strong>{preview.p.counts.conflict}</strong> conflicts · <strong>{preview.p.counts.invalid}</strong> invalid
            </p>
            <ul>{preview.p.outcomes.filter((o) => o.status === "invalid" || o.status === "conflict").slice(0, 20).map((o, i) => <li key={i}>{o.sheet} row {o.rowNumber}: {o.message}</li>)}</ul>
            <div className="row">
              <button className="btn" onClick={apply} disabled={preview.dup || preview.p.counts.new + preview.p.counts.changed === 0}>Apply {preview.p.counts.new + preview.p.counts.changed} change(s)</button>
              <button className="btn secondary" onClick={() => setPreview(null)}>Cancel</button>
            </div>
          </div>
        )}
      </Card>
      {!isPlayground&&<Card title="Start fresh">
        <Text size="sm" c="dimmed">Reset all saved personal workspace records, including every household profile, balances, budgets, investments and history. Sample data and downloaded backups stay separate.</Text>
        <Button mt="sm" color="red" variant="outline" disabled={busy} onClick={()=>void openReset()}>Reset personal workspace</Button>
      </Card>}
      <Modal opened={resetBaseline!==null} onClose={()=>{if(!busy){setResetBaseline(null);setResetText("");}}} title="Permanently reset personal workspace?" closeOnEscape={!busy} closeOnClickOutside={!busy} withCloseButton={!busy}>
        <Stack>
          <Alert color="red">All local financial records and household profiles will be deleted. This cannot be undone without a backup. Cancel and download a backup first if you may need these records.</Alert>
          <Text size="sm">Type RESET to confirm. The app will return to a fresh Welcome with only the default profile and built-in categories.</Text>
          <TextInput label="Type RESET" value={resetText} disabled={busy} onChange={e=>setResetText(e.currentTarget.value)}/>
          {failure&&msg&&<Alert color="red" role="alert">{msg}</Alert>}
          <Group justify="end"><Button variant="default" disabled={busy} onClick={()=>{setResetBaseline(null);setResetText("");}}>Cancel</Button><Button color="red" loading={busy} disabled={resetText!=="RESET"} onClick={()=>void resetWorkspace()}>Delete all personal records</Button></Group>
        </Stack>
      </Modal>
    </>
  );
}
