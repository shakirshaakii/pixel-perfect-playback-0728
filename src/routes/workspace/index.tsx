import { useEffect, useState, type ReactNode } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowUpRight, BarChart3, Briefcase, CalendarHeart, Check, Clapperboard, ExternalLink, Globe, Image as ImageIcon, Mail, MoreHorizontal, Plus, Radio } from "lucide-react";

import { AppShell } from "@/components/workspace/AppShell";
import { SmartImage } from "@/components/workspace/kit";
import { ProjectMenu } from "@/components/workspace/ProjectCard";
import { WeddingPicker, type PickerProduct } from "@/components/workspace/WeddingPicker";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { isEnabled } from "@/lib/features";
import { distinctNames, eventDateLabel, greetingLine, recentDetail, recentItems, type RecentItem, type RecentStatus } from "@/lib/home-model";
import { invitationTitle } from "@/lib/invitation/model";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { coupleName, greeting, relativeTime } from "@/lib/workspace-model";


export const Route = createFileRoute("/workspace/")({
  head: () => pageHead("Home", "Start an album, invitation or website, and pick up your latest work."),
  component: Home,
});

type Shortcut = { id: string; title: string; body: string; icon: typeof Globe } & ({ picker: PickerProduct } | { to: "/live-event" | "/website" | "/business" | "/analytics"; waitlist?: boolean });

/** Same names, same order as the sidebar. */
const shortcuts: Shortcut[] = [
  { id: "album", title: "Albums", body: "Upload and design galleries", icon: ImageIcon, picker: "album" },
  { id: "invitation", title: "Invitations", body: "Website, card or video invites", icon: CalendarHeart, picker: "invitation" },
  { id: "live", title: "Live Share", body: "Guests share photos by QR", icon: Radio, to: "/live-event", waitlist: !isEnabled("liveEvent") },
  { id: "website", title: "Website", body: "Start from a studio template", icon: Globe, to: "/website" },
  { id: "business", title: "Business", body: "Bookings and free dates", icon: Briefcase, to: "/business" },
  { id: "analytics", title: "Analytics", body: "Plan, storage and credits", icon: BarChart3, to: "/analytics" },
];

const cardStyles = "home-card group relative flex h-[148px] w-full min-w-0 flex-col items-start rounded-[20px] border border-home-line bg-home-surface p-6 text-left shadow-home-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-bronze";

function CardBody({ s }: { s: Shortcut }) {
  const Icon = s.icon;
  return (
    <>
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-home-bronze-soft text-home-bronze"><Icon aria-hidden="true" className="size-[22px]" strokeWidth={1.5} /></span>
      <ArrowUpRight aria-hidden="true" className="absolute right-6 top-6 size-4 text-home-bronze opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100" strokeWidth={1.5} />
      <span className="mt-4 block w-full min-w-0">
        <span className="block truncate text-[17px] font-semibold leading-6 text-home-ink">{s.title}</span>
        <span className="mt-1 block truncate text-sm text-home-ink-muted">{s.body}</span>
      </span>
    </>
  );
}

