/**
 * Business → Overview (Minimal Luxury brief). Every number and row comes from real
 * records; anything not built yet shows "—" and links nowhere.
 */
import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ChevronRight, MoreHorizontal, Plus } from "lucide-react";

import { useBusiness } from "@/components/business/BusinessStore";
import { useBusinessUi } from "@/components/business/frame/BusinessUi";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { attentionItems, isBrandNew, overviewStrip, todayParts, upcomingShoots } from "@/lib/business/crm";
import { formatDay, formatTime } from "@/lib/business/dates";
import { timeAgo } from "@/lib/business/format";
import { canEditBookings, visibleEntries, type AuditEntry, type CalendarEntry } from "@/lib/business/model";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

import { BizCard, QuietEmpty, bizLink, bizPrimary, bizQuiet } from "../frame/ui";
import { QuickBookSheet } from "../studio/QuickBookSheet";
import { EntrySheet } from "../studio/EntrySheet";
import { AttentionList } from "./AttentionList";

const ATTENTION_ROWS = 5;
const UPCOMING_ROWS = 5;
const ACTIVITY_ROWS = 5;
const bookingWords: Partial<Record<AuditEntry["action"], string>> = { created: "Booking added", status: "Booking status changed", rescheduled: "Booking moved", edited: "Booking edited", cancelled: "Booking cancelled", restored: "Booking restored" };

