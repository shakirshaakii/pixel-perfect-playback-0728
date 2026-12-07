import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { ChevronLeft, ChevronRight, Plus, Users } from "lucide-react";
import { toast } from "sonner";

import { useBusiness } from "@/components/business/BusinessStore";
import { Btn, SearchField } from "@/components/workspace/kit";
import { addDays, addMonths, daysInMonth, formatDay, formatTime, monthGrid, monthOf, weekDays, type Day } from "@/lib/business/dates";
import { availableThisMonth, canEditBookings, entriesByDate, overlapsOn, pendingEnquiries, upcoming, visibleEntries, type CalendarEntry, type CalendarView } from "@/lib/business/model";
import { cn } from "@/lib/utils";


import { EntrySheet } from "./EntrySheet";
import { QuickBookSheet } from "./QuickBookSheet";
import { StatusLabel, StatusSelect, statusDot } from "./status";

export type CalendarState = { view: CalendarView; date: Day; cancelled: boolean; q: string };

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const entryLabel = (e: CalendarEntry) => `${e.couple}, ${e.type}${e.time ? `, ${formatTime(e.time)}` : ""}, ${e.status}`;

export function CalendarTab({ state, onChange }: { state: CalendarState; onChange: (patch: Partial<CalendarState>) => void }) {
  const biz = useBusiness();
  const editable = canEditBookings(biz.viewer);
  const [quickDate, setQuickDate] = useState<Day | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const visible = useMemo(() => visibleEntries(biz.entries, biz.viewer, { showCancelled: state.cancelled, query: state.q }), [biz.entries, biz.viewer, state.cancelled, state.q]);
  const byDate = useMemo(() => entriesByDate(visible), [visible]);
  // Availability always counts every live booking, even ones filtered out of view.
  const allLive = useMemo(() => visibleEntries(biz.entries, { memberId: "", role: "owner", permissions: [] }, { showCancelled: false }), [biz.entries]);
  const busy = useMemo(() => new Set(allLive.map((e) => e.date)), [allLive]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey || (t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)))) return;
      if (document.querySelector("[role=dialog]")) return;
      if (e.key === "n" || e.key === "N") {
        if (!editable) return;
        e.preventDefault();
        setQuickDate(state.date < biz.today ? biz.today : state.date);
      } else if (e.key === "/") {
        e.preventDefault();
        searchRef.current?.querySelector("input")?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editable, state.date, biz.today]);

  const move = (id: string, date: Day) => {
    const entry = biz.entries.find((e) => e.id === id);
    if (!entry || entry.date === date || !editable || entry.status === "Cancelled") return;
    const clash = overlapsOn(biz.entries, date, [id]);
    biz.updateEntry(id, { date });
    const when = formatDay(date, { day: "numeric", month: "short" });
    if (clash.length) toast.warning(`Moved to ${when}. Also that day: ${clash.map((c) => `${c.couple} (${c.type})`).join(", ")}`);
    else toast.success(`Moved ${entry.couple} · ${entry.type} to ${when}`);
  };
  const dropProps = (date: Day) =>
    editable
      ? {
          onDragOver: (e: DragEvent) => { if (e.dataTransfer.types.includes("text/ds-entry")) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; } },
          onDrop: (e: DragEvent) => { const id = e.dataTransfer.getData("text/ds-entry"); if (id) { e.preventDefault(); move(id, date); } },
        }
      : {};

  const step = (dir: -1 | 1) => onChange({ date: state.view === "month" ? addMonths(state.date, dir) : addDays(state.date, state.view === "week" ? 7 * dir : dir) });
  const title =
    state.view === "month" ? formatDay(state.date, { month: "long", year: "numeric" })
    : state.view === "week" ? (() => { const w = weekDays(state.date); return `${formatDay(w[0] ?? state.date, { day: "numeric", month: "short" })} – ${formatDay(w[6] ?? state.date, { day: "numeric", month: "short", year: "numeric" })}`; })()
    : formatDay(state.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const chip = (e: CalendarEntry, compact: boolean) => (
    <button
      key={e.id}
      type="button"
      draggable={editable && e.status !== "Cancelled"}
      onDragStart={(ev) => { ev.dataTransfer.setData("text/ds-entry", e.id); ev.dataTransfer.effectAllowed = "move"; }}
      onClick={(ev) => { ev.stopPropagation(); setOpenId(e.id); }}
      aria-label={entryLabel(e)}
      title={entryLabel(e)}
      className={cn(
        "relative grid w-full min-w-0 rounded-md border bg-panel px-1.5 text-left leading-4 text-foreground hover:border-border-strong focus-visible:outline-2 focus-visible:outline-ring",
        e.status === "Enquiry" || e.status === "Tentative" ? "border-dashed border-border-strong" : "border-border",
        e.status === "Cancelled" && "text-text-muted line-through",
        compact ? "py-1 text-[11px]" : "min-h-11 py-1.5 text-xs",
      )}
    >
      <span className="flex min-w-0 items-center gap-1.5">
        <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", statusDot[e.status])} />
        <span className="min-w-0 truncate font-medium">{e.couple}</span>
        {e.team.length ? <span aria-hidden="true" className="ml-auto flex shrink-0 items-center gap-0.5 text-[10px] text-text-muted"><Users className="size-3" strokeWidth={1.7} />{e.team.length}</span> : null}
      </span>
      <span className="truncate pl-3 text-[10px] text-text-secondary">{[e.time ? formatTime(e.time) : "", e.type, compact || e.status === "Booked" ? "" : e.status].filter(Boolean).join(" · ")}</span>
    </button>
  );

  const addButton = (date: Day, label: string) =>
    editable ? <button type="button" aria-label={label} onClick={() => setQuickDate(date)} className="absolute inset-0 rounded-[inherit] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring" /> : null;

  return (
    <div className="mt-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <Btn size="sm" variant="secondary" onClick={() => onChange({ date: biz.today })}>Today</Btn>
          <button type="button" aria-label="Previous" onClick={() => step(-1)} className="grid size-9 place-items-center rounded-full text-text-secondary hover:bg-selected hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"><ChevronLeft className="size-4" aria-hidden="true" /></button>
          <button type="button" aria-label="Next" onClick={() => step(1)} className="grid size-9 place-items-center rounded-full text-text-secondary hover:bg-selected hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"><ChevronRight className="size-4" aria-hidden="true" /></button>
        </div>
        <h2 className="min-w-0 truncate text-base font-semibold text-foreground" aria-live="polite">{title}</h2>
        <div className="ml-auto hidden items-center gap-2 md:flex">
          <div role="group" aria-label="Calendar view" className="inline-flex rounded-full border border-border p-0.5">
            {(["month", "week", "day"] as const).map((v) => (
              <button key={v} type="button" aria-pressed={state.view === v} onClick={() => onChange({ view: v })} className={cn("min-h-8 rounded-full px-3 text-xs font-medium", state.view === v ? "bg-selected text-foreground" : "text-text-secondary hover:text-foreground")}>{v === "month" ? "Month" : v === "week" ? "Week" : "Day"}</button>
            ))}
          </div>
          <div ref={searchRef} className="w-56"><SearchField value={state.q} onChange={(q) => onChange({ q })} placeholder="Search  ( / )" label="Search bookings" className="[&_input]:h-9" /></div>
          <label className="flex min-h-9 items-center gap-2 text-xs text-text-secondary">
            <input type="checkbox" checked={state.cancelled} onChange={(e) => onChange({ cancelled: e.target.checked })} className="accent-[var(--primary)]" /> Show cancelled
          </label>
          {editable ? <Btn size="sm" onClick={() => setQuickDate(state.date < biz.today ? biz.today : state.date)}><Plus aria-hidden="true" />New booking <kbd className="ml-1 rounded border border-primary-foreground/30 px-1 text-[10px]">N</kbd></Btn> : null}
        </div>
      </div>

      <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1fr)_280px]">
        {/* Desktop views */}
        <div className="hidden min-w-0 md:block">
          {state.view === "month" ? (
            <div role="grid" aria-label={title} className="overflow-hidden rounded-card border border-border">
              <div role="row" className="grid grid-cols-7 border-b border-border bg-background">
                {WEEKDAYS.map((d) => <div key={d} role="columnheader" className="px-2 py-1.5 text-[11px] font-medium text-text-muted">{d}</div>)}
              </div>
              {weeksOf(monthGrid(state.date)).map((week) => (
              <div key={week[0]} role="row" className="grid grid-cols-7">
                {week.map((day) => {
                  const list = byDate.get(day) ?? [];
                  const inMonth = monthOf(day) === monthOf(state.date);
                  const free = !busy.has(day);
                  const past = day < biz.today;
                  const shown = list.slice(0, 2);
                  return (
                    <div key={day} role="gridcell" aria-label={`${formatDay(day, { weekday: "long", day: "numeric", month: "long" })}${free ? ", available" : `, ${list.length} booking${list.length === 1 ? "" : "s"}`}`} {...dropProps(day)} className={cn("relative min-h-[112px] border-b border-r border-border p-1.5 last:border-r-0", !inMonth && "bg-background")}>
                      {addButton(day, `New booking on ${formatDay(day, { day: "numeric", month: "long" })}`)}
                      <div className="pointer-events-none relative grid gap-1">
                        <div className="flex items-center justify-between">
                          <span className={cn("grid size-6 place-items-center rounded-full text-xs", day === biz.today ? "bg-primary font-semibold text-primary-foreground" : inMonth ? "text-foreground" : "text-text-muted")}>{Number(day.slice(8))}</span>
                          {free && inMonth && !past ? <span className="text-[10px] text-text-muted">Available</span> : null}
                        </div>
                        <div className="pointer-events-auto grid gap-1">{shown.map((e) => chip(e, true))}</div>
                        {list.length > shown.length ? (
                          <button type="button" onClick={() => onChange({ view: "day", date: day })} className="pointer-events-auto w-fit text-[11px] text-text-secondary hover:text-foreground">+{list.length - shown.length} more</button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
              ))}
            </div>
          ) : state.view === "week" ? (
            <div className="grid grid-cols-7 overflow-hidden rounded-card border border-border">
              {weekDays(state.date).map((day) => {
                const list = byDate.get(day) ?? [];
                return (
                  <section key={day} aria-label={formatDay(day, { weekday: "long", day: "numeric", month: "long" })} {...dropProps(day)} className="relative min-h-[420px] border-r border-border p-2 last:border-r-0">
                    {addButton(day, `New booking on ${formatDay(day, { day: "numeric", month: "long" })}`)}
                    <div className="pointer-events-none relative">
                      <p className="text-[11px] text-text-muted">{formatDay(day, { weekday: "short" })}</p>
                      <p className={cn("mb-2 text-sm font-semibold", day === biz.today ? "text-accent-text" : "text-foreground")}>{Number(day.slice(8))}</p>
                      <div className="pointer-events-auto grid gap-1.5">{list.map((e) => chip(e, false))}</div>
                      {!busy.has(day) && day >= biz.today ? <p className="mt-1 text-[10px] text-text-muted">Available</p> : null}
                    </div>
                  </section>
                );
              })}
            </div>
          ) : (
            <DayList day={state.date} entries={byDate.get(state.date) ?? []} free={!busy.has(state.date)} onOpen={setOpenId} onAdd={editable ? () => setQuickDate(state.date) : undefined} />
          )}
        </div>

        {/* Mobile agenda */}
        <MobileAgenda state={state} onChange={onChange} byDate={byDate} busy={busy} onOpen={setOpenId} />

        <Overview onOpen={setOpenId} onPick={(d) => (editable ? setQuickDate(d) : onChange({ view: "day", date: d }))} />
      </div>

      {editable ? (
        <button type="button" aria-label="New booking" onClick={() => setQuickDate(state.date < biz.today ? biz.today : state.date)} className="fixed bottom-6 right-5 z-30 grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:hidden">
          <Plus className="size-6" aria-hidden="true" />
        </button>
      ) : null}

      <QuickBookSheet open={quickDate !== null} onOpenChange={(o) => !o && setQuickDate(null)} date={quickDate ?? biz.today} onSaved={(d) => onChange({ date: d })} />
      <EntrySheet entryId={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}

function DayList({ day, entries, free, onOpen, onAdd }: { day: Day; entries: CalendarEntry[]; free: boolean; onOpen: (id: string) => void; onAdd: (() => void) | undefined }) {
  const biz = useBusiness();
  const editable = canEditBookings(biz.viewer);
  const name = (id: string) => biz.team.find((m) => m.id === id)?.name ?? "";
  return (
    <div className="rounded-card border border-border">
      {entries.length ? (
        <ul className="divide-y divide-border">
          {entries.map((e) => (
            <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
              <button type="button" onClick={() => onOpen(e.id)} className="min-w-0 text-left focus-visible:outline-2 focus-visible:outline-ring">
                <p className={cn("truncate text-sm font-medium text-foreground", e.status === "Cancelled" && "line-through text-text-muted")}>{e.couple} · {e.type}</p>
                <p className="truncate text-xs text-text-secondary">{[e.time ? formatTime(e.time) : "Time not set", e.venue].filter(Boolean).join(" · ")}</p>
                {e.team.length ? <p className="mt-1 flex items-center gap-1 text-[11px] text-text-muted"><Users aria-hidden="true" className="size-3" strokeWidth={1.7} />{e.team.map(name).join(", ")}</p> : null}
              </button>
              {editable ? <StatusSelect status={e.status} label={`Status for ${e.couple} ${e.type}`} onChange={(s) => { biz.updateEntry(e.id, { status: s }); toast.success(`Marked ${s}`); }} /> : <StatusLabel status={e.status} />}
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-4 py-10 text-center text-sm text-text-secondary">{free ? "Available — nothing booked on this day." : "Nothing to show with the current filters."}</p>
      )}
      {onAdd ? <div className="border-t border-border p-3"><Btn size="sm" variant="secondary" onClick={onAdd}><Plus aria-hidden="true" />Add booking on {formatDay(day, { day: "numeric", month: "short" })}</Btn></div> : null}
    </div>
  );
}

function MobileAgenda({ state, onChange, byDate, busy, onOpen }: { state: CalendarState; onChange: (patch: Partial<CalendarState>) => void; byDate: Map<Day, CalendarEntry[]>; busy: Set<Day>; onOpen: (id: string) => void }) {
  const biz = useBusiness();
  const days = daysInMonth(state.date);
  const stripRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    stripRef.current?.querySelector<HTMLElement>("[aria-current=date]")?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [state.date]);
  const agendaDays = days.filter((d) => d >= state.date && (byDate.get(d)?.length ?? 0) > 0);
  return (
    <div className="min-w-0 md:hidden">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs text-text-secondary">Tap a day to jump to it.</p>
        <label className="flex min-h-11 items-center gap-2 text-xs text-text-secondary">
          <input type="checkbox" checked={state.cancelled} onChange={(e) => onChange({ cancelled: e.target.checked })} className="accent-[var(--primary)]" /> Show cancelled
        </label>
      </div>
      <div ref={stripRef} className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-2" role="group" aria-label="Days this month">
        {days.map((d) => {
          const count = byDate.get(d)?.length ?? 0;
          return (
            <button key={d} type="button" aria-current={d === state.date ? "date" : undefined} aria-label={`${formatDay(d, { weekday: "long", day: "numeric", month: "long" })}${count ? `, ${count} booking${count === 1 ? "" : "s"}` : busy.has(d) ? "" : ", available"}`} onClick={() => onChange({ date: d })}
              className={cn("grid min-h-14 w-11 shrink-0 place-items-center rounded-xl border text-center", d === state.date ? "border-primary bg-selected" : "border-border", d === biz.today && "font-semibold")}>
              <span className="text-[10px] text-text-muted">{formatDay(d, { weekday: "narrow" })}</span>
              <span className="text-sm text-foreground">{Number(d.slice(8))}</span>
              <span aria-hidden="true" className={cn("size-1 rounded-full", count ? "bg-primary" : "bg-transparent")} />
            </button>
          );
        })}
      </div>
      <div className="mt-2 grid gap-3">
        {!busy.has(state.date) ? <p className="rounded-xl border border-dashed border-border px-3 py-2.5 text-xs text-text-secondary">{formatDay(state.date, { weekday: "short", day: "numeric", month: "short" })} is available.</p> : null}
        {agendaDays.length ? agendaDays.map((d) => (
          <section key={d} aria-label={formatDay(d, { weekday: "long", day: "numeric", month: "long" })}>
            <h3 className="mb-1 text-xs font-medium text-text-secondary">{formatDay(d, { weekday: "short", day: "numeric", month: "short" })}</h3>
            <ul className="grid gap-1.5">
              {(byDate.get(d) ?? []).map((e) => (
                <li key={e.id}>
                  <button type="button" onClick={() => onOpen(e.id)} className="grid min-h-14 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border border-border bg-panel px-3 py-2 text-left">
                    <span className="min-w-0">
                      <span className={cn("block truncate text-sm font-medium text-foreground", e.status === "Cancelled" && "line-through text-text-muted")}>{e.couple}</span>
                      <span className="block truncate text-xs text-text-secondary">{[e.type, e.time ? formatTime(e.time) : "", e.venue].filter(Boolean).join(" · ")}</span>
                    </span>
                    <StatusLabel status={e.status} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )) : <p className="py-6 text-center text-sm text-text-secondary">No bookings for the rest of this month.</p>}
        <div className="flex justify-between">
          <Btn size="sm" variant="ghost" onClick={() => onChange({ date: `${monthOf(addMonths(state.date, -1))}-01` })}><ChevronLeft aria-hidden="true" />Previous month</Btn>
          <Btn size="sm" variant="ghost" onClick={() => onChange({ date: `${monthOf(addMonths(state.date, 1))}-01` })}>Next month<ChevronRight aria-hidden="true" /></Btn>
        </div>
      </div>
    </div>
  );
}

function Overview({ onOpen, onPick }: { onOpen: (id: string) => void; onPick: (day: Day) => void }) {
  const biz = useBusiness();
  const scoped = visibleEntries(biz.entries, biz.viewer, { showCancelled: false });
  const next = upcoming(scoped, biz.today, 7);
  const free = availableThisMonth(biz.entries, biz.today);
  const enquiries = pendingEnquiries(scoped);
  const row = (e: CalendarEntry) => (
    <li key={e.id}>
      <button type="button" onClick={() => onOpen(e.id)} className="grid min-h-11 w-full grid-cols-[44px_minmax(0,1fr)] items-center gap-2 rounded-lg px-1.5 text-left hover:bg-selected focus-visible:outline-2 focus-visible:outline-ring">
        <span className="text-[11px] leading-tight text-text-secondary">{formatDay(e.date, { day: "numeric", month: "short" })}</span>
        <span className="min-w-0">
          <span className="block truncate text-[13px] text-foreground">{e.couple}</span>
          <span className="flex items-center gap-1.5 truncate text-[11px] text-text-muted">{e.type}<span aria-hidden="true">·</span><StatusLabel status={e.status} className="text-[11px]" /></span>
        </span>
      </button>
    </li>
  );
  const block = "border-b border-border px-3 py-3 last:border-b-0";
  const h = "mb-1.5 flex items-baseline justify-between text-xs font-medium text-text-secondary";
  return (
    <aside aria-label="Today and upcoming" className="h-fit rounded-card border border-border">
      <p className="border-b border-border px-3 py-2.5 text-sm font-semibold text-foreground">Today and upcoming</p>
      <section className={block}>
        <h3 className={h}>Upcoming shoots <span className="text-text-muted">{next.length}</span></h3>
        {next.length ? <ul>{next.map(row)}</ul> : <p className="text-xs text-text-muted">Nothing booked ahead yet.</p>}
      </section>
      <section className={block}>
        <h3 className={h}>Available this month <span className="text-foreground">{free.length}</span></h3>
        {free.length ? (
          <div className="flex flex-wrap gap-1.5">
            {free.slice(0, 3).map((d) => <button key={d} type="button" onClick={() => onPick(d)} className="min-h-9 rounded-full border border-border px-3 text-xs text-foreground hover:border-border-strong">{formatDay(d, { weekday: "short", day: "numeric", month: "short" })}</button>)}
          </div>
        ) : <p className="text-xs text-text-muted">No free dates left this month.</p>}
      </section>
      <section className={block}>
        <h3 className={h}>Pending enquiries <span className="text-text-muted">{enquiries.length}</span></h3>
        {enquiries.length ? <ul>{enquiries.slice(0, 4).map(row)}</ul> : <p className="text-xs text-text-muted">No open enquiries.</p>}
      </section>
      <section className={block}>
        <h3 className={h}>Follow-ups due <span className="text-text-muted">{biz.due.length}</span></h3>
        {biz.due.length ? (
          <ul className="grid gap-1">
            {biz.due.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-2 text-xs">
                <button type="button" onClick={() => onOpen(r.eventId)} className="min-h-9 min-w-0 truncate text-left text-foreground hover:underline">{r.title} · {formatDay(r.dueDate, { day: "numeric", month: "short" })}</button>
                <button type="button" onClick={() => biz.dismissReminder(r.id)} className="min-h-9 shrink-0 px-1 text-text-secondary hover:text-foreground">Done</button>
              </li>
            ))}
          </ul>
        ) : <p className="text-xs text-text-muted">Nothing due today.</p>}
      </section>
      <section className={block}>
        <h3 className={h}>Delivery deadlines</h3>
        <p className="text-xs text-text-muted">Not tracked yet. Delivery dates arrive with project progress.</p>
      </section>
    </aside>
  );
}

/** Split a flat month grid into rows of seven days for the grid/row/cell structure. */
function weeksOf(days: string[]): string[][] {
  const weeks: string[][] = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  return weeks;
}
