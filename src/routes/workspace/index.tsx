import { useEffect, useState, type ReactNode } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { BarChart3, Briefcase, CalendarHeart, Clapperboard, ExternalLink, Globe, Image as ImageIcon, Mail, MoreHorizontal, Plus, Radio, Sparkles } from "lucide-react";

import { AppShell } from "@/components/workspace/AppShell";
import { Btn, Chip, EmptyState, SmartImage, StatusBadge } from "@/components/workspace/kit";
import { ProjectMenu } from "@/components/workspace/ProjectCard";
import { WeddingPicker, WeddingPickerPanel, type PickerProduct } from "@/components/workspace/WeddingPicker";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { isEnabled } from "@/lib/features";
import { eventDateLabel, recentItems, type RecentItem } from "@/lib/home-model";
import { invitationTitle } from "@/lib/invitation/model";
import { pageHead } from "@/lib/seo";
import { coupleName, greeting, relativeTime } from "@/lib/workspace-model";


export const Route = createFileRoute("/workspace/")({
  head: () => pageHead("Home", "Start an album, invitation or website, and pick up your latest work."),
  component: Home,
});

type Shortcut = { id: string; title: string; body: string; icon: typeof Globe } & ({ picker: PickerProduct } | { to: "/live-event" | "/website" | "/business" | "/analytics"; soon?: boolean });

const shortcuts: Shortcut[] = [
  { id: "album", title: "Album", body: "Upload and design a gallery", icon: ImageIcon, picker: "album" },
  { id: "invitation", title: "Invitation", body: "Website, card or video invite", icon: CalendarHeart, picker: "invitation" },
  { id: "live", title: "Live Event", body: "Share photos on the day", icon: Radio, to: "/live-event", soon: !isEnabled("liveEvent") },
  { id: "website", title: "Website", body: "Pick a studio site template", icon: Globe, to: "/website" },
  { id: "business", title: "Business", body: "Bookings and free dates", icon: Briefcase, to: "/business" },
  { id: "analytics", title: "Analytics", body: "Plan, storage and credits", icon: BarChart3, to: "/analytics" },
];

const shortcutStyles = "group flex min-h-11 w-full min-w-0 items-start gap-3 rounded-2xl p-3 text-left transition-colors hover:bg-selected focus-visible:outline-2 focus-visible:outline-ring lg:flex-col lg:gap-2.5 lg:p-4";

function ShortcutBody({ s }: { s: Shortcut }) {
  const Icon = s.icon;
  return (
    <>
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-selected text-accent-text transition-colors group-hover:bg-panel"><Icon aria-hidden="true" className="size-[18px]" strokeWidth={1.5} /></span>
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">{s.title}{"soon" in s && s.soon ? <Chip tone="soon" className="h-5 px-2 text-[10px]">Coming soon</Chip> : null}</span>
        <span className="mt-0.5 block text-xs leading-5 text-text-secondary">{s.body}</span>
      </span>
    </>
  );
}

function ShortcutItem({ s }: { s: Shortcut }) {
  if ("picker" in s) {
    return (
      <WeddingPicker product={s.picker} label={s.picker === "album" ? "Open an album" : "Open invitations"}>
        <button type="button" className={shortcutStyles} aria-haspopup="dialog"><ShortcutBody s={s} /></button>
      </WeddingPicker>
    );
  }
  return <Link to={s.to} className={shortcutStyles}><ShortcutBody s={s} /></Link>;
}

const formatIcon = { website: Globe, card: Mail, video: Clapperboard } as const;