/** Live Share isn't built yet: the card looks like every other card and opens a small waitlist panel. */
function WaitlistCard({ s }: { s: Shortcut }) {
  const { notifyList, notifyMe } = useWorkspace();
  const joined = notifyList.includes(s.title);
  return (
    <Popover>
      <PopoverTrigger className={cardStyles} aria-haspopup="dialog"><CardBody s={s} /></PopoverTrigger>
      <PopoverContent align="start" aria-label={`${s.title} waitlist`} className="w-80 rounded-[20px] border-home-line bg-home-surface p-5 text-home-ink shadow-home-lift">
        <p className="text-[15px] font-semibold">{s.title} is on its way</p>
        <p className="mt-1 text-sm leading-5 text-home-ink-muted">Guests scan a QR at the venue and add their photos to the wedding. Join the waitlist and we’ll tell you here when it opens.</p>
        <div className="mt-4 flex items-center justify-between gap-3">
          <button type="button" onClick={() => notifyMe(s.title)} disabled={joined} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-home-bronze px-4 text-sm font-medium text-home-on-bronze transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-bronze disabled:opacity-100">
            {joined ? <><Check aria-hidden="true" className="size-4" />You’re on the waitlist</> : "Join the waitlist"}
          </button>
          <Link to="/live-event" className="inline-flex min-h-10 items-center text-sm text-home-bronze hover:underline focus-visible:outline-2 focus-visible:outline-home-bronze">Learn more</Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function ShortcutCard({ s }: { s: Shortcut }) {
  if ("picker" in s) {
    return (
      <WeddingPicker product={s.picker} label={s.picker === "album" ? "Open an album" : "Open invitations"}>
        <button type="button" className={cardStyles} aria-haspopup="dialog"><CardBody s={s} /></button>
      </WeddingPicker>
    );
  }
  if (s.waitlist) return <WaitlistCard s={s} />;
  return <Link to={s.to} className={cardStyles}><CardBody s={s} /></Link>;
}

const formatIcon = { website: Globe, card: Mail, video: Clapperboard } as const;
const menuTrigger = "grid size-10 shrink-0 place-items-center rounded-full text-home-ink-muted hover:bg-home-bronze-soft hover:text-home-ink focus-visible:outline-2 focus-visible:outline-home-bronze";

function InvitationMenu({ item, name }: { item: Extract<RecentItem, { kind: "Invitation" }>; name: string }) {
  const navigate = useNavigate();
  const menuItem = "min-h-11 cursor-pointer gap-3 rounded-xl px-3 text-sm focus:bg-selected";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={menuTrigger} aria-label={`More actions for ${name}`}>
        <MoreHorizontal aria-hidden="true" className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="ds-glass w-56 rounded-2xl border-border p-2 text-foreground">
        <DropdownMenuItem className={menuItem} onSelect={() => void navigate({ to: "/workspace/event/$id/invite/$inviteId", params: { id: item.project.id, inviteId: item.invitation.id } })}>Open and edit</DropdownMenuItem>
        <DropdownMenuItem className={menuItem} onSelect={() => void navigate({ to: "/workspace/event/$id/invite", params: { id: item.project.id } })}><ExternalLink aria-hidden="true" className="size-4" />All invitations for this wedding</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const pill = "inline-flex h-6 items-center rounded-full px-2.5 text-xs font-medium";

function StatusPill({ status }: { status: RecentStatus }) {
  return <span className={cn(pill, status === "Published" ? "bg-home-pill-live text-home-pill-live-ink" : "bg-home-pill-draft text-home-pill-draft-ink")}>{status}</span>;
}

/** Thumbnail | name + event date | Type | Edited | Status | ⋯ — Type and Edited hide on phones. */
const rowGrid = "grid grid-cols-[40px_minmax(0,1fr)_auto_40px] items-center gap-4 sm:grid-cols-[40px_minmax(0,1fr)_96px_132px_92px_40px]";

function RecentRow({ item, name, now }: { item: RecentItem; name: string; now: number }) {
  const FormatIcon = item.kind === "Invitation" ? formatIcon[item.invitation.format] : null;
  const linkClass = "after:absolute after:inset-0 focus-visible:outline-none";
  const link: ReactNode = item.kind === "Album"
    ? item.project.album
      ? <Link to="/workspace/event/$id/album" params={{ id: item.project.id }} className={linkClass}>{name}</Link>
      : <Link to="/workspace/event/$id" params={{ id: item.project.id }} className={linkClass}>{name}</Link>
    : <Link to="/workspace/event/$id/invite/$inviteId" params={{ id: item.project.id, inviteId: item.invitation.id }} className={linkClass}>{name}</Link>;
  return (
    <li className={cn(rowGrid, "relative h-16 border-b border-home-divider px-6 transition-colors last:border-b-0 hover:bg-home-row-hover has-[a:focus-visible]:outline-2 has-[a:focus-visible]:-outline-offset-2 has-[a:focus-visible]:outline-home-bronze")}>
      {FormatIcon ? (
        <span className="grid size-10 place-items-center rounded-[10px] bg-home-bronze-soft text-home-bronze"><FormatIcon aria-hidden="true" className="size-[18px]" strokeWidth={1.5} /></span>
      ) : item.project.cover ? (
        <SmartImage src={item.project.cover} alt="" className="size-10 rounded-[10px] object-cover" />
      ) : (
        <span className="grid size-10 place-items-center rounded-[10px] bg-home-bronze-soft text-home-bronze"><ImageIcon aria-hidden="true" className="size-[18px]" strokeWidth={1.5} /></span>
      )}
      <div className="min-w-0">
        <p className="truncate text-[15px] font-medium leading-5 text-home-ink">{link}</p>
        <p className="mt-0.5 truncate text-[13px] text-home-ink-muted">{eventDateLabel(item.project)}</p>
      </div>
      <span className="max-sm:hidden"><span className={cn(pill, "border border-home-line text-home-ink-muted")}>{item.kind}</span></span>
      <span className="truncate text-sm text-home-ink-muted max-sm:hidden">{relativeTime(item.updatedAt, Math.max(now, item.updatedAt))}</span>
      <span><StatusPill status={item.status} /></span>
      <div className="relative z-10">{item.kind === "Album" ? <ProjectMenu project={item.project} /> : <InvitationMenu item={item} name={name} />}</div>
    </li>
  );
}

function RecentSkeleton() {
  return (
    <ul aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <li key={i} className={cn(rowGrid, "h-16 border-b border-home-divider px-6 last:border-b-0")}>
          <span className="ds-skeleton size-10 rounded-[10px]" />
          <span className="grid gap-1.5"><span className="ds-skeleton h-3.5 w-2/5 rounded-full" /><span className="ds-skeleton h-3 w-1/4 rounded-full" /></span>
          <span className="ds-skeleton h-6 w-16 rounded-full max-sm:hidden" />
          <span className="ds-skeleton h-3 w-20 rounded-full max-sm:hidden" />
          <span className="ds-skeleton h-6 w-16 rounded-full" />
          <span />
        </li>
      ))}
    </ul>
  );
}

