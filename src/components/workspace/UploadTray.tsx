import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { CheckCircle2, ChevronDown, ChevronUp, Pause, Play, RotateCcw, TriangleAlert, WifiOff, X } from "lucide-react";

import * as Q from "@/lib/upload-queue";
import { formatBytes } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";

import { VirtualList } from "./upload-ui";
import { useWorkspace } from "./WorkspaceStore";

const small = "grid size-9 shrink-0 place-items-center rounded-full text-text-secondary hover:bg-selected hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring";
const AUTO_CLOSE_MS = 2500;
const ROW = 52;

type Row = { kind: "head"; id: string; label: string } | { kind: "item"; id: string; item: Q.QueueItem };

/**
 * Upload pop-up: lists only remaining and failed files, closes itself 2.5s after everything uploaded
 * (paused while hovered), and stays as a warning while anything needs attention.
 */
export function UploadTray() {
  const { queue, queueAction, online, bytesPerSecond } = useWorkspace();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState<string | null>(null);
  const [hover, setHover] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const left = useRef(AUTO_CLOSE_MS);

  const items = queue.filter((item) => item.status !== "cancelled");
  const s = Q.stats(items);
  const key = `${s.total}:${s.complete}:${s.failed}:${s.phase}`;
  const done = s.phase === "done";

  // Auto-close only after a clean finish; the countdown pauses while the pointer is over the pop-up.
  useEffect(() => {
    if (!done) {
      left.current = AUTO_CLOSE_MS;
      setLeaving(false);
      return;
    }
    if (hover || dismissed === key) return;
    const started = Date.now();
    const timer = window.setTimeout(() => {
      setLeaving(true);
      window.setTimeout(() => setDismissed(key), 250);
    }, left.current);
    return () => {
      window.clearTimeout(timer);
      left.current = Math.max(0, left.current - (Date.now() - started));
    };
  }, [done, hover, key, dismissed]);

  if (!items.length || dismissed === key) return null;

  const { attention, remaining } = Q.reviewLists(items);
  const moving = s.phase === "active";
  const speed = moving && online ? bytesPerSecond : 0;
  const n = Q.formatCount;
  const title =
    !online && moving ? "Waiting for connection" :
    s.phase === "active" || s.phase === "verifying" ? `Uploading ${n(s.complete)} of ${n(s.total)}` :
    s.phase === "paused" ? `Paused. ${n(s.complete)} of ${n(s.total)} uploaded` :
    s.phase === "partial" ? `${n(s.failed)} need attention` :
    `All ${n(s.total)} photos uploaded`;
  const rows: Row[] = [
    ...(attention.length ? [{ kind: "head" as const, id: "h-a", label: "Needs attention" }, ...attention.map((item) => ({ kind: "item" as const, id: item.id, item }))] : []),
    ...(remaining.length ? [{ kind: "head" as const, id: "h-r", label: "Remaining" }, ...remaining.map((item) => ({ kind: "item" as const, id: item.id, item }))] : []),
  ];
  const showFailed = (item: Q.QueueItem) => void navigate({ to: "/workspace/event/$id/album/upload", params: { id: item.projectId }, hash: `upload-row-${item.id}` });

  return (
    <section
      data-upload-tray
      aria-label="Upload manager"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className={cn(
        "ds-glass fixed inset-x-0 bottom-0 z-50 max-sm:[html[data-upload-bar]_&]:bottom-[calc(64px+env(safe-area-inset-bottom))] max-sm:[html[data-upload-bar]_&]:rounded-b-none overflow-hidden rounded-t-modal pb-[env(safe-area-inset-bottom)] transition-[transform,opacity] duration-200 motion-reduce:transition-none sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[380px] sm:rounded-modal sm:pb-0",
        leaving ? "translate-y-4 opacity-0" : "translate-y-0 opacity-100",
      )}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 pt-3">
        <div className="min-w-0" aria-live="polite">
          <p className="flex items-center gap-2 truncate text-sm font-medium text-foreground">
            {!online && moving ? <WifiOff aria-hidden="true" className="size-4 text-home-attention" /> : null}
            {done ? <CheckCircle2 aria-hidden="true" className="size-4 text-status-ready" /> : null}
            {s.phase === "partial" ? <TriangleAlert aria-hidden="true" className="size-4 text-home-attention" /> : null}
            <span className="truncate">{title}</span>
          </p>
          {speed ? <p className="mt-0.5 truncate text-xs text-text-secondary">{formatBytes(speed)}/s · {Q.formatEta(Q.secondsLeft(s, speed))}</p> : null}
        </div>
        <div className="flex items-center">
          {moving ? <button type="button" className={small} aria-label="Pause all" onClick={() => queueAction("pause")}><Pause aria-hidden="true" className="size-4" /></button> : null}
          {s.paused ? <button type="button" className={small} aria-label="Resume all" onClick={() => queueAction("resume")}><Play aria-hidden="true" className="size-4" /></button> : null}
          {rows.length ? (
            <button type="button" className={small} aria-expanded={open} aria-label={open ? "Collapse upload list" : "Expand upload list"} onClick={() => setOpen((v) => !v)}>
              {open ? <ChevronDown aria-hidden="true" className="size-4" /> : <ChevronUp aria-hidden="true" className="size-4" />}
            </button>
          ) : null}
          {done || s.phase === "partial" ? <button type="button" className={small} aria-label="Close upload pop-up" onClick={() => setDismissed(key)}><X aria-hidden="true" className="size-4" /></button> : null}
        </div>
      </div>
      <div className="px-4 pb-3 pt-2">
        <div className="h-1 overflow-hidden rounded-full bg-border" role="progressbar" aria-label="Overall upload progress" aria-valuenow={s.percent} aria-valuemin={0} aria-valuemax={100}>
          <div className={cn("h-full rounded-full transition-[width] duration-200 ease-linear motion-reduce:transition-none", s.phase === "partial" ? "bg-home-attention" : "bg-home-bronze")} style={{ width: `${s.percent}%` }} />
        </div>
      </div>
      {open && rows.length ? (
        <VirtualList
          items={rows}
          rowHeight={ROW}
          maxHeight={280}
          label="Files still uploading or needing attention"
          className="border-t border-border px-2"
          getKey={(row) => row.id}
          render={(row) =>
            row.kind === "head" ? (
              <p className="flex h-full items-end px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">{row.label}</p>
            ) : (
              <TrayRow item={row.item} onShow={() => showFailed(row.item)} onAction={queueAction} />
            )
          }
        />
      ) : null}
    </section>
  );
}

