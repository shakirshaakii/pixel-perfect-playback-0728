import { useEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import { createFileRoute, Link, useLocation, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Bell, BellOff, Check, FolderOpen, Image as ImageIcon, Layers, Pause, Play, Plus, RotateCcw, Sparkles, Square, Trash2, UploadCloud, X } from "lucide-react";
import { toast } from "sonner";
import { LimitNotice } from "@/components/plan/LimitNotice";

import { AppShell, crumbLink } from "@/components/workspace/AppShell";
import { Btn, Card, Chip, EmptyState, Field, inputStyles } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Thumb, VirtualList } from "@/components/workspace/upload-ui";
import { pageHead } from "@/lib/seo";
import * as Q from "@/lib/upload-queue";
import { coupleName, formatBytes } from "@/lib/workspace-model";

type QueueAction = "pause" | "resume" | "cancel" | "retry" | "remove";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/workspace/event/$id/album/upload")({
  head: () => pageHead("Upload photos", "Upload the day’s photos, event by event, then build the album."),
  component: AlbumUpload,
});

const suggestions = ["Mehendi", "Haldi", "Nikah", "Wedding", "Reception"];

function playChime() {
  const Ctx = window.AudioContext;
  if (!Ctx) return;
  const ctx = new Ctx();
  [659.25, 987.77].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    osc.type = "sine";
    const t = ctx.currentTime + i * 0.14;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.12, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 1.3);
  });
  window.setTimeout(() => void ctx.close(), 1800);
}

