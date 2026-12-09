import { useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookImage, CalendarDays, ClipboardList, Download, History, MapPin, Plus, Radio, Trash2, Mail } from "lucide-react";

import { AppShell, crumbLink, SaveStatus } from "@/components/workspace/AppShell";
import { AssetPicker } from "@/components/workspace/AssetPicker";
import { ProjectStudioCard } from "@/components/workspace/ProjectStudioCard";
import { DownloadDialog } from "@/components/workspace/DownloadDialog";
import { Btn, Card, Chip, Drawer, EmptyState, Field, SmartImage, StatusBadge, inputStyles, textareaStyles } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { isEnabled } from "@/lib/features";
import { pageHead } from "@/lib/seo";
import { coupleName, formatShortDate, relativeTime, type Project, type WeddingDetails } from "@/lib/workspace-model";

export const Route = createFileRoute("/workspace/event/$id/")({
  head: () => pageHead("Event", "One shared record for the couple: album, invitation and Live Share."),
  component: EventWorkspace,
});

function VersionHistory({ project }: { project: Project }) {
  const { now } = useWorkspace();
  const versions = project.album?.experienceVersions ?? [];
  return (
    <Popover>
      <PopoverTrigger className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[13px] text-text-secondary hover:bg-selected hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
        <History aria-hidden="true" className="size-4" /> Version history
      </PopoverTrigger>
      <PopoverContent align="end" className="ds-glass w-72 rounded-2xl border-border p-3 text-foreground">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Published versions</p>
        {versions.length ? (
          <ul className="space-y-1">
            {[...versions].reverse().map((v, i) => (
              <li key={v.version} className="flex items-center justify-between rounded-lg px-2 py-1.5 text-sm">
                <span>v{v.version}{i === 0 ? " · live" : ""}</span>
                <span className="text-xs text-text-muted">{relativeTime(Date.parse(v.at), now)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-text-secondary">Nothing published yet. Each publish becomes a new version that guests see until you update it.</p>
        )}
        <p className="mt-3 border-t border-border pt-2 text-xs text-text-muted">Draft last saved {relativeTime(project.updatedAt, now)}</p>
      </PopoverContent>
    </Popover>
  );
}

function DetailsDrawer({ project, open, onOpenChange }: { project: Project; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { updateProject, setWeddingDate, media, log } = useWorkspace();
  const [picker, setPicker] = useState(false);
  const d = project.details;
  const set = (patch: Partial<WeddingDetails>) => updateProject(project.id, (p) => ({ ...p, details: { ...p.details, ...patch } }));
  const photos = media.filter((asset) => d.couplePhotoIds.includes(asset.id));
  return (
    <Drawer open={open} onOpenChange={(next) => { if (!next) log("edited", `Wedding details updated · ${coupleName(project)}`, project.id); onOpenChange(next); }} title="Wedding details" description="Nothing here is required. Features ask for what they need, when they need it.">
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Partner 1"><input className={inputStyles} value={project.partner1} onChange={(e) => updateProject(project.id, (p) => ({ ...p, partner1: e.target.value }))} /></Field>
          <Field label="Partner 2"><input className={inputStyles} value={project.partner2} onChange={(e) => updateProject(project.id, (p) => ({ ...p, partner2: e.target.value }))} /></Field>
        </div>
        <Field label="Wedding date" hint="Linked products update their date. Custom designs stay as they are.">
          <input type="date" className={inputStyles} value={project.date} onChange={(e) => setWeddingDate(project.id, e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Family of partner 1"><input className={inputStyles} value={d.familyA} onChange={(e) => set({ familyA: e.target.value })} /></Field>
          <Field label="Family of partner 2"><input className={inputStyles} value={d.familyB} onChange={(e) => set({ familyB: e.target.value })} /></Field>
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-text-secondary">Functions</span>
            <button type="button" className="min-h-9 text-[13px] text-accent-text hover:underline" onClick={() => set({ functions: [...d.functions, { id: `f-${Date.now()}`, name: "", date: project.date, time: "", venue: "" }] })}>+ Add function</button>
          </div>
          {d.functions.length ? (
            <ul className="space-y-2">
              {d.functions.map((f) => {
                const patch = (change: Partial<typeof f>) => set({ functions: d.functions.map((x) => (x.id === f.id ? { ...x, ...change } : x)) });
                return (
                  <li key={f.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-xl border border-border bg-panel p-2.5">
                    <div className="grid min-w-0 gap-2">
                      <input aria-label="Function name" placeholder="Mehendi, Nikah…" className={inputStyles} value={f.name} onChange={(e) => patch({ name: e.target.value })} />
                      <div className="grid grid-cols-2 gap-2">
                        <input aria-label="Function date" type="date" className={inputStyles} value={f.date} onChange={(e) => patch({ date: e.target.value })} />
                        <input aria-label="Function time" type="time" className={inputStyles} value={f.time} onChange={(e) => patch({ time: e.target.value })} />
                      </div>
                      <input aria-label="Function venue" placeholder="Venue" className={inputStyles} value={f.venue} onChange={(e) => patch({ venue: e.target.value })} />
                    </div>
                    <button type="button" aria-label={`Remove ${f.name || "function"}`} onClick={() => set({ functions: d.functions.filter((x) => x.id !== f.id) })} className="grid size-10 place-items-center rounded-full text-text-secondary hover:bg-selected hover:text-status-failed"><Trash2 aria-hidden="true" className="size-4" /></button>
                  </li>
                );
              })}
            </ul>
          ) : <p className="text-[13px] text-text-muted">No functions yet.</p>}
        </div>
        <Field label="Main venue"><input className={inputStyles} value={d.venue} onChange={(e) => set({ venue: e.target.value })} /></Field>
        <Field label="Map link"><input className={inputStyles} inputMode="url" placeholder="https://maps.google.com/…" value={d.mapLink} onChange={(e) => set({ mapLink: e.target.value })} /></Field>
        <div>
          <span className="mb-2 block text-xs font-medium text-text-secondary">Couple photos</span>
          <div className="flex flex-wrap gap-2">
            {photos.map((asset) => <img key={asset.id} src={asset.url} alt={asset.name} className="size-16 rounded-xl border border-border object-cover" />)}
            <button type="button" onClick={() => setPicker(true)} className="grid size-16 place-items-center rounded-xl border border-dashed border-border-strong text-text-secondary hover:bg-selected" aria-label="Choose couple photos"><Plus aria-hidden="true" className="size-5" /></button>
          </div>
        </div>
        <Field label="Contacts"><textarea className={textareaStyles} placeholder="Names and phone numbers" value={d.contacts} onChange={(e) => set({ contacts: e.target.value })} /></Field>
      </div>
      <AssetPicker open={picker} onOpenChange={setPicker} multiple category="Wedding Photos" title="Couple photos" onPick={(assets) => set({ couplePhotoIds: [...new Set([...d.couplePhotoIds, ...assets.map((a) => a.id)])] })} />
    </Drawer>
  );
}

function ProductCard({ title, icon: Icon, body, soon, action }: { title: string; icon: typeof BookImage; body: string; soon?: boolean; action?: ReactNode }) {
  return (
    <Card interactive={!soon} className="flex min-h-[220px] flex-col p-6">
      <span className="grid size-12 place-items-center rounded-full bg-selected text-accent-text"><Icon aria-hidden="true" className="size-5" strokeWidth={1.4} /></span>
      <h2 className="mt-4 font-display text-[30px] leading-none text-foreground">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-text-secondary">{body}</p>
      <div className="mt-auto pt-5">{soon ? <Chip tone="soon">Coming soon</Chip> : action}</div>
    </Card>
  );
}

function EventWorkspace() {
  const { id } = Route.useParams();
  const { project: find, queue, invitations } = useWorkspace();
  const project = find(id);
  const [drawer, setDrawer] = useState(false);
  const [download, setDownload] = useState(false);

  if (!project) {
    return (
      <AppShell crumbs={[<Link key="w" to="/workspace" className={crumbLink}>Home</Link>, "Not found"]}>
        <EmptyState icon={CalendarDays} title="This event isn’t here" body="It may have been deleted, or the demo data was reset." action={<Btn asChild><Link to="/albums">See all projects</Link></Btn>} />
      </AppShell>
    );
  }

  const name = coupleName(project);
  const verified = queue.filter((item) => item.projectId === id && item.status === "complete").length;
  const albumPhotos = project.album?.uploads.length ?? 0;
  const invites = invitations.filter((i) => i.projectId === id).length;
  const album =
    project.album ? (
      <Btn asChild><Link to="/workspace/event/$id/album" params={{ id }}>Continue editing</Link></Btn>
    ) : verified ? (
      <Btn asChild><Link to="/workspace/event/$id/album" params={{ id }} search={{ step: "build" }}>Build album</Link></Btn>
    ) : (
      <Btn asChild><Link to="/workspace/event/$id/album/upload" params={{ id }}>Upload photos</Link></Btn>
    );

  return (
    <AppShell crumbs={[<Link key="w" to="/workspace" className={crumbLink}>Home</Link>, <Link key="e" to="/albums" className={crumbLink}>Event</Link>, name]}>
      <Card className="mb-8 grid gap-5 overflow-hidden p-4 sm:grid-cols-[180px_minmax(0,1fr)] sm:p-5">
        <SmartImage src={project.cover} alt={`Cover for ${name}`} className="aspect-[4/3] w-full rounded-xl sm:aspect-square" priority />
        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={project.status} />
            <SaveStatus />
          </div>
          <h1 className="mt-3 truncate font-display text-[40px] leading-tight text-foreground sm:text-[48px]">{name}</h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-text-secondary">{project.date ? <><CalendarDays aria-hidden="true" className="size-4" />{formatShortDate(project.date)}</> : null}{project.details.venue ? <><MapPin aria-hidden="true" className="ml-2 size-4" />{project.details.venue}</> : null}</p>
          <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
            <Btn variant="secondary" onClick={() => setDrawer(true)}><ClipboardList aria-hidden="true" />Wedding details</Btn>
            <VersionHistory project={project} />
            <Btn variant="secondary" onClick={() => setDownload(true)}><Download aria-hidden="true" />Download files</Btn>
          </div>
        </div>
      </Card>

      <ProjectStudioCard project={project} />

      <section aria-label="Products" className="grid gap-5 md:grid-cols-3">
        <ProductCard
          title="Album"
          icon={BookImage}
          body={project.album ? `${albumPhotos} photo${albumPhotos === 1 ? "" : "s"} · ${project.album.experienceVersions.length ? `v${project.album.experienceVersions.length} live` : "draft"}` : verified ? `${verified} verified file${verified === 1 ? "" : "s"} ready to build.` : "Upload the day’s photos, then design the album and its experience."}
          action={album}
        />
        <ProductCard
          title="Invitation"
          icon={Mail}
          body={invites ? `${invites} invitation${invites === 1 ? "" : "s"} · website, card or video from the same details.` : "Website, card or video invitations that use the same names, date and events."}
          soon={!isEnabled("invitation")}
          action={<Btn asChild><Link to="/workspace/event/$id/invite" params={{ id }}>{invites ? "Open invitations" : "Create invitation"}</Link></Btn>}
        />
        <ProductCard title="Live Share" icon={Radio} body="Share photos with guests while the celebration is still happening." soon={!isEnabled("liveEvent")} />
      </section>
      <DetailsDrawer project={project} open={drawer} onOpenChange={setDrawer} />
      <DownloadDialog project={project} open={download} onOpenChange={setDownload} />
    </AppShell>
  );
}