function Home() {
  const { projects, invitations, now, profile } = useWorkspace();
  const [hello, setHello] = useState<string | null>(null);
  useEffect(() => setHello(greeting(new Date().getHours())), []);
  const recent = recentItems(projects, invitations);
  const names = distinctNames(recent.map((item) => ({
    base: item.kind === "Album" ? coupleName(item.project) : `${invitationTitle(item.invitation)} · ${coupleName(item.project)}`,
    detail: recentDetail(item),
  })));

  return (
    <AppShell title="Home" fit contentClassName="max-w-[1120px] px-4 sm:px-6 lg:px-10 sm:pt-10">
      <section>
        <h1 className="font-display text-[36px] font-medium leading-[1.1] text-home-ink sm:text-[44px]">{greetingLine(hello ?? "Hello", profile.photographer)}</h1>
        <p className="mt-2 text-base text-home-ink-muted">Pick up where you left off, or start something new.</p>
      </section>

      <nav aria-label="Shortcuts" className="mt-10">
        <ul className="grid grid-cols-1 gap-5 min-[700px]:grid-cols-2 min-[1200px]:grid-cols-3">
          {shortcuts.map((s) => <li key={s.id} className="min-w-0"><ShortcutCard s={s} /></li>)}
        </ul>
      </nav>

      <section aria-labelledby="recent-work" className="mt-12">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id="recent-work" className="text-xs font-semibold uppercase tracking-[0.08em] text-home-ink-faint">Recently worked on</h2>
          {recent.length ? <Link to="/projects" className="inline-flex min-h-10 items-center text-sm text-home-bronze hover:underline focus-visible:outline-2 focus-visible:outline-home-bronze">View all</Link> : null}
        </div>
        <div className="overflow-hidden rounded-[20px] border border-home-line bg-home-surface shadow-home-card">
          {hello === null ? (
            <RecentSkeleton />
          ) : recent.length ? (
            <ul>{recent.map((item, i) => <RecentRow key={`${item.kind}-${item.id}`} item={item} name={names[i] ?? ""} now={now} />)}</ul>
          ) : (
            <div className="flex flex-col items-center px-6 py-12 text-center">
              <p className="text-[15px] text-home-ink">No projects yet. Create your first album.</p>
              <WeddingPicker product="album" label="Create your first album">
                <button type="button" className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-full bg-home-bronze px-4 text-sm font-medium text-home-on-bronze hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-bronze"><Plus aria-hidden="true" className="size-4" />Create your first album</button>
              </WeddingPicker>
            </div>
          )}
        </div>
      </section>
    </AppShell>
  );
}