function InvitationMenu({ item }: { item: Extract<RecentItem, { kind: "Invitation" }> }) {
  const navigate = useNavigate();
  const menuItem = "min-h-11 cursor-pointer gap-3 rounded-xl px-3 text-sm focus:bg-selected";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="grid size-11 shrink-0 place-items-center rounded-full text-text-secondary hover:bg-selected hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring" aria-label={`More actions for ${invitationTitle(item.invitation)}`}>
        <MoreHorizontal aria-hidden="true" className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="ds-glass w-56 rounded-2xl border-border p-2 text-foreground">
        <DropdownMenuItem className={menuItem} onSelect={() => void navigate({ to: "/workspace/event/$id/invite/$inviteId", params: { id: item.project.id, inviteId: item.invitation.id } })}>Open and edit</DropdownMenuItem>
        <DropdownMenuItem className={menuItem} onSelect={() => void navigate({ to: "/workspace/event/$id/invite", params: { id: item.project.id } })}><ExternalLink aria-hidden="true" className="size-4" />All invitations for this wedding</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function RecentRow({ item, now }: { item: RecentItem; now: number }) {
  const name = item.kind === "Album" ? coupleName(item.project) : `${invitationTitle(item.invitation)} · ${coupleName(item.project)}`;
  const FormatIcon = item.kind === "Invitation" ? formatIcon[item.invitation.format] : null;
  const link: ReactNode = item.kind === "Album"
    ? item.project.album
      ? <Link to="/workspace/event/$id/album" params={{ id: item.project.id }} className="after:absolute after:inset-0 focus-visible:outline-none">{name}</Link>
      : <Link to="/workspace/event/$id" params={{ id: item.project.id }} className="after:absolute after:inset-0 focus-visible:outline-none">{name}</Link>
    : <Link to="/workspace/event/$id/invite/$inviteId" params={{ id: item.project.id, inviteId: item.invitation.id }} className="after:absolute after:inset-0 focus-visible:outline-none">{name}</Link>;
  return (
    <li className="relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-selected/60 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-ring sm:grid-cols-[auto_minmax(0,1fr)_auto_auto]">
      {FormatIcon ? (
        <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-selected text-accent-text"><FormatIcon aria-hidden="true" className="size-[18px]" strokeWidth={1.5} /></span>
      ) : (
        <SmartImage src={item.project.cover} alt="" className="size-11 shrink-0 rounded-lg object-cover" />
      )}
      <div className="min-w-0">
        <div className="flex min-w-0 items-center gap-2">
          <p className="truncate text-sm font-medium text-foreground">{link}</p>
          <Chip className="h-5 shrink-0 px-2 text-[10px]">{item.kind}</Chip>
        </div>
        <p className="mt-0.5 truncate text-xs text-text-secondary">
          <span>{eventDateLabel(item.project)}</span>
          <span aria-hidden="true" className="px-1.5 text-text-muted">·</span>
          <span className="text-text-muted">Edited {relativeTime(item.updatedAt, Math.max(now, item.updatedAt))}</span>
        </p>
      </div>
      <StatusBadge status={item.status} className="relative z-10 max-sm:hidden" />
      <div className="relative z-10">{item.kind === "Album" ? <ProjectMenu project={item.project} /> : <InvitationMenu item={item} />}</div>
    </li>
  );
}

function CreateSheet() {
  const [open, setOpen] = useState(false);
  const [picker, setPicker] = useState<PickerProduct | null>(null);
  return (
    <>
      <button type="button" onClick={() => { setPicker(null); setOpen(true); }} className="fixed bottom-5 right-5 z-40 inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground shadow-lg hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-ring md:hidden">
        <Plus aria-hidden="true" className="size-4" /> Create
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl border-border bg-panel px-4 pb-6 pt-5">
          <SheetTitle className="text-base font-medium text-foreground">{picker === "album" ? "Open an album" : picker === "invitation" ? "Open invitations" : "Create"}</SheetTitle>
          {picker ? (
            <div className="mt-3"><WeddingPickerPanel product={picker} onDone={() => setOpen(false)} /></div>
          ) : (
            <ul className="mt-3 grid grid-cols-2 gap-1">
              {shortcuts.map((s) => (
                <li key={s.id}>
                  {"picker" in s ? (
                    <button type="button" onClick={() => setPicker(s.picker)} className={shortcutStyles}><ShortcutBody s={s} /></button>
                  ) : (
                    <Link to={s.to} onClick={() => setOpen(false)} className={shortcutStyles}><ShortcutBody s={s} /></Link>
                  )}
                </li>
              ))}
            </ul>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}

function Home() {
  const { projects, invitations, now } = useWorkspace();
  const [hello, setHello] = useState("Hello");
  useEffect(() => setHello(greeting(new Date().getHours())), []);
  const recent = recentItems(projects, invitations);

  return (
    <AppShell fit title="Home">
      <section className="mb-6">
        <h1 className="font-display text-[38px] leading-[1.05] text-foreground sm:text-[44px]">{hello}.</h1>
        <p className="mt-1.5 text-sm text-text-secondary">Pick up where you left off, or start something new.</p>
      </section>

      <section aria-label="Shortcuts" className="mb-8 max-md:hidden">
        <ul className="grid grid-cols-3 gap-1 lg:grid-cols-6">
          {shortcuts.map((s) => <li key={s.id} className="min-w-0"><ShortcutItem s={s} /></li>)}
        </ul>
      </section>

      <section aria-labelledby="recent-work" className="max-md:pb-20">
        <div className="mb-2 flex items-center justify-between gap-3">
          <h2 id="recent-work" className="text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Recently worked on</h2>
          {recent.length ? <Link to="/projects" className="inline-flex min-h-11 items-center text-sm text-accent-text hover:underline focus-visible:outline-2 focus-visible:outline-ring">View all</Link> : null}
        </div>
        {recent.length ? (
          <ul className="grid gap-0.5">{recent.map((item) => <RecentRow key={`${item.kind}-${item.id}`} item={item} now={now} />)}</ul>
        ) : (
          <EmptyState
            icon={Sparkles}
            title="Nothing here yet"
            body="Start with the couple’s names and date. Albums, invitations and live events all grow from there."
            action={<WeddingPicker product="album" label="Create your first album"><Btn><Plus aria-hidden="true" />Create your first album</Btn></WeddingPicker>}
          />
        )}
      </section>

      <CreateSheet />
    </AppShell>
  );
}
