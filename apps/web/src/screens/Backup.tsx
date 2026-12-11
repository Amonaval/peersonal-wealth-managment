import { useState } from "react";
import { Alert, Button, FileButton, Group } from "@mantine/core";
import { useLiveQuery } from "dexie-react-hooks";
import { backupNudge } from "@wealth/data";
import type { ImportPreview } from "@wealth/io";

// Loaded on demand: the Excel library is large and only needed on this screen.
const loadIo = () => import("@wealth/io");
import { Banner, Card } from "@wealth/ui";
import { db } from "../db";

const LAST_BACKUP_KEY = "wealthos.lastBackupAt";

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
  const [failure, setFailure] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ p: ImportPreview; name: string; dup: boolean } | null>(null);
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
      const total = Object.values(summary.counts).reduce((a, b) => a + b, 0);
      if (!window.confirm(`Restore ${total} records from ${summary.createdAt}? This replaces all data on this device.`)) return;
      await restoreBackup(db, text, baseline);
      setMsg(`Restored ${total} records.`);
    });
  }

  function excelExport() {
    return perform(async () => {
      const { exportExcel } = await loadIo();
      const bytes = await exportExcel(db);
      download("wealthos-export.xlsx", Uint8Array.from(bytes).buffer, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    });
  }

  function excelPreview(file: File | null) {
    if (!file) return;
    setPreview(null);
    return perform(async () => {
      const { previewExcelImport, wasFileImported, MAX_WORKBOOK_SIZE } = await loadIo();
      if (file.size > MAX_WORKBOOK_SIZE) throw new Error("Workbook exceeds the 20 MB import limit.");
      const p = await previewExcelImport(db, new Uint8Array(await file.arrayBuffer()));
      setPreview({ p, name: file.name, dup: await wasFileImported(db, p.fileHash) });
    });
  }

  function apply() {
    if (!preview) return;
    setPreview(null);
    return perform(async () => {
      const { applyImport } = await loadIo();
      const r = await applyImport(db, preview.p, preview.name);
      setMsg(`Imported ${r.created} created, ${r.updated} updated and ${r.skipped} skipped.`);
    });
  }

  return (
    <>
      {nudge !== "none" && <Banner>{nudge === "strong" ? "You haven't backed up recently (or ever). Browser storage can be cleared — download a backup." : "Consider downloading a fresh backup."}</Banner>}
      {msg && <Alert mb="md" color={failure ? "red" : "teal"} role={failure ? "alert" : "status"}>{msg}</Alert>}
      <Card title="Complete backup (JSON)">
        <p className="muted">Lossless and checksummed. Use this to move to another device or recover from data loss.</p>
        <Group>
          <Button disabled={busy} onClick={jsonBackup}>Download backup</Button>
          <FileButton onChange={restore} accept="application/json,.json">{props =>
            <Button {...props} disabled={busy} variant="default">Restore from file</Button>}
          </FileButton>
        </Group>
      </Card>
      <Card title="Excel (human-readable)">
        <p className="muted">Includes editable registry sheets and reference tabs for saved monthly balances, original wealth snapshots and actual cash flow. Excel import applies registry edits. Use the complete JSON backup to restore your whole workspace, including monthly history and cash flow.</p>
        <Group>
          <Button disabled={busy} onClick={excelExport}>Export to Excel</Button>
          <FileButton onChange={excelPreview} accept=".xlsx">{props =>
            <Button {...props} disabled={busy} variant="default">Import from Excel</Button>}
          </FileButton>
        </Group>
        {preview && (
          <div style={{ marginTop: 12 }}>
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
    </>
  );
}
