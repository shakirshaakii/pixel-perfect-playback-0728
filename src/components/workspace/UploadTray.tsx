import { useState } from "react";
import { CheckCircle2, ChevronDown, ChevronUp, Pause, Play, RotateCcw, Trash2, TriangleAlert, WifiOff, X } from "lucide-react";

import * as Q from "@/lib/upload-queue";
import { formatBytes } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";

import { useWorkspace } from "./WorkspaceStore";

const small = "grid size-9 shrink-0 place-items-center rounded-full text-text-secondary hover:bg-selected hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring";

export function UploadTray() {
  const { queue, queueAction, online, bytesPerSecond } = useWorkspace();
  const [open, setOpen] = useState(true);
  const items = queue.filter((item) => item.status !== "cancelled");
  if (!items.length) return null;
  const s = Q.stats(items);
  const moving = s.phase === "active";
  const speed = moving && online ? bytesPerSecond : 0;
  const title =
    !online && moving ? "Waiting for connection" :
    s.phase === "active" ? `Uploading ${s.complete + 1 > s.total ? s.total : s.complete + 1} of ${s.total}` :
    s.phase === "verifying" ? "Checking files…" :
    s.phase === "paused" ? "Uploads paused" :
    s.phase === "partial" ? `${s.failed} file${s.failed === 1 ? " needs" : "s need"} attention` :
    "All files uploaded";

  return (
    <section aria-label="Upload manager" className="ds-glass fixed inset-x-3 bottom-3 z-50 overflow-hidden rounded-modal sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[380px]">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 pt-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 truncate text-sm font-medium text-foreground">
            {!online && moving ? <WifiOff aria-hidden="true" className="size-4 text-status-warning" /> : null}
            {s.phase === "done" ? <CheckCircle2 aria-hidden="true" className="size-4 text-status-ready" /> : null}
            {s.phase === "partial" ? <TriangleAlert aria-hidden="true" className="size-4 text-status-failed" /> : null}
            <span className="truncate">{title}</span>
          </p>
          <p className="mt-0.5 truncate text-xs text-text-secondary" aria-live="polite">
            {s.complete} uploaded · {s.remaining} remaining{s.failed ? ` · ${s.failed} failed` : ""}
            {speed ? ` · ${formatBytes(speed)}/s · ${Q.formatEta(Q.secondsLeft(s, speed))}` : ""}
          </p>
        </div>
        <div className="flex items-center">
          {moving ? <button type="button" className={small} aria-label="Pause all" onClick={() => queueAction("pause")}><Pause aria-hidden="true" className="size-4" /></button> : null}
          {s.paused ? <button type="button" className={small} aria-label="Resume all" onClick={() => queueAction("resume")}><Play aria-hidden="true" className="size-4" /></button> : null}
          {s.phase === "done" || s.phase === "partial" ? <button type="button" className={small} aria-label="Clear finished" onClick={() => queueAction("remove")}><X aria-hidden="true" className="size-4" /></button> : null}
          <button type="button" className={small} aria-expanded={open} aria-label={open ? "Collapse upload list" : "Expand upload list"} onClick={() => setOpen((v) => !v)}>
            {open ? <ChevronDown aria-hidden="true" className="size-4" /> : <ChevronUp aria-hidden="true" className="size-4" />}
          </button>
        </div>
      </div>
      <div className="px-4 pb-3 pt-2">
        <div className="h-1.5 overflow-hidden rounded-full bg-border" role="progressbar" aria-label="Overall upload progress" aria-valuenow={s.percent} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-primary transition-[width] duration-200 ease-linear motion-reduce:transition-none" style={{ width: `${s.percent}%` }} />
        </div>
      </div>
      {open ? (
        <>
          <ul className="max-h-[34vh] overflow-y-auto border-t border-border px-2 py-1">
            {items.map((item) => {
              const pct = Math.round((item.sent / item.size) * 100);
              return (
                <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl px-2 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] text-foreground">{item.name}</p>
                    <p className={cn("truncate text-[11px]", item.status === "failed" ? "text-status-failed" : "text-text-secondary")}>
                      {item.event} · {formatBytes(item.size)} ·{" "}
                      {item.status === "complete" ? "Verified" : item.status === "verifying" ? "Checking…" : item.status === "failed" ? item.error ?? "Failed" : item.status === "paused" ? `Paused at ${pct}%` : item.status === "queued" ? "Waiting" : `${pct}%`}
                    </p>
                    {item.status === "uploading" || item.status === "paused" ? (
                      <div className="mt-1 h-1 overflow-hidden rounded-full bg-border"><div className="h-full bg-status-sending" style={{ width: `${pct}%` }} /></div>
                    ) : null}
                  </div>
                  <div className="flex">
                    {item.status === "uploading" || item.status === "queued" ? <button type="button" className={small} aria-label={`Pause ${item.name}`} onClick={() => queueAction("pause", item.id)}><Pause aria-hidden="true" className="size-3.5" /></button> : null}
                    {item.status === "paused" ? <button type="button" className={small} aria-label={`Resume ${item.name}`} onClick={() => queueAction("resume", item.id)}><Play aria-hidden="true" className="size-3.5" /></button> : null}
                    {item.status === "failed" ? <button type="button" className={small} aria-label={`Retry ${item.name}`} onClick={() => queueAction("retry", item.id)}><RotateCcw aria-hidden="true" className="size-3.5" /></button> : null}
                    {item.status === "uploading" || item.status === "queued" || item.status === "paused" ? (
                      <button type="button" className={small} aria-label={`Cancel ${item.name}`} onClick={() => queueAction("cancel", item.id)}><X aria-hidden="true" className="size-3.5" /></button>
                    ) : (
                      <button type="button" className={small} aria-label={`Remove ${item.name}`} onClick={() => queueAction("remove", item.id)}><Trash2 aria-hidden="true" className="size-3.5" /></button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-2 text-[11px] text-text-muted">
            <span>Demo upload · files stay on this device</span>
            <span className="flex gap-3">
              {s.failed ? <button type="button" className="min-h-9 text-accent-text hover:underline" onClick={() => queueAction("retry")}>Retry all</button> : null}
              {moving || s.paused ? <button type="button" className="min-h-9 text-text-secondary hover:underline" onClick={() => queueAction("cancel")}>Cancel all</button> : null}
            </span>
          </div>
        </>
      ) : null}
    </section>
  );
}