function DropZone({ event, onFiles, onSamples, compact }: { event: string; onFiles: (files: File[]) => void; onSamples: () => void; compact?: boolean }) {
  const files = useRef<HTMLInputElement>(null);
  const folder = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const drop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDrag(false);
    onFiles(Array.from(e.dataTransfer.files));
  };
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={drop}
      className={cn("rounded-card border border-dashed text-center transition-colors motion-reduce:transition-none", drag ? "border-primary bg-selected" : "border-border-strong bg-panel", compact ? "px-4 py-6" : "px-6 py-12")}
    >
      <UploadCloud aria-hidden="true" className="mx-auto size-7 text-accent-text" strokeWidth={1.4} />
      <p className={cn("mt-3 font-display text-foreground", compact ? "text-[20px]" : "text-[26px]")}>Drop {event} photos and videos here</p>
      <p className="mt-1 text-xs text-text-secondary">Photos and videos · drag a whole folder or choose files</p>
      <div className="mt-4 flex flex-col items-center justify-center gap-2 sm:flex-row">
        <Btn onClick={() => files.current?.click()}><ImageIcon aria-hidden="true" />Choose files</Btn>
        <Btn variant="secondary" onClick={() => folder.current?.click()}><FolderOpen aria-hidden="true" />Choose a folder</Btn>
        <Btn variant="ghost" onClick={onSamples}><Sparkles aria-hidden="true" />Add sample photos</Btn>
      </div>
      <LimitNotice kind="upload" className="mx-auto mt-4 max-w-md text-left" />
      <input ref={files} type="file" multiple accept="image/*,video/*" className="sr-only" aria-label={`Choose files for ${event}`} onChange={(e) => { onFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
      <input ref={folder} type="file" multiple className="sr-only" aria-label={`Choose a folder for ${event}`} {...{ webkitdirectory: "" }} onChange={(e) => { onFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
    </div>
  );
}

function AlbumUpload() {
  const { id } = Route.useParams();
  const { project: find, updateProject, enqueue, enqueueSamples, queue, queueAction, moveUpload, uploadChime: chime, setUploadChime: setChime } = useWorkspace();
  const navigate = useNavigate();
  const project = find(id);
  const [newEvent, setNewEvent] = useState("");
  const chimed = useRef(false);

  const items = queue.filter((item) => item.projectId === id && item.status !== "cancelled");
  const s = Q.stats(items);
  const done = s.phase === "done" && s.total > 0;

  useEffect(() => {
    if (done && chime && !chimed.current) {
      chimed.current = true;
      playChime();
    }
    if (!done) chimed.current = false;
  }, [done, chime]);

  if (!project) {
    return (
      <AppShell crumbs={[<Link key="w" to="/workspace" className={crumbLink}>Home</Link>, "Not found"]}>
        <EmptyState icon={UploadCloud} title="This event isn’t here" body="It may have been deleted, or the demo data was reset." action={<Btn asChild><Link to="/albums">See all projects</Link></Btn>} />
      </AppShell>
    );
  }

  const plan = project.upload;
  const setPlan = (patch: Partial<typeof plan>) => updateProject(id, (p) => ({ ...p, upload: { ...p.upload, ...patch } }));
  const add = (event: string, files: File[]) => {
    const ok = files.filter((file) => Q.isSupportedType(file.type));
    const skipped = files.length - ok.length;
    if (ok.length) enqueue(id, event, ok);
    if (skipped) toast(`Skipped ${skipped} file${skipped === 1 ? "" : "s"} that aren’t photos or videos.`);
  };
  const addEvent = (name: string) => {
    const clean = name.trim();
    if (!clean || plan.events.some((e) => e.toLowerCase() === clean.toLowerCase())) return;
    setPlan({ events: [...plan.events, clean] });
    setNewEvent("");
  };
  const events = plan.mode === "single" ? [plan.events[0] ?? "Wedding"] : plan.events;
  const finished = s.total > 0 && (s.phase === "done" || s.phase === "partial");
  const openAlbum = () => void navigate({ to: "/workspace/event/$id/album", params: { id }, search: { step: "build" } });
  const retryFailed = () => items.filter((item) => item.status === "failed").forEach((item) => queueAction("retry", item.id));

  return (
    <AppShell crumbs={[<Link key="w" to="/workspace" className={crumbLink}>Home</Link>, <Link key="e" to="/workspace/event/$id" params={{ id }} className={crumbLink}>{coupleName(project)}</Link>, "Album upload"]}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <h1 className="font-display text-[40px] leading-tight text-foreground">Upload the day</h1>
        {finished ? <Btn size="sm" variant="secondary" className="mt-2" onClick={openAlbum}>Open album<ArrowRight aria-hidden="true" /></Btn> : null}
      </div>
      <p className="mt-1 text-sm text-text-secondary">Choose how the album is organised. You can add more files later.</p>

      <div role="radiogroup" aria-label="How many events" className="mt-6 grid gap-4 sm:grid-cols-2">
        {([
          { id: "single", title: "Single event", body: "One day, one set of photos.", icon: Square },
          { id: "multiple", title: "Multiple events", body: "Mehendi, Nikah, Reception — each its own folder.", icon: Layers },
        ] as const).map((option) => {
          const on = plan.mode === option.id;
          return (
            <button key={option.id} type="button" role="radio" aria-checked={on} onClick={() => setPlan({ mode: option.id, events: option.id === "single" ? [plan.events[0] ?? "Wedding"] : plan.events.length ? plan.events : ["Wedding"] })}
              className={cn("ds-lift flex items-center gap-4 rounded-card border bg-panel p-5 text-left focus-visible:outline-2 focus-visible:outline-ring", on ? "border-primary ring-2 ring-primary ring-offset-2 ring-offset-background" : "border-border")}>
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-selected text-accent-text"><option.icon aria-hidden="true" className="size-5" strokeWidth={1.4} /></span>
              <span className="min-w-0">
                <span className="block font-display text-[26px] leading-tight text-foreground">{option.title}</span>
                <span className="block text-sm text-text-secondary">{option.body}</span>
              </span>
            </button>
          );
        })}
      </div>

      {plan.mode === "single" ? (
        <div className="mt-8 space-y-4">
          <Field label="Event name"><input className={cn(inputStyles, "max-w-sm")} value={plan.events[0] ?? ""} onChange={(e) => setPlan({ events: [e.target.value] })} placeholder="Wedding" /></Field>
          <DropZone event={events[0] || "Wedding"} onFiles={(f) => add(events[0] || "Wedding", f)} onSamples={() => enqueueSamples(id, events[0] || "Wedding")} />
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          <Card className="p-4">
            <p className="mb-3 text-xs font-medium text-text-secondary">Event folders</p>
            <div className="flex flex-wrap items-center gap-2">
              {plan.events.map((event) => (
                <span key={event} className="inline-flex h-9 items-center gap-1 rounded-full border border-primary bg-selected pl-3 pr-1 text-[13px] text-foreground">
                  {event}
                  <button type="button" aria-label={`Remove ${event}`} onClick={() => setPlan({ events: plan.events.filter((e) => e !== event) })} disabled={items.some((i) => i.event === event)} className="grid size-7 place-items-center rounded-full text-text-secondary hover:text-foreground disabled:opacity-30"><X aria-hidden="true" className="size-3.5" /></button>
                </span>
              ))}
              {suggestions.filter((sug) => !plan.events.includes(sug)).map((sug) => <Chip key={sug} onClick={() => addEvent(sug)}>+ {sug}</Chip>)}
              <form onSubmit={(e) => { e.preventDefault(); addEvent(newEvent); }} className="flex items-center gap-1">
                <input aria-label="Custom event name" placeholder="Custom name" value={newEvent} onChange={(e) => setNewEvent(e.target.value)} className="h-9 w-36 rounded-full border border-border bg-panel px-3 text-[13px] focus-visible:outline-2 focus-visible:outline-ring" />
                <button type="submit" aria-label="Add event" className="grid size-9 place-items-center rounded-full border border-border text-text-secondary hover:bg-selected"><Plus aria-hidden="true" className="size-4" /></button>
              </form>
            </div>
          </Card>
          <div className="grid gap-4 lg:grid-cols-2">
            {plan.events.map((event) => {
              const mine = items.filter((item) => item.event === event);
              return (
                <Card key={event} className="p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="font-display text-[24px] text-foreground">{event}</h2>
                    <span className="text-xs text-text-secondary">{mine.length} file{mine.length === 1 ? "" : "s"}</span>
                  </div>
                  <DropZone compact event={event} onFiles={(f) => add(event, f)} onSamples={() => enqueueSamples(id, event)} />
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {items.length ? <ReviewSection projectId={id} items={items} events={events} multiple={plan.mode === "multiple" && plan.events.length > 1} allEvents={plan.events} onMove={moveUpload} onAction={queueAction} /> : null}

      {items.length ? <StickyBar stats={s} chime={chime} setChime={setChime} onOpen={openAlbum} onPause={() => queueAction("pause")} onResume={() => queueAction("resume")} onRetryFailed={retryFailed} /> : null}
    </AppShell>
  );
}

const n = Q.formatCount;
const VISIBLE_UPLOADING = 8;

function FileRow({ item, highlighted, children, detail }: { item: Q.QueueItem; highlighted?: boolean; children?: ReactNode; detail: ReactNode }) {
  return (
    <div id={`upload-row-${item.id}`} className={cn("grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-panel px-3 py-2 transition-colors duration-200 motion-reduce:transition-none", highlighted ? "border-home-attention ring-2 ring-home-attention/40" : "border-border")}>
      <Thumb item={item} />
      <div className="min-w-0">
        <p className="truncate text-[13px] text-foreground">{item.name}</p>
        {detail}
      </div>
      <div className="flex items-center gap-1">{children}</div>
    </div>
  );
}

function ReviewSection({ projectId, items, events, multiple, allEvents, onMove, onAction }: { projectId: string; items: Q.QueueItem[]; events: string[]; multiple: boolean; allEvents: string[]; onMove: (id: string, event: string) => void; onAction: (action: QueueAction, id?: string) => void }) {
  const { attention, remaining } = Q.reviewLists(items);
  const complete = items.filter((item) => item.status === "complete");
  const [showUploaded, setShowUploaded] = useState(false);
  const { hash } = useLocation();
  const [flash, setFlash] = useState<string | null>(null);

  // Tray "click a failed file": scroll to it here and highlight it briefly.
  useEffect(() => {
    if (!hash.startsWith("upload-row-")) return;
    const el = document.getElementById(hash);
    if (!el) return;
    el.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    setFlash(hash.slice("upload-row-".length));
    const t = window.setTimeout(() => setFlash(null), 2000);
    return () => window.clearTimeout(t);
  }, [hash, attention.length]);

  const heading = attention.length ? "Needs attention" : remaining.length ? "Uploading" : null;
  const counts = Q.completeByEvent(items, events).filter((c) => c.count > 0);
  const moveSelect = (item: Q.QueueItem) =>
    multiple ? (
      <select aria-label={`Move ${item.name} to event`} value={item.event} onChange={(e) => onMove(item.id, e.target.value)} className="h-8 rounded-lg border border-border bg-panel px-1.5 text-[11px]">
        {allEvents.map((e) => <option key={e} value={e}>{e}</option>)}
      </select>
    ) : null;

  return (
    <section aria-label="Review files" className="mt-10" data-project={projectId}>
      {heading ? <h2 className="mb-3 font-display text-[28px] text-foreground">{heading}</h2> : null}

      {attention.length ? (
        <div className="mb-6">
          <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
            <p className="text-[13px] text-home-attention">{n(attention.length)} need attention</p>
            <div className="flex gap-1">
              <Btn size="sm" variant="secondary" onClick={() => attention.forEach((item) => onAction("retry", item.id))}><RotateCcw aria-hidden="true" />Retry all</Btn>
              <Btn size="sm" variant="ghost" onClick={() => attention.forEach((item) => onAction("remove", item.id))}><Trash2 aria-hidden="true" />Remove all</Btn>
            </div>
          </div>
          <VirtualList
            items={attention}
            rowHeight={64}
            maxHeight={64 * 8}
            getKey={(item) => item.id}
            render={(item) => (
              <div className="pb-2">
                <FileRow item={item} highlighted={flash === item.id} detail={<p className="truncate text-[11px] text-home-attention">{multiple ? `${item.event} · ` : ""}{Q.shortReason(item.error)}</p>}>
                  <Btn size="sm" variant="secondary" onClick={() => onAction("retry", item.id)}>Retry</Btn>
                  <Btn size="sm" variant="ghost" onClick={() => onAction("remove", item.id)}>Remove</Btn>
                </FileRow>
              </div>
            )}
          />
        </div>
      ) : null}

      {remaining.length ? (
        <div className="mb-6">
          {attention.length ? <p className="mb-2 font-display text-[22px] text-foreground">Uploading</p> : null}
          <ul className="space-y-2">
            {remaining.slice(0, VISIBLE_UPLOADING).map((item) => {
              const pct = Math.round((item.sent / Math.max(1, item.size)) * 100);
              return (
                <li key={item.id}>
                  <FileRow item={item} detail={
                    <div className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                      <div className="h-1 overflow-hidden rounded-full bg-border"><div className="h-full bg-home-bronze" style={{ width: `${pct}%` }} /></div>
                      <span className="text-[11px] text-text-secondary">{formatBytes(item.size)}{multiple ? ` · ${item.event}` : ""}</span>
                    </div>
                  }>{moveSelect(item)}</FileRow>
                </li>
              );
            })}
          </ul>
          {remaining.length > VISIBLE_UPLOADING ? <p className="mt-2 text-[13px] text-text-secondary">+ {n(remaining.length - VISIBLE_UPLOADING)} more waiting</p> : null}
        </div>
      ) : null}

      {complete.length ? (
        <div className="ds-enter">
          {!heading ? (
            <p className="text-sm text-text-secondary">
              {n(complete.length)} photos uploaded to {events.length === 1 ? events[0] : "this album"}{" "}
              <button type="button" aria-expanded={showUploaded} onClick={() => setShowUploaded((v) => !v)} className="font-medium text-home-bronze underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                {showUploaded ? "Hide uploaded photos" : "View uploaded photos"}
              </button>
            </p>
          ) : (
            <button type="button" aria-expanded={showUploaded} onClick={() => setShowUploaded((v) => !v)} className="text-[13px] font-medium text-home-bronze underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
              {showUploaded ? "Hide uploaded photos" : `View ${n(complete.length)} uploaded photos`}
            </button>
          )}
          {multiple && counts.length ? (
            <div className="mt-3 flex flex-wrap gap-2">{counts.map((c) => <span key={c.event} className="rounded-full bg-home-bronze-soft px-3 py-1 text-[12px] text-home-ink">{c.event} · {n(c.count)}</span>)}</div>
          ) : null}
          {showUploaded ? (
            <VirtualList
              items={complete}
              rowHeight={64}
              maxHeight={420}
              label="Uploaded photos"
              className="mt-3 rounded-card border border-border p-2"
              getKey={(item) => item.id}
              render={(item) => (
                <div className="pb-2">
                  <FileRow item={item} detail={<p className="truncate text-[11px] text-text-secondary">{formatBytes(item.size)}{multiple ? ` · ${item.event}` : ""}</p>}>
                    {moveSelect(item)}
                    <Check aria-label="Verified" className="size-4 text-status-ready" />
                  </FileRow>
                </div>
              )}
            />
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function StickyBar({ stats: s, chime, setChime, onOpen, onPause, onResume, onRetryFailed }: { stats: Q.QueueStats; chime: boolean; setChime: (on: boolean) => void; onOpen: () => void; onPause: () => void; onResume: () => void; onRetryFailed: () => void }) {
  const openRef = useRef<HTMLButtonElement>(null);
  const done = s.phase === "done";
  const partial = s.phase === "partial";
  const paused = s.phase === "paused";
  const busy = !done && !partial;
  useEffect(() => {
    if (done) openRef.current?.focus();
  }, [done]);
  // Lets the upload pop-up sit above this bar on phones.
  useEffect(() => {
    document.documentElement.dataset["uploadBar"] = "1";
    return () => {
      delete document.documentElement.dataset["uploadBar"];
    };
  }, []);
  const primary = "inline-flex h-12 shrink-0 items-center gap-2 rounded-[14px] bg-home-bronze px-5 text-[15px] font-semibold text-home-on-bronze focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 max-sm:h-11 max-sm:px-4";
  return (
    <TooltipProvider delayDuration={200}>
    <div className="sticky bottom-0 z-30 -mx-4 mt-10 border-t border-home-line bg-home-surface pb-[env(safe-area-inset-bottom)] shadow-home-bar sm:-mx-8">
      <div className="mx-auto grid h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 sm:h-[72px] sm:px-6">
        <div className="min-w-0" aria-live="polite">
          {done ? (
            <p className="flex items-center gap-2 truncate text-sm font-medium text-home-ink"><Check aria-hidden="true" className="size-4 shrink-0 text-home-pill-live-ink" />All {n(s.total)} photos uploaded</p>
          ) : partial ? (
            <p className="truncate text-sm font-medium text-home-attention">{n(s.complete)} uploaded · {n(s.failed)} need attention</p>
          ) : (
            <>
              <p className="truncate text-sm font-medium text-home-ink">{paused ? `Paused. ${n(s.complete)} of ${n(s.total)} uploaded` : `Uploading ${n(s.complete)} of ${n(s.total)}`}</p>
              <div className="mt-1.5 h-1 max-w-xs overflow-hidden rounded-full bg-home-line" role="progressbar" aria-label="Upload progress" aria-valuenow={s.percent} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full bg-home-bronze transition-[width] duration-200 motion-reduce:transition-none" style={{ width: `${s.percent}%` }} />
              </div>
            </>
          )}
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" aria-pressed={chime} aria-label="Chime when finished" onClick={() => setChime(!chime)} className="grid size-11 place-items-center rounded-full text-home-ink-muted hover:bg-home-row-hover focus-visible:outline-2 focus-visible:outline-ring">
                {chime ? <Bell aria-hidden="true" className="size-4 text-home-bronze" /> : <BellOff aria-hidden="true" className="size-4" />}
              </button>
            </TooltipTrigger>
            <TooltipContent>Chime when finished</TooltipContent>
          </Tooltip>
          {busy ? (
            <Btn variant="ghost" className="max-sm:hidden" onClick={paused ? onResume : onPause}>{paused ? <><Play aria-hidden="true" />Resume</> : <><Pause aria-hidden="true" />Pause</>}</Btn>
          ) : null}
          {busy ? (
            <button type="button" aria-label={paused ? "Resume" : "Pause"} onClick={paused ? onResume : onPause} className="grid size-11 place-items-center rounded-full text-home-ink-muted sm:hidden">{paused ? <Play aria-hidden="true" className="size-4" /> : <Pause aria-hidden="true" className="size-4" />}</button>
          ) : null}
          {partial ? <Btn variant="secondary" onClick={onRetryFailed}><RotateCcw aria-hidden="true" />Retry {n(s.failed)} failed</Btn> : null}
          {busy ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <span tabIndex={0} className="rounded-[14px] focus-visible:outline-2 focus-visible:outline-ring"><button type="button" disabled className={primary}>Open album<ArrowRight aria-hidden="true" className="size-4" /></button></span>
              </TooltipTrigger>
              <TooltipContent>Available when uploading finishes</TooltipContent>
            </Tooltip>
          ) : (
            <div className="flex flex-col items-end">
              <button ref={openRef} type="button" onClick={onOpen} className={primary}>Open album<ArrowRight aria-hidden="true" className="size-4" /></button>
              {partial ? <span className="mt-0.5 hidden text-[11px] text-home-ink-muted sm:block">{n(s.failed)} photo{s.failed === 1 ? " is" : "s are"} not included</span> : null}
            </div>
          )}
        </div>
      </div>
    </div>
    </TooltipProvider>
  );
}