function TrayRow({ item, onShow, onAction }: { item: Q.QueueItem; onShow: () => void; onAction: (action: "pause" | "resume" | "cancel" | "retry" | "remove", id?: string) => void }) {
  const pct = Math.round((item.sent / Math.max(1, item.size)) * 100);
  const failed = item.status === "failed";
  return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl px-2">
      {failed ? (
        <button type="button" onClick={onShow} className="min-w-0 rounded-md text-left focus-visible:outline-2 focus-visible:outline-ring">
          <span className="block truncate text-[13px] text-foreground">{item.name}</span>
          <span className="block truncate text-[11px] text-home-attention">{Q.shortReason(item.error)}</span>
        </button>
      ) : (
        <div className="min-w-0">
          <p className="truncate text-[13px] text-foreground">{item.name}</p>
          <div className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
            <div className="h-1 overflow-hidden rounded-full bg-border"><div className="h-full bg-home-bronze" style={{ width: `${pct}%` }} /></div>
            <span className="text-[11px] text-text-secondary">{item.status === "verifying" ? "Checking" : item.status === "paused" ? "Paused" : item.status === "queued" ? "Waiting" : `${pct}%`}</span>
          </div>
        </div>
      )}
      <div className="flex">
        {failed ? <button type="button" className={small} aria-label={`Retry ${item.name}`} onClick={() => onAction("retry", item.id)}><RotateCcw aria-hidden="true" className="size-3.5" /></button> : null}
        {item.status === "paused" ? <button type="button" className={small} aria-label={`Resume ${item.name}`} onClick={() => onAction("resume", item.id)}><Play aria-hidden="true" className="size-3.5" /></button> : null}
        {failed ? (
          <button type="button" className={small} aria-label={`Remove ${item.name}`} onClick={() => onAction("remove", item.id)}><X aria-hidden="true" className="size-3.5" /></button>
        ) : item.status !== "verifying" ? (
          <button type="button" className={small} aria-label={`Cancel ${item.name}`} onClick={() => onAction("cancel", item.id)}><X aria-hidden="true" className="size-3.5" /></button>
        ) : null}
      </div>
    </div>
  );
}