export function OverviewPage() {
  const biz = useBusiness();
  const ws = useWorkspace();
  const ui = useBusinessUi();
  const [entryId, setEntryId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const mine = useMemo(() => visibleEntries(biz.entries, biz.viewer, { showCancelled: false }), [biz.entries, biz.viewer]);
  const strip = useMemo(() => overviewStrip(biz.enquiries, mine, biz.today, ws.now), [biz.enquiries, mine, biz.today, ws.now]);
  const attention = useMemo(() => (biz.canManage ? attentionItems({ clients: biz.clients, enquiries: biz.enquiries, followUps: biz.followUps, entries: biz.entries, today: biz.today, now: ws.now, settings: biz.settings }) : []), [biz.canManage, biz.clients, biz.enquiries, biz.followUps, biz.entries, biz.today, ws.now, biz.settings]);
  const upcoming = useMemo(() => upcomingShoots(mine, biz.today, UPCOMING_ROWS), [mine, biz.today]);
  const brandNew = biz.canManage && isBrandNew({ enquiries: biz.enquiries, clients: biz.clients, entries: biz.entries });
  const canBook = canEditBookings(biz.viewer);
  const today = useMemo(() => todayParts(mine, biz.canManage ? biz.followUps : [], biz.today), [mine, biz.canManage, biz.followUps, biz.today]);
  const [sampleBusy, setSampleBusy] = useState(false);
  const sample = async (add: boolean) => {
    setSampleBusy(true);
    try {
      if (add) await biz.addSampleData();
      else await biz.removeSampleData();
      toast.success(add ? "Sample studio data loaded" : "Sample data removed");
    } catch {
      toast.error("That didn’t work. Nothing was changed — try again.");
    } finally {
      setSampleBusy(false);
    }
  };

  if (biz.status === "loading") {
    return (
      <div aria-busy="true" aria-label="Loading overview" className="mx-auto max-w-[1200px] space-y-12">
        <Skeleton className="h-11 w-48" />
        <Skeleton className="h-28 rounded-[20px]" />
        <div className="grid gap-8 lg:grid-cols-[7fr_5fr]"><Skeleton className="h-80 rounded-[20px]" /><Skeleton className="h-80 rounded-[20px]" /></div>
      </div>
    );
  }
  if (biz.status === "error") {
    return (
      <div role="alert" className="mx-auto max-w-sm py-16 text-center">
        <p className="font-display text-[22px] text-home-ink">Your overview couldn’t load.</p>
        <p className="mt-1 text-sm text-home-ink-muted">Nothing was lost.</p>
        <button type="button" className={cn(bizQuiet, "mt-4 border border-home-line")} onClick={biz.retry}>Retry</button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px] space-y-12 pb-8">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-[32px] leading-tight text-home-ink sm:text-[36px] lg:text-[40px]">Business Overview</h1>
          <p className="mt-1 text-[15px] text-home-ink-muted">Your studio, clients and upcoming work in one place.</p>
        </div>
        {biz.canManage ? (
          <div className="flex items-center gap-1">
            <button type="button" className={bizPrimary} onClick={() => ui.openForm({ mode: "enquiry" })}>Add enquiry</button>
            <DropdownMenu>
              <DropdownMenuTrigger aria-label="More actions" className={cn(bizQuiet, "w-11 px-0")}>
                <MoreHorizontal aria-hidden="true" strokeWidth={1.5} />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-48 rounded-xl border-home-line">
                <DropdownMenuItem className="min-h-11" onSelect={() => ui.openForm({ mode: "client" })}>Add client</DropdownMenuItem>
                {canBook ? <DropdownMenuItem className="min-h-11" onSelect={() => setAdding(true)}>Add event</DropdownMenuItem> : null}
                <DropdownMenuItem asChild className="min-h-11"><Link to="/business/calendar">Open calendar</Link></DropdownMenuItem>
                {biz.hasSampleData ? null : <DropdownMenuItem className="min-h-11" disabled={sampleBusy} onSelect={() => void sample(true)}>Load sample studio data</DropdownMenuItem>}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ) : null}
      </header>

      <p className="-mt-6 text-[15px] text-home-ink">
        <span className="font-medium">Today:</span>{" "}
        {today.length === 0 ? <span className="text-home-ink-muted">nothing due</span> : today.map((part, i) => (
          <span key={part.key}>
            {i > 0 ? ", " : null}
            {part.key === "shoots"
              ? <Link to="/business/calendar" search={{ view: "day", date: biz.today }} className="underline decoration-home-line underline-offset-4 hover:decoration-home-bronze focus-visible:outline-2 focus-visible:outline-home-bronze">{part.text}</Link>
              : <Link to="/business/attention" search={{ type: "follow-up" }} className="underline decoration-home-line underline-offset-4 hover:decoration-home-bronze focus-visible:outline-2 focus-visible:outline-home-bronze">{part.text}</Link>}
          </span>
        ))}
      </p>

      {brandNew ? (
        <div className="-mt-6 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-y border-home-line py-3">
          <div className="min-w-0">
            <p className="truncate font-display text-[20px] text-home-ink">Start with your first enquiry</p>
            <p className="text-[13px] text-home-ink-muted">Or load sample studio data to see how Business works.</p>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-1">
            <button type="button" className={bizQuiet} disabled={sampleBusy} onClick={() => void sample(true)}>Load sample studio data</button>
            <button type="button" className={bizLink} onClick={() => ui.openForm({ mode: "enquiry" })}>Add enquiry<ArrowRight aria-hidden="true" className="size-3.5" /></button>
          </div>
        </div>
      ) : null}

      {biz.canManage ? <Figures strip={strip} /> : null}

      {biz.canManage && biz.hasSampleData ? (
        <div className="-mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-home-ink-muted">
          <span>You’re looking at sample studio data, tagged “Sample”.</span>
          <button type="button" className={cn(bizLink, "-ml-2")} disabled={sampleBusy} onClick={() => void sample(false)}>Remove sample data</button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        {biz.canManage ? (
          <BizCard id="attention" title="Needs attention" action={attention.length > 0 ? <Link to="/business/attention" className={bizLink}>View all</Link> : undefined}>
            {attention.length === 0 ? <QuietEmpty line="You’re all caught up." /> : <AttentionList items={attention.slice(0, ATTENTION_ROWS)} onOpenEntry={setEntryId} />}
          </BizCard>
        ) : null}

        <div className={cn("min-w-0 space-y-8", !biz.canManage && "lg:col-span-2")}>
          <BizCard id="upcoming" title="Upcoming" action={<Link to="/business/calendar" className={bizLink}>Open calendar</Link>}>
            {upcoming.length === 0 ? (
              <QuietEmpty line="Your calendar is clear." action={canBook ? <button type="button" className={cn(bizLink, "-ml-2")} onClick={() => setAdding(true)}>Schedule an event</button> : undefined} />
            ) : (
              <>
                <ul className="divide-y divide-home-divider">
                  {upcoming.map((e) => <UpcomingRow key={e.id} entry={e} today={biz.today} onOpen={() => setEntryId(e.id)} />)}
                </ul>
                {canBook ? <button type="button" className={cn(bizLink, "-ml-2 mt-1")} onClick={() => setAdding(true)}><Plus aria-hidden="true" className="size-3.5" />Add event</button> : null}
              </>
            )}
          </BizCard>
          {biz.canManage ? <Activity onOpenEntry={setEntryId} /> : null}
        </div>
      </div>

      <EntrySheet entryId={entryId} onClose={() => setEntryId(null)} />
      <QuickBookSheet open={adding} onOpenChange={setAdding} date={biz.today} onSaved={() => setAdding(false)} />
    </div>
  );
}

type Cell = { label: string; value: string; sub: string; to?: "clients" | "calendar" };

function Figures({ strip }: { strip: ReturnType<typeof overviewStrip> }) {
  const cells: Cell[] = [
    { label: "Enquiries", value: String(strip.openEnquiries), sub: `${strip.newThisWeek} new this week`, to: "clients" },
    { label: "Shoots", value: String(strip.shootsNext7), sub: "Next 7 days", to: "calendar" },
    // Projects and payments are counted once those Business sections are built.
    { label: "Projects", value: "—", sub: "Not tracked yet" },
    { label: "Outstanding", value: "—", sub: "Not tracked yet" },
  ];
  return (
    <dl className="grid grid-cols-2 overflow-hidden rounded-[20px] border border-home-line bg-home-surface shadow-home-card md:grid-cols-4">
      {cells.map((c, i) => {
        const body = (
          <>
            <dt className="text-[12px] font-medium uppercase tracking-[0.1em] text-home-ink-muted">{c.label}</dt>
            <dd className="mt-2 font-display text-[36px] leading-none tabular-nums text-home-ink">{c.value}</dd>
            <dd className="mt-2 text-[13px] text-home-ink-muted">{c.sub}</dd>
            {c.to ? <ChevronRight aria-hidden="true" className="absolute top-5 right-4 size-4 text-home-ink-faint opacity-0 transition-opacity duration-200 group-hover:opacity-100 motion-reduce:transition-none" strokeWidth={1.5} /> : null}
          </>
        );
        const cls = cn("group relative block min-h-[132px] border-home-line px-6 py-5 max-sm:px-4", i % 2 === 1 && "border-l", i >= 2 && "max-md:border-t", i === 2 && "md:border-l");
        if (c.to === "clients") return <Link key={c.label} to="/business/clients" className={cn(cls, "hover:bg-home-row-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-home-bronze")}>{body}</Link>;
        if (c.to === "calendar") return <Link key={c.label} to="/business/calendar" search={{ view: "week" }} className={cn(cls, "hover:bg-home-row-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-home-bronze")}>{body}</Link>;
        return <div key={c.label} className={cls}>{body}</div>;
      })}
    </dl>
  );
}

function UpcomingRow({ entry, today, onOpen }: { entry: CalendarEntry; today: string; onOpen: () => void }) {
  return (
    <li>
      <button type="button" onClick={onOpen} className="flex min-h-16 w-full items-center gap-4 py-2.5 text-left hover:bg-home-row-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-home-bronze">
        <span className="w-11 shrink-0 text-center">
          <span className="block font-display text-[24px] leading-none text-home-ink">{Number(entry.date.slice(8))}</span>
          <span className="mt-1 block text-[10px] font-medium uppercase tracking-[0.12em] text-home-ink-muted">{entry.date === today ? "Today" : formatDay(entry.date, { month: "short" })}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-medium text-home-ink">{entry.type}{entry.status === "Tentative" ? <span className="font-normal text-home-ink-muted"> · Tentative</span> : null}</span>
          <span className="mt-0.5 block truncate text-[13px] text-home-ink-muted">{[entry.couple, entry.time ? formatTime(entry.time) : ""].filter(Boolean).join(" · ")}</span>
        </span>
      </button>
    </li>
  );
}

function Activity({ onOpenEntry }: { onOpenEntry: (id: string) => void }) {
  const biz = useBusiness();
  const ws = useWorkspace();
  const rows = biz.audit.slice(0, ACTIVITY_ROWS);
  const entryName = (id: string) => {
    const e = biz.entries.find((x) => x.id === id);
    return e ? `${e.type} · ${e.couple}` : "";
  };
  return (
    <BizCard id="activity" title="Activity">
      {rows.length === 0 ? (
        <QuietEmpty line="Your activity will appear here." />
      ) : (
        <ul className="divide-y divide-home-divider">
          {rows.map((a) => {
            const base = a.summary ?? `${bookingWords[a.action] ?? "Changed"}${entryName(a.entityId) ? ` · ${entryName(a.entityId)}` : ""}`;
            const text = a.action === "note" ? `Note · ${base}` : base;
            const inner = (
              <>
                <span className="min-w-0 flex-1 truncate text-[14px] text-home-ink">{text}</span>
                <span className="shrink-0 text-[12px] text-home-ink-muted">{timeAgo(a.at, ws.now)}</span>
              </>
            );
            const cls = "flex min-h-12 w-full items-center gap-3 py-2 text-left hover:bg-home-row-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-home-bronze";
            const entryExists = a.entity === "booking" && biz.entries.some((e) => e.id === a.entityId);
            return (
              <li key={a.id}>
                {a.clientId ? (
                  <Link to="/business/clients/$id" params={{ id: a.clientId }} className={cls}>{inner}</Link>
                ) : entryExists ? (
                  <button type="button" className={cls} onClick={() => onOpenEntry(a.entityId)}>{inner}</button>
                ) : (
                  <div className="flex min-h-12 items-center gap-3 py-2">{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </BizCard>
  );
}
