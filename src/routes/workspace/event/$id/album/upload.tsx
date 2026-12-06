import { useEffect, useRef, useState, type DragEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Check, FolderOpen, Image as ImageIcon, Layers, Plus, RotateCcw, Sparkles, Square, TriangleAlert, UploadCloud, X } from "lucide-react";
import { toast } from "sonner";
import { LimitNotice } from "@/components/plan/LimitNotice";

import { AppShell, crumbLink } from "@/components/workspace/AppShell";
import { Btn, Card, Chip, EmptyState, Field, inputStyles } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { Switch } from "@/components/ui/switch";
import { pageHead } from "@/lib/seo";
import * as Q from "@/lib/upload-queue";
import { coupleName, formatBytes } from "@/lib/workspace-model";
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
  const failed = items.filter((item) => item.status === "failed");

  return (
    <AppShell crumbs={[<Link key="w" to="/workspace" className={crumbLink}>Home</Link>, <Link key="e" to="/workspace/event/$id" params={{ id }} className={crumbLink}>{coupleName(project)}</Link>, "Album upload"]}>
      <h1 className="font-display text-[40px] leading-tight text-foreground">Upload the day</h1>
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

      {items.length ? (
        <section aria-label="Review files" className="mt-10">
          <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <h2 className="font-display text-[28px] text-foreground">Review</h2>
            <label className="flex min-h-11 items-center gap-3 text-[13px] text-text-secondary">
              <Switch checked={chime} onCheckedChange={setChime} aria-label="Play a chime when uploads finish" />
              <span className="hidden sm:inline">Chime when finished</span>
            </label>
          </div>
          {events.map((event) => {
            const mine = items.filter((item) => item.event === event);
            if (!mine.length) return null;
            return (
              <div key={event} className="mb-6">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">{event} · {mine.length}</p>
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                  {mine.map((item) => (
                    <li key={item.id} className="overflow-hidden rounded-xl border border-border bg-panel">
                      <div className="relative aspect-square bg-cream">
                        {item.type.startsWith("image/") ? <img src={item.url} alt={item.name} className="size-full object-cover" loading="lazy" /> : <span className="grid size-full place-items-center text-xs text-text-secondary">Video</span>}
                        {item.status === "complete" ? <span className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-status-ready text-white"><Check aria-label="Verified" className="size-3.5" /></span> : null}
                        {item.status === "failed" ? <span className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-status-failed text-white"><TriangleAlert aria-label="Failed" className="size-3.5" /></span> : null}
                        {item.status !== "complete" && item.status !== "failed" ? <div className="absolute inset-x-0 bottom-0 h-1 bg-border"><div className="h-full bg-status-sending" style={{ width: `${Math.round((item.sent / item.size) * 100)}%` }} /></div> : null}
                      </div>
                      <div className="p-2">
                        <p className="truncate text-[11px] text-text-secondary">{item.name}</p>
                        {plan.mode === "multiple" && plan.events.length > 1 ? (
                          <select aria-label={`Move ${item.name} to event`} value={item.event} onChange={(e) => moveUpload(item.id, e.target.value)} className="mt-1 h-8 w-full rounded-lg border border-border bg-panel px-1.5 text-[11px]">
                            {plan.events.map((e) => <option key={e} value={e}>{e}</option>)}
                          </select>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </section>
      ) : null}

      {failed.length && !s.remaining ? (
        <Card className="mt-6 border-status-failed/40 p-5">
          <p className="flex items-center gap-2 text-sm font-medium text-foreground"><TriangleAlert aria-hidden="true" className="size-4 text-status-failed" />{failed.length} file{failed.length === 1 ? "" : "s"} couldn’t be verified</p>
          <ul className="mt-2 space-y-1 text-[13px] text-text-secondary">{failed.map((f) => <li key={f.id}>{f.name} — {f.error}</li>)}</ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Btn variant="secondary" onClick={() => queueAction("retry")}><RotateCcw aria-hidden="true" />Retry all</Btn>
            {s.complete ? <Btn onClick={() => void navigate({ to: "/workspace/event/$id/album", params: { id }, search: { step: "build" } })}>Continue with {s.complete} verified<ArrowRight aria-hidden="true" /></Btn> : null}
          </div>
        </Card>
      ) : null}

      {done ? (
        <Card className="ds-enter mt-8 flex flex-col items-center px-6 py-10 text-center">
          <span className="ds-success grid size-16 place-items-center rounded-full bg-primary text-primary-foreground"><Check aria-hidden="true" className="size-8" strokeWidth={2} /></span>
          <h2 className="mt-5 font-display text-[34px] leading-tight text-foreground">Everything is uploaded</h2>
          <p className="mt-1 text-sm text-text-secondary">{s.total} file{s.total === 1 ? "" : "s"} · {formatBytes(s.totalBytes)} · every file verified</p>
          <Btn className="mt-4" onClick={() => void navigate({ to: "/workspace/event/$id/album", params: { id }, search: { step: "build" } })}>Continue to Build Album<ArrowRight aria-hidden="true" /></Btn>
        </Card>
      ) : null}
    </AppShell>
  );
}
