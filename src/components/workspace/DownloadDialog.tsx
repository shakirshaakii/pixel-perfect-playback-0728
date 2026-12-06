import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Download, FolderOpen, RotateCcw } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { filesByEvent, projectFiles, zipName, ZIP_PART_BYTES, type ProjectFile } from "@/lib/project-files";
import { repos } from "@/lib/repos";
import { saveBlob } from "@/lib/save-file";
import { buildZips, type ZipProgress } from "@/lib/zip-download";
import { coupleName, formatBytes, type Project } from "@/lib/workspace-model";

import { Btn } from "./kit";
import { useWorkspace } from "./WorkspaceStore";

type Run =
  | { state: "idle" }
  | { state: "running"; progress: ZipProgress; retry: boolean }
  | { state: "done"; saved: number; parts: number; failed: ProjectFile[]; aborted: boolean };

export function DownloadDialog({ project, open, onOpenChange }: { project: Project; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { queue } = useWorkspace();
  const files = useMemo(() => projectFiles(project, queue), [project, queue]);
  const groups = useMemo(() => filesByEvent(files), [files]);
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const [run, setRun] = useState<Run>({ state: "idle" });
  const [limit, setLimit] = useState<number | null>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!open) return;
    void repos.billing.getPlan().then((plan) => setLimit(plan?.limits.downloadBytes ?? null));
  }, [open]);

  const toggle = (ids: string[], on: boolean) => setPicked((prev) => { const next = new Set(prev); for (const id of ids) { if (on) next.add(id); else next.delete(id); } return next; });
  const allOn = files.length > 0 && files.every((f) => picked.has(f.id));
  const knownSize = (list: ProjectFile[]) => list.reduce((n, f) => n + (f.size ?? 0), 0);
  const name = coupleName(project);

  const start = async (list: ProjectFile[], retry = false) => {
    if (!list.length) return;
    const ctrl = new AbortController();
    abort.current = ctrl;
    setRun({ state: "running", progress: { done: 0, total: list.length, bytes: 0, part: 1 }, retry });
    const res = await buildZips(list, {
      read: (url, signal) => repos.files.read(url, signal),
      save: saveBlob,
      name: (part) => zipName(name, part, null, retry).replace(/-part-1\.zip$/, ".zip"),
      onProgress: (progress) => setRun({ state: "running", progress, retry }),
      signal: ctrl.signal,
      ...(limit ? { partBytes: Math.min(limit, ZIP_PART_BYTES) } : {}),
    });
    setRun({ state: "done", ...res });
  };

  const close = (next: boolean) => {
    if (!next) { abort.current?.abort(); setRun({ state: "idle" }); }
    onOpenChange(next);
  };
  const running = run.state === "running";
  const selected = files.filter((f) => picked.has(f.id));

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="ds-glass ds-glass-strong flex max-h-[88vh] w-[calc(100%-2rem)] max-w-2xl flex-col gap-0 overflow-hidden rounded-modal border-border p-0">
        <div className="border-b border-border px-6 py-5 pr-12">
          <DialogTitle className="font-display text-[26px] font-normal leading-tight text-foreground">Download {name}</DialogTitle>
          <DialogDescription className="mt-1 text-sm text-text-secondary">One ZIP with a folder per event. Files are packed in this browser{files.length ? "" : "."}{files.length ? ` · ${files.length} file${files.length === 1 ? "" : "s"}` : ""}.</DialogDescription>
          {limit ? <p className="mt-2 text-[13px] text-text-secondary">Your plan allows up to {formatBytes(limit)} per download, so larger selections are split into parts.</p> : null}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          {!files.length ? (
            <p className="py-8 text-center text-sm text-text-secondary">No verified files in this project yet. Upload photos first.</p>
          ) : (
            <>
              <label className="mb-3 flex min-h-10 items-center gap-3 text-sm font-medium text-foreground">
                <input type="checkbox" checked={allOn} disabled={running} onChange={(e) => toggle(files.map((f) => f.id), e.target.checked)} className="size-4 accent-[var(--color-primary)]" />
                Select all
              </label>
              <ul className="space-y-3">
                {groups.map((g) => {
                  const ids = g.files.map((f) => f.id);
                  const on = ids.every((id) => picked.has(id));
                  return (
                    <li key={g.event}>
                      <details className="rounded-xl border border-border bg-panel">
                        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 px-3">
                          <input type="checkbox" aria-label={`Select folder ${g.event}`} checked={on} disabled={running} onClick={(e) => e.stopPropagation()} onChange={(e) => toggle(ids, e.target.checked)} className="size-4 accent-[var(--color-primary)]" />
                          <FolderOpen aria-hidden="true" className="size-4 text-accent-text" />
                          <span className="min-w-0 flex-1 truncate text-sm text-foreground">{g.event}</span>
                          <span className="shrink-0 text-xs text-text-muted">{g.files.length} file{g.files.length === 1 ? "" : "s"}</span>
                        </summary>
                        <ul className="max-h-56 overflow-y-auto border-t border-border px-3 py-2">
                          {g.files.map((f) => (
                            <li key={f.id}>
                              <label className="flex min-h-9 items-center gap-3 text-[13px] text-text-secondary">
                                <input type="checkbox" checked={picked.has(f.id)} disabled={running} onChange={(e) => toggle([f.id], e.target.checked)} className="size-4 accent-[var(--color-primary)]" />
                                <span className="min-w-0 flex-1 truncate">{f.name}</span>
                                {f.size ? <span className="shrink-0 text-text-muted">{formatBytes(f.size)}</span> : null}
                              </label>
                            </li>
                          ))}
                        </ul>
                      </details>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>

        <div className="border-t border-border px-6 py-4" aria-live="polite">
          {run.state === "running" ? (
            <div className="mb-3">
              <div className="mb-1.5 flex justify-between text-[13px] text-text-secondary">
                <span>Packing {run.progress.done} of {run.progress.total}{run.progress.part > 1 ? ` · part ${run.progress.part}` : ""}</span>
                <span>{formatBytes(run.progress.bytes)}</span>
              </div>
              <div role="progressbar" aria-label="Download progress" aria-valuemin={0} aria-valuemax={run.progress.total} aria-valuenow={run.progress.done} className="h-2 overflow-hidden rounded-full bg-selected">
                <div className="h-full bg-primary transition-[width]" style={{ width: `${(run.progress.done / Math.max(1, run.progress.total)) * 100}%` }} />
              </div>
            </div>
          ) : null}
          {run.state === "done" ? (
            <div className="mb-3 space-y-2 text-[13px]">
              {run.aborted ? <p className="text-text-secondary">Download stopped. {run.saved ? `${run.saved} file${run.saved === 1 ? "" : "s"} were already saved.` : "Nothing was saved."}</p>
                : run.saved ? <p className="flex items-center gap-2 text-foreground"><CheckCircle2 aria-hidden="true" className="size-4 text-status-ready" />{run.saved} file{run.saved === 1 ? "" : "s"} saved in {run.parts} ZIP{run.parts === 1 ? "" : "s"}.</p>
                : <p className="text-text-secondary">No files could be saved.</p>}
              {run.failed.length ? (
                <div className="rounded-xl border border-status-failed/40 p-3">
                  <p className="flex items-center gap-2 font-medium text-status-failed"><AlertTriangle aria-hidden="true" className="size-4" />{run.failed.length} file{run.failed.length === 1 ? "" : "s"} failed</p>
                  <ul className="mt-1 max-h-24 overflow-y-auto text-text-secondary">{run.failed.map((f) => <li key={f.id} className="truncate">{f.event} / {f.name}</li>)}</ul>
                  <Btn size="sm" variant="secondary" className="mt-2" onClick={() => void start(run.failed, true)}><RotateCcw aria-hidden="true" />Retry failed</Btn>
                </div>
              ) : null}
            </div>
          ) : null}
          <div className="flex flex-wrap items-center justify-end gap-2">
            {running ? <Btn variant="secondary" onClick={() => abort.current?.abort()}>Stop</Btn> : null}
            <Btn variant="secondary" disabled={running || !selected.length} onClick={() => void start(selected)}>Download selected{selected.length ? ` (${selected.length})` : ""}</Btn>
            <Btn disabled={running || !files.length} onClick={() => void start(files)}><Download aria-hidden="true" />Download all{knownSize(files) ? ` · ${formatBytes(knownSize(files))}` : ""}</Btn>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
