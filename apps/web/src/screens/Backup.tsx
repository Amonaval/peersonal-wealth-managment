import { useState } from "react";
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
  const [msg, setMsg] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ p: ImportPreview; name: string; dup: boolean } | null>(null);
  const records = useLiveQuery(async () => (await db.assets.count()) + (await db.liabilities.count()) + (await db.investmentEvents.count()) + (await db.cashFlowRecords.count()) + (await db.protectionPolicies.count()), [], 0);
  const nudge = backupNudge(localStorage.getItem(LAST_BACKUP_KEY), new Date(), records ?? 0);

  async function jsonBackup() {
    const { createBackup } = await loadIo();
    const env = await createBackup(db);
    download(`wealthos-backup-${env.createdAt.slice(0, 10)}.json`, JSON.stringify(env), "application/json");
    localStorage.setItem(LAST_BACKUP_KEY, env.createdAt);
    setMsg("Backup downloaded. Keep it somewhere safe (it contains your financial data, unencrypted).");
  }

  async function restore(file: File) {
    try {
      const text = await file.text();
      const { inspectBackup, restoreBackup } = await loadIo();
      const { summary } = await inspectBackup(text);
      const total = Object.values(summary.counts).reduce((a, b) => a + b, 0);
      if (!window.confirm(`Restore ${total} records from ${summary.createdAt}? This REPLACES all data currently on this device.`)) return;
      await restoreBackup(db, text);
      setMsg(`Restored ${total} records.`);
    } catch (e) {
      setMsg(`Restore failed: ${(e as Error).message}. Nothing was changed.`);
    }
  }

  async function excelExport() {
    const { exportExcel } = await loadIo();
    download("wealthos-export.xlsx", (await exportExcel(db)) as BlobPart, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  }

  async function excelPreview(file: File) {
    setPreview(null);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const { previewExcelImport, wasFileImported } = await loadIo();
      const p = await previewExcelImport(db, bytes);
      setPreview({ p, name: file.name, dup: await wasFileImported(db, p.fileHash) });
      setMsg(null);
    } catch (e) {
      console.warn("Excel import failed", e);
      setMsg(`Import failed: ${(e as Error).message}`);
    }
  }

  async function apply() {
    if (!preview) return;
    const { applyImport } = await loadIo();
    try {
      const r = await applyImport(db, preview.p, preview.name);
      setMsg(`Imported: ${r.created} created, ${r.updated} updated, ${r.skipped} skipped.`);
      setPreview(null);
    } catch (e) {
      setMsg(`Import not applied: ${(e as Error).message}`);
      setPreview(null);
    }
  }

  return (
    <>
      {nudge !== "none" && <Banner>{nudge === "strong" ? "You haven't backed up recently (or ever). Browser storage can be cleared — download a backup." : "Consider downloading a fresh backup."}</Banner>}
      {msg && <p role="status">{msg}</p>}
      <Card title="Complete backup (JSON)">
        <p className="muted">Lossless and checksummed. Use this to move to another device or recover from data loss.</p>
        <div className="row">
          <button className="btn" onClick={jsonBackup}>Download backup</button>
          <label className="btn secondary">Restore from file…<input type="file" accept="application/json,.json" hidden aria-label="Restore backup file" onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])} /></label>
        </div>
      </Card>
      <Card title="Excel (human-readable)">
        <p className="muted">Editable spreadsheet of your wealth registry. Investment ledger, cash-flow records and protection policies are included in JSON backup only. Re-importing shows a preview first; nothing changes until you confirm.</p>
        <div className="row">
          <button className="btn" onClick={excelExport}>Export to Excel</button>
          <label className="btn secondary">Import from Excel…<input type="file" accept=".xlsx" hidden aria-label="Import Excel file" onChange={(e) => e.target.files?.[0] && excelPreview(e.target.files[0])} /></label>
        </div>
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
