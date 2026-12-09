/**
 * Business → Overview: "What is happening in my business and what should I do next?"
 * Every number is computed from real records; anything not tracked yet shows "—".
 */
import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarClock, Check, ChevronLeft, ChevronRight, Circle, MessageCircle, Plus, UserPlus } from "lucide-react";
import { toast } from "sonner";

import { useBusiness } from "@/components/business/BusinessStore";
import { useBusinessUi } from "@/components/business/frame/BusinessUi";
import { Btn, Skeleton } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { agenda, attentionItems, getStarted, isBrandNew, overviewFigures, type AgendaItem, type AttentionItem } from "@/lib/business/crm";
import { addMonths, formatDay, formatTime, monthGrid, monthOf, type Day } from "@/lib/business/dates";
import { formatDate } from "@/lib/business/format";
import { visibleEntries, type AuditEntry } from "@/lib/business/model";
import { cn } from "@/lib/utils";

const MAX_ATTENTION = 8;
const bookingWords: Partial<Record<AuditEntry["action"], string>> = { created: "Booking added", status: "Booking status changed", rescheduled: "Booking moved", edited: "Booking edited", cancelled: "Booking cancelled", restored: "Booking restored" };

export function OverviewPage() {
  const biz = useBusiness();
  const ws = useWorkspace();
  const ui = useBusinessUi();
  const [allAttention, setAllAttention] = useState(false);

  const mine = useMemo(() => visibleEntries(biz.entries, biz.viewer, { showCancelled: false }), [biz.entries, biz.viewer]);
  const figures = useMemo(() => overviewFigures(biz.enquiries, biz.followUps, biz.entries, biz.today), [biz.enquiries, biz.followUps, biz.entries, biz.today]);
  const attention = useMemo(() => (biz.canManage ? attentionItems({ clients: biz.clients, enquiries: biz.enquiries, followUps: biz.followUps, entries: biz.entries, today: biz.today, now: ws.now, settings: biz.settings }) : []), [biz.canManage, biz.clients, biz.enquiries, biz.followUps, biz.entries, biz.today, ws.now, biz.settings]);
  const work = useMemo(() => agenda(mine, biz.canManage ? biz.followUps : [], biz.clients, biz.today), [mine, biz.canManage, biz.followUps, biz.clients, biz.today]);
  const brandNew = biz.canManage && isBrandNew({ enquiries: biz.enquiries, clients: biz.clients, entries: biz.entries });

  const longDate = formatDay(biz.today, { weekday: "long" }) + ", " + formatDate(biz.today);

  if (biz.status === "loading") {
    return (
      <div aria-busy="true" aria-label="Loading overview" className="mx-auto max-w-[1200px] space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-20" />
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]"><Skeleton className="h-80" /><Skeleton className="h-80" /></div>
      </div>
    );
  }
  if (biz.status === "error") {
    return (
      <div role="alert" className="mx-auto max-w-sm py-16 text-center">
        <p className="text-sm font-medium text-foreground">Your business overview couldn’t load.</p>
        <p className="mt-1 text-xs text-text-secondary">Nothing was lost. Try again.</p>
        <Btn className="mt-4" variant="secondary" onClick={biz.retry}>Retry</Btn>
      </div>
    );
  }

  const shown = allAttention ? attention : attention.slice(0, MAX_ATTENTION);

  return (
    <div className="mx-auto max-w-[1200px]">
      <header className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-[34px] leading-tight text-foreground">Business</h1>
          <p className="mt-0.5 text-sm text-text-secondary">{longDate}</p>
        </div>
        {biz.canManage ? (
          <div className="hidden flex-wrap items-center gap-2 md:flex">
            <Btn size="sm" onClick={() => ui.openForm({ mode: "enquiry" })}><Plus aria-hidden="true" />Add enquiry</Btn>
            <Btn size="sm" variant="secondary" onClick={() => ui.openForm({ mode: "client" })}><UserPlus aria-hidden="true" />Add client</Btn>
          </div>
        ) : null}
      </header>

      {!biz.canManage ? (
        <p className="mb-4 text-xs text-text-secondary">You’re seeing only the work you’re assigned to.</p>
      ) : brandNew ? (
        <GetStarted studioName={ws.profile.name} onEnquiry={() => ui.openForm({ mode: "enquiry" })} />
      ) : (
        <Figures figures={figures} />
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          {biz.canManage && !brandNew ? (
            <section aria-labelledby="attention-title">
              <h2 id="attention-title" className="mb-2 text-[15px] font-semibold text-foreground">Needs attention</h2>
              {attention.length === 0 ? (
                <p className="rounded-card border border-border bg-panel px-4 py-5 text-sm text-text-secondary">Nothing needs you right now. New follow-ups, unanswered enquiries and shoots without a team will show here.</p>
              ) : (
                <ul className="divide-y divide-border rounded-card border border-border bg-panel">
                  {shown.map((item) => <AttentionRow key={item.id} item={item} />)}
                </ul>
              )}
              {attention.length > MAX_ATTENTION ? (
                <Btn size="sm" variant="ghost" className="mt-1" onClick={() => setAllAttention((v) => !v)}>{allAttention ? "Show fewer" : `View all ${attention.length}`}</Btn>
              ) : null}
            </section>
          ) : null}
          <section aria-labelledby="work-title">
            <h2 id="work-title" className="mb-2 text-[15px] font-semibold text-foreground">Upcoming work <span className="font-normal text-text-secondary">· next 14 days</span></h2>
            {work.length === 0 ? (
              <p className="rounded-card border border-border bg-panel px-4 py-5 text-sm text-text-secondary">Nothing scheduled in the next 14 days.</p>
            ) : (
              <ul className="divide-y divide-border rounded-card border border-border bg-panel">
                {work.map((item) => <AgendaRow key={item.id} item={item} today={biz.today} />)}
              </ul>
            )}
          </section>
        </div>
        <aside className="min-w-0 space-y-6">
          <MiniCalendar today={biz.today} items={work} entries={mine.map((e) => e.date)} />
          {biz.canManage ? <RecentActivity /> : null}
        </aside>
      </div>
    </div>
  );
}

function Figures({ figures }: { figures: ReturnType<typeof overviewFigures> }) {
  const biz = useBusiness();
  const cells: { label: string; value: string; to?: { to: "/business/clients" | "/business/calendar"; search: Record<string, string> }; note?: string }[] = [
    { label: "New enquiries", value: String(figures.newEnquiries), to: { to: "/business/clients", search: { stage: "New Enquiry" } } },
    { label: "Upcoming bookings", value: String(figures.upcomingBookings), to: { to: "/business/calendar", search: {} } },
    { label: "Active projects", value: "—", note: "Counted once Projects are added to Business" },
    { label: "Pending payments", value: "—", note: "Counted once Payments are added to Business" },
    { label: "Follow-ups due", value: String(figures.followUpsDue), to: { to: "/business/clients", search: { due: biz.today } } },
  ];
  return (
    <dl className="grid grid-cols-2 overflow-hidden rounded-card border border-border bg-panel sm:grid-cols-5">
      {cells.map((c, i) => {
        const body = (
          <>
            <dt className="text-xs text-text-secondary">{c.label}</dt>
            <dd className="mt-1.5 text-[24px] leading-none font-semibold tabular-nums text-foreground">{c.value}</dd>
          </>
        );
        const cls = cn("block min-h-[84px] border-border px-4 py-3.5", i > 0 && "sm:border-l", i % 2 === 1 && "max-sm:border-l", i >= 2 && "max-sm:border-t", i === 4 && "max-sm:col-span-2 max-sm:border-l-0");
        return c.to ? (
          <Link key={c.label} to={c.to.to} search={c.to.search} className={cn(cls, "hover:bg-selected focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring")}>{body}</Link>
        ) : (
          <div key={c.label} className={cls} title={c.note}>{body}<span className="sr-only">{c.note}</span></div>
        );
      })}
    </dl>
  );
}

function GetStarted({ studioName, onEnquiry }: { studioName: string; onEnquiry: () => void }) {
  const biz = useBusiness();
  const steps = getStarted({ studioName, enquiries: biz.enquiries, clients: biz.clients });
  return (
    <section aria-labelledby="start-title" className="rounded-card border border-border bg-panel px-5 py-4">
      <h2 id="start-title" className="text-[15px] font-semibold text-foreground">Get started</h2>
      <p className="mt-0.5 text-xs text-text-secondary">Each step ticks itself when it’s done.</p>
      <ol className="mt-3 space-y-2">
        {steps.map((s) => (
          <li key={s.id} className="flex min-h-10 items-center justify-between gap-3">
            <span className={cn("flex items-center gap-2.5 text-sm", s.done ? "text-text-secondary line-through" : "text-foreground")}>
              {s.done ? <Check aria-hidden="true" className="size-4 text-accent-text" /> : <Circle aria-hidden="true" className="size-4 text-text-muted" />}
              {s.label}<span className="sr-only">{s.done ? " (done)" : " (to do)"}</span>
            </span>
            {s.done ? null : s.id === "studio" ? (
              <Btn asChild size="sm" variant="secondary"><Link to="/studio">Add details</Link></Btn>
            ) : (
              <Btn size="sm" onClick={onEnquiry}>Add enquiry</Btn>
            )}
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-text-secondary">Just looking around? <Link to="/settings" search={{ section: "business" }} className="underline underline-offset-2 hover:text-foreground">Add sample data</Link> in Settings → Business.</p>
    </section>
  );
}

function AttentionRow({ item }: { item: AttentionItem }) {
  const biz = useBusiness();
  const [busy, setBusy] = useState(false);
  const done = async (id: string) => {
    setBusy(true);
    try {
      await biz.completeFollowUp(id, "");
      toast.success("Follow-up marked done");
    } catch {
      toast.error("That couldn’t be saved. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  const tone = item.kind === "follow-up" && item.overdue ? "Overdue" : item.kind === "follow-up" ? "Due today" : item.kind === "unanswered" ? "Unanswered" : formatDate(item.date);
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
      <div className="min-w-0">
        {item.kind === "no-team" ? (
          <p className="truncate text-sm font-medium text-foreground">{item.title}</p>
        ) : (
          <Link to="/business/clients/$id" params={{ id: item.clientId }} className="block truncate text-sm font-medium text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring">{item.title}</Link>
        )}
        <p className="mt-0.5 truncate text-xs text-text-secondary">
          <span className={cn(item.kind === "follow-up" && item.overdue ? "font-medium text-destructive" : "")}>{tone}</span> · {item.detail}
        </p>
      </div>
      {item.kind === "follow-up" ? (
        <Btn size="sm" variant="secondary" disabled={busy} onClick={() => void done(item.followUpId)}>Mark done</Btn>
      ) : item.kind === "unanswered" ? (
        <Btn asChild size="sm" variant="secondary"><Link to="/business/clients/$id" params={{ id: item.clientId }}>Open enquiry</Link></Btn>
      ) : (
        <Btn asChild size="sm" variant="secondary"><Link to="/business/calendar" search={{ view: "day", date: item.date }}>Assign team</Link></Btn>
      )}
    </li>
  );
}

function AgendaRow({ item, today }: { item: AgendaItem; today: Day }) {
  const when = item.date === today ? "Today" : formatDay(item.date, { weekday: "short", day: "2-digit", month: "short" });
  const inner = (
    <>
      <span className="w-24 shrink-0 text-xs text-text-secondary">{when}{item.time ? <span className="block">{formatTime(item.time)}</span> : null}</span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 truncate text-sm text-foreground">
          {item.kind === "shoot" ? <CalendarClock aria-hidden="true" className="size-3.5 shrink-0 text-accent-text" /> : <MessageCircle aria-hidden="true" className="size-3.5 shrink-0 text-accent-text" />}
          <span className="truncate">{item.title}</span>
        </span>
        {item.detail ? <span className="mt-0.5 block truncate text-xs text-text-secondary">{item.detail}</span> : null}
      </span>
    </>
  );
  const cls = "flex min-h-14 items-center gap-3 px-4 py-2.5 hover:bg-selected focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";
  return (
    <li>
      {item.clientId ? (
        <Link to="/business/clients/$id" params={{ id: item.clientId }} className={cls}>{inner}</Link>
      ) : (
        <Link to="/business/calendar" search={{ view: "day", date: item.date }} className={cls}>{inner}</Link>
      )}
    </li>
  );
}

const WEEK = ["M", "T", "W", "T", "F", "S", "S"];

function MiniCalendar({ today, items, entries }: { today: Day; items: AgendaItem[]; entries: Day[] }) {
  const [month, setMonth] = useState(today);
  const busy = useMemo(() => new Set([...entries, ...items.map((i) => i.date)]), [entries, items]);
  const days = monthGrid(month);
  const current = monthOf(month);
  return (
    <section aria-labelledby="mini-title" className="rounded-card border border-border bg-panel p-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 id="mini-title" className="text-sm font-semibold text-foreground">{formatDay(month, { month: "long", year: "numeric" })}</h2>
        <div className="flex">
          <Btn size="icon" variant="ghost" className="size-9 min-h-9" aria-label="Previous month" onClick={() => setMonth((m) => addMonths(m, -1))}><ChevronLeft aria-hidden="true" /></Btn>
          <Btn size="icon" variant="ghost" className="size-9 min-h-9" aria-label="Next month" onClick={() => setMonth((m) => addMonths(m, 1))}><ChevronRight aria-hidden="true" /></Btn>
        </div>
      </div>
      <div className="grid grid-cols-7 text-center text-[10px] text-text-muted" aria-hidden="true">{WEEK.map((d, i) => <span key={i} className="py-1">{d}</span>)}</div>
      <div className="grid grid-cols-7 text-center">
        {days.map((d) => {
          const has = busy.has(d);
          const label = `${formatDate(d)}${has ? ", has work" : ""}`;
          return (
            <Link key={d} to="/business/calendar" search={{ view: "day", date: d }} aria-label={label} className={cn("relative mx-auto grid size-9 place-items-center rounded-full text-xs focus-visible:outline-2 focus-visible:outline-ring", monthOf(d) !== current ? "text-text-muted/60" : "text-foreground", d === today && "bg-primary font-semibold text-primary-foreground", d !== today && "hover:bg-selected")}>
              {Number(d.slice(8))}
              {has ? <span aria-hidden="true" className={cn("absolute bottom-1 size-1 rounded-full", d === today ? "bg-primary-foreground" : "bg-home-bronze")} /> : null}
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function RecentActivity() {
  const biz = useBusiness();
  const rows = biz.audit.slice(0, 10);
  const entryName = (id: string) => {
    const e = biz.entries.find((x) => x.id === id);
    return e ? `${e.type} · ${e.couple}` : "";
  };
  const actor = (id: string) => biz.team.find((m) => m.id === id)?.name ?? "";
  return (
    <section aria-labelledby="recent-title">
      <h2 id="recent-title" className="mb-2 text-[15px] font-semibold text-foreground">Recent activity</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-text-secondary">Changes you make in Business will be listed here.</p>
      ) : (
        <ol className="space-y-3">
          {rows.map((a) => {
            const text = a.summary ?? `${bookingWords[a.action] ?? "Changed"}${entryName(a.entityId) ? `: ${entryName(a.entityId)}` : ""}`;
            const when = new Date(a.at).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "numeric", minute: "2-digit", timeZone: biz.timezone });
            return (
              <li key={a.id} className="text-sm">
                <p className="text-foreground">{a.action === "note" ? `Note: ${text}` : text}</p>
                <p className="mt-0.5 text-[11px] text-text-muted">{when}{actor(a.actorId) ? ` · ${actor(a.actorId)}` : ""}</p>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

