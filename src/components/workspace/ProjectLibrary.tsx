import { useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Clapperboard, Globe, LayoutGrid, List, Mail, MoreHorizontal, Plus, SearchX, SlidersHorizontal, Trash2 } from "lucide-react";

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { formatEventDate } from "@/lib/home-model";
import { invitationTitle } from "@/lib/invitation/model";
import { filterSummaries, groupByMonth, nameSuffixes, summaryName, pageCount, pageRows, PAGE_SIZE, sortSummaries, toSummaries, typeLabel, type LibraryType, type ProjectSummary } from "@/lib/library-model";
import { toSort, toType, type LibrarySearch } from "@/lib/library-search";
import { todayIn } from "@/lib/business/dates";
import { relativeTime } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";

import { Btn, Card, Chip, ConfirmModal, EmptyState, SearchField, SmartImage, StatusBadge } from "./kit";
import { ProjectMenu } from "./ProjectCard";
import { useWorkspace } from "./WorkspaceStore";

const sorts = [
  { id: "edited", name: "Recently updated" },
  { id: "event", name: "Event date, newest" },
  { id: "event-old", name: "Event date, oldest" },
  { id: "created", name: "Recently created" },
  { id: "published", name: "Recently published" },
  { id: "az", name: "A–Z" },
  { id: "za", name: "Z–A" },
] as const;
const periodOptions = [
  { id: "", name: "Any date" },
  { id: "today", name: "Today" },
  { id: "week", name: "This week" },
  { id: "month", name: "This month" },
  { id: "last-month", name: "Last month" },
  { id: "year", name: "This year" },
  { id: "prev-year", name: "Previous year" },
  { id: "custom", name: "Custom range" },
] as const;
const statuses = ["Draft", "Published", "Archived"] as const;
const typeIcon = { website: Globe, card: Mail, video: Clapperboard } as const;

function useOpen() {
  const navigate = useNavigate();
  const { project } = useWorkspace();
  return (r: ProjectSummary) => {
    if (r.type === "invitation") return void navigate({ to: "/workspace/event/$id/invite/$inviteId", params: { id: r.projectId, inviteId: r.id } });
    const p = project(r.projectId);
    if (p?.album) return void navigate({ to: "/workspace/event/$id/album", params: { id: r.projectId } });
    return void navigate({ to: "/workspace/event/$id", params: { id: r.projectId } });
  };
}

function RowActions({ r }: { r: ProjectSummary }) {
  const { project, invitations, removeInvitation } = useWorkspace();
  const open = useOpen();
  const [confirm, setConfirm] = useState(false);
  if (r.type === "album") {
    const p = project(r.projectId);
    return p ? <ProjectMenu project={p} /> : null;
  }
  const inv = invitations.find((i) => i.id === r.id);
  const item = "min-h-11 cursor-pointer gap-3 rounded-xl px-3 text-sm focus:bg-selected";
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger className="grid size-11 shrink-0 place-items-center rounded-full text-text-secondary hover:bg-selected hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring" aria-label={`More actions for ${r.title}`}>
          <MoreHorizontal aria-hidden="true" className="size-5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="ds-glass w-52 rounded-2xl border-border p-2 text-foreground">
          <DropdownMenuItem className={item} onSelect={() => open(r)}>Open</DropdownMenuItem>
          {inv ? <DropdownMenuItem className={cn(item, "text-status-failed focus:text-status-failed")} onSelect={() => setConfirm(true)}><Trash2 aria-hidden="true" className="size-4" />Delete</DropdownMenuItem> : null}
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmModal open={confirm} onOpenChange={setConfirm} title={`Delete ${r.title}?`} description="This removes the invitation draft. The wedding and its other products stay." confirmLabel="Delete invitation" onConfirm={() => removeInvitation(r.id)} />
    </>
  );
}

function Thumb({ r, className }: { r: ProjectSummary; className: string }) {
  const { invitations } = useWorkspace();
  if (r.type === "invitation") {
    const Icon = typeIcon[invitations.find((i) => i.id === r.id)?.format ?? "card"];
    return <span className={cn("grid place-items-center bg-selected text-accent-text", className)}><Icon aria-hidden="true" className="size-6" strokeWidth={1.4} /></span>;
  }
  return <SmartImage src={r.thumbnail} alt="" className={className} />;
}

function Meta({ r, now }: { r: ProjectSummary; now: number }) {
  return (
    <p className="truncate text-xs text-text-secondary">
      <span>{r.eventDate ? formatEventDate(r.eventDate) || "No event date" : "No event date"}</span>
      {r.venue ? <span> · {r.venue}</span> : null}
      <span aria-hidden="true" className="px-1.5 text-text-muted">·</span>
      <span className="text-text-muted">Edited {relativeTime(r.updatedAt, Math.max(now, r.updatedAt))}</span>
    </p>
  );
}

function OpenLink({ r, children }: { r: ProjectSummary; children: ReactNode }) {
  const { project } = useWorkspace();
  const cls = "after:absolute after:inset-0 focus-visible:outline-none";
  if (r.type === "invitation") return <Link to="/workspace/event/$id/invite/$inviteId" params={{ id: r.projectId, inviteId: r.id }} className={cls}>{children}</Link>;
  if (project(r.projectId)?.album) return <Link to="/workspace/event/$id/album" params={{ id: r.projectId }} className={cls}>{children}</Link>;
  return <Link to="/workspace/event/$id" params={{ id: r.projectId }} className={cls}>{children}</Link>;
}

function GridItem({ r, now, suffix }: { r: ProjectSummary; now: number; suffix: string }) {
  return (
    <Card interactive className="relative flex min-w-0 flex-col overflow-hidden has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-ring">
      <Thumb r={r} className="aspect-[4/3] w-full" />
      <StatusBadge status={r.status} className="absolute left-3 top-3" />
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-1 p-4">
        <div className="min-w-0">
          <h3 className="truncate text-[15px] font-medium text-foreground"><OpenLink r={r}>{r.title}{suffix}</OpenLink></h3>
          {r.type === "invitation" ? <p className="truncate text-xs text-text-secondary">{r.coupleName}</p> : null}
          <div className="mt-1.5 flex min-w-0 items-center gap-2"><Chip className="h-5 shrink-0 px-2 text-[10px]">{typeLabel[r.type]}</Chip><Meta r={r} now={now} /></div>
        </div>
        <div className="relative z-10 -mr-2 -mt-1"><RowActions r={r} /></div>
      </div>
    </Card>
  );
}

function ListItem({ r, now, suffix }: { r: ProjectSummary; now: number; suffix: string }) {
  return (
    <li className="relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-selected/60 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-ring sm:grid-cols-[auto_minmax(0,1fr)_auto_auto]">
      <Thumb r={r} className="size-11 shrink-0 rounded-lg" />
      <div className="min-w-0">
        <div className="flex min-w-0 items-center gap-2">
          <p className="truncate text-sm font-medium text-foreground"><OpenLink r={r}>{summaryName(r)}{suffix}</OpenLink></p>
          <Chip className="h-5 shrink-0 px-2 text-[10px]">{typeLabel[r.type]}</Chip>
        </div>
        <Meta r={r} now={now} />
      </div>
      <StatusBadge status={r.status} className="relative z-10 max-sm:hidden" />
      <div className="relative z-10"><RowActions r={r} /></div>
    </li>
  );
}

function Select({ label, value, options, onChange }: { label: string; value: string; options: readonly { id: string; name: string }[]; onChange: (v: string) => void }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs text-text-secondary sm:flex-row sm:items-center sm:gap-2">
      <span>{label}</span>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="h-10 rounded-full border border-border bg-panel px-3 text-[13px] text-foreground focus-visible:outline-2 focus-visible:outline-ring">
        {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
      </select>
    </label>
  );
}

/**
 * The one library of all work. /projects shows every type; Albums and Invitation Studio
 * pass lockedType and their own Create button. State lives in the URL (search + onSearch).
 */
export function ProjectLibrary({ title, description, lockedType, create, search, onSearch }: { title: string; description: string; lockedType?: LibraryType; create: ReactNode; search: LibrarySearch; onSearch: (patch: LibrarySearch) => void }) {
  const { projects, invitations, now, profile } = useWorkspace();
  const today = todayIn(profile.timezone, now);
  const isMobile = useIsMobile();
  const [sheet, setSheet] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const type = lockedType ?? toType(search.type);
  const sort = toSort(search.sort);
  const view = search.view === "grid" || search.view === "list" ? search.view : isMobile ? "list" : "grid";
  const f = { q: search.q ?? "", type, status: search.status ?? "", year: search.year ?? "", period: search.period ?? "", from: search.from ?? "", to: search.to ?? "", gallery: search.gallery ?? "", expiry: search.expiry ?? "", today };
  const filtered = Boolean(f.q || f.status || f.year || f.period || f.gallery || f.expiry || (!lockedType && f.type));
  const clear = () => onSearch({ q: "", status: "", year: "", period: "", from: "", to: "", gallery: "", expiry: "", page: 0, ...(lockedType ? {} : { type: "" }) });

  const result = useMemo(() => {
    try {
      const all = toSummaries(projects, invitations, invitationTitle);
      const scoped = lockedType ? all.filter((r) => r.type === lockedType) : all;
      return { ok: true as const, all: scoped, rows: sortSummaries(filterSummaries(all, f), sort) };
    } catch {
      return { ok: false as const };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projects, invitations, lockedType, f.q, f.type, f.status, f.year, f.period, f.from, f.to, f.gallery, f.expiry, today, sort, attempt]);
  const hasGallery = result.ok && result.all.some((r) => r.galleryType);
  const hasExpiry = result.ok && result.all.some((r) => r.expiry !== null);
  const dateInput = "h-10 rounded-full border border-border bg-panel px-3 text-[13px] text-foreground focus-visible:outline-2 focus-visible:outline-ring";

  const filters = (
    <div data-tour="library-filters" className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      {!lockedType ? <Select label="Type" value={f.type} onChange={(v) => onSearch({ type: v, page: 0 })} options={[{ id: "", name: "All types" }, { id: "album", name: "Albums" }, { id: "invitation", name: "Invitations" }, { id: "website", name: "Websites" }, { id: "live", name: "Live Share" }]} /> : null}
      <Select label="Status" value={f.status} onChange={(v) => onSearch({ status: v, page: 0 })} options={[{ id: "", name: "Draft and published" }, ...statuses.map((s) => ({ id: s, name: s }))]} />
      <Select label="Event date" value={f.period} onChange={(v) => onSearch({ period: v, year: "", page: 0, ...(v === "custom" ? {} : { from: "", to: "" }) })} options={periodOptions} />
      {f.period === "custom" ? (
        <span className="flex items-center gap-2 text-xs text-text-secondary">
          <label className="flex items-center gap-1.5">From<input type="date" value={f.from} max={f.to || undefined} onChange={(e) => onSearch({ from: e.target.value, page: 0 })} className={dateInput} /></label>
          <label className="flex items-center gap-1.5">To<input type="date" value={f.to} min={f.from || undefined} onChange={(e) => onSearch({ to: e.target.value, page: 0 })} className={dateInput} /></label>
        </span>
      ) : null}
      {hasGallery && (!lockedType || lockedType === "album") ? <Select label="Gallery" value={f.gallery} onChange={(v) => onSearch({ gallery: v, page: 0 })} options={[{ id: "", name: "Any gallery" }, { id: "single", name: "Single event" }, { id: "multiple", name: "Multiple events" }]} /> : null}
      {hasExpiry ? <Select label="Expiry" value={f.expiry} onChange={(v) => onSearch({ expiry: v, page: 0 })} options={[{ id: "", name: "Any" }, { id: "active", name: "Not expired" }, { id: "expired", name: "Expired" }]} /> : null}
      <Select label="Sort" value={sort} onChange={(v) => onSearch({ sort: v === "edited" ? "" : v, page: 0 })} options={sorts} />
      <label className="flex min-h-10 items-center gap-2 text-xs text-text-secondary">
        <input type="checkbox" checked={search.group === "month"} onChange={(e) => onSearch({ group: e.target.checked ? "month" : "" })} className="size-4 accent-[var(--color-primary)]" />
        Group by month
      </label>
      {filtered ? <button type="button" onClick={clear} className="min-h-10 text-left text-[13px] text-accent-text hover:underline">Clear filters</button> : null}
    </div>
  );

  const rows = result.ok ? result.rows : [];
  const pages = pageCount(rows.length);
  const page = Math.min(Math.max(1, search.page ?? 1), pages);
  const shown = pageRows(rows, page);
  const suffixes = useMemo(() => nameSuffixes(rows), [rows]);
  const groups = search.group === "month" ? groupByMonth(shown) : [{ label: "", rows: shown }];

  return (
    <>
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-[36px] leading-tight text-foreground sm:text-[40px]">{title}</h1>
          <p className="mt-1 text-sm text-text-secondary">{description}</p>
        </div>
        <div className="shrink-0">{create}</div>
      </div>

      <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto_auto] gap-2">
        <SearchField value={f.q} onChange={(q) => onSearch({ q, page: 0 })} placeholder="Search names, couples, venues" label={`Search ${title.toLowerCase()}`} />
        <button type="button" onClick={() => setSheet(true)} className="relative grid size-11 place-items-center rounded-full border border-border bg-panel text-text-secondary focus-visible:outline-2 focus-visible:outline-ring md:hidden" aria-label="Filters">
          <SlidersHorizontal aria-hidden="true" className="size-4" />
          {filtered ? <span aria-hidden="true" className="absolute right-2 top-2 size-2 rounded-full bg-primary" /> : null}
        </button>
        <div role="group" aria-label="Layout" className="flex rounded-full border border-border bg-panel p-0.5">
          {(["grid", "list"] as const).map((mode) => {
            const Icon = mode === "grid" ? LayoutGrid : List;
            return (
              <button key={mode} type="button" aria-pressed={view === mode} aria-label={mode === "grid" ? "Grid view" : "List view"} onClick={() => onSearch({ view: mode })} className={cn("grid size-10 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-ring", view === mode ? "bg-selected text-foreground" : "text-text-secondary")}>
                <Icon aria-hidden="true" className="size-4" />
              </button>
            );
          })}
        </div>
      </div>
      <div className="mb-5 max-md:hidden">{filters}</div>
      <Sheet open={sheet} onOpenChange={setSheet}>
        <SheetContent side="bottom" className="rounded-t-3xl border-border bg-panel px-4 pb-6 pt-5">
          <SheetTitle className="mb-4 text-base font-medium text-foreground">Filters</SheetTitle>
          {filters}
          <Btn className="mt-5 w-full" onClick={() => setSheet(false)}>Show {rows.length} {rows.length === 1 ? "result" : "results"}</Btn>
        </SheetContent>
      </Sheet>

      {!result.ok ? (
        <div role="alert" className="mx-auto max-w-sm py-16 text-center">
          <p className="text-sm font-medium text-foreground">Your work couldn’t be listed.</p>
          <p className="mt-1 text-xs text-text-secondary">Nothing was lost. Try again.</p>
          <Btn className="mt-4" variant="secondary" onClick={() => setAttempt((n) => n + 1)}>Retry</Btn>
        </div>
      ) : rows.length ? (
        <>
          <p className="mb-3 text-xs text-text-secondary" aria-live="polite">
            {rows.length} {rows.length === 1 ? "result" : "results"}{pages > 1 ? ` · showing ${(page - 1) * PAGE_SIZE + 1}–${(page - 1) * PAGE_SIZE + shown.length}` : ""}
          </p>
          {groups.map((g) => (
            <section key={g.label || "all"} aria-label={g.label || undefined} className="mb-6">
              {g.label ? <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">{g.label}</h2> : null}
              {view === "grid" ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{g.rows.map((r) => <GridItem key={`${r.type}-${r.id}`} r={r} now={now} suffix={suffixes.get(`${r.type}-${r.id}`) ?? ""} />)}</div>
              ) : (
                <ul className="grid gap-0.5">{g.rows.map((r) => <ListItem key={`${r.type}-${r.id}`} r={r} now={now} suffix={suffixes.get(`${r.type}-${r.id}`) ?? ""} />)}</ul>
              )}
            </section>
          ))}
          {pages > 1 ? (
            <nav aria-label="Pages" className="mt-2 flex items-center justify-center gap-2">
              <Btn variant="secondary" size="sm" disabled={page <= 1} onClick={() => { onSearch({ page: page - 1 === 1 ? 0 : page - 1 }); window.scrollTo({ top: 0 }); }}><ChevronLeft aria-hidden="true" className="size-4" />Previous</Btn>
              <span className="px-2 text-xs text-text-secondary">Page {page} of {pages}</span>
              <Btn variant="secondary" size="sm" disabled={page >= pages} onClick={() => { onSearch({ page: page + 1 }); window.scrollTo({ top: 0 }); }}>Next<ChevronRight aria-hidden="true" className="size-4" /></Btn>
            </nav>
          ) : null}
        </>
      ) : filtered ? (
        <EmptyState icon={SearchX} title="Nothing matches" body="Try a different search, or clear the filters to see everything." action={<Btn variant="secondary" onClick={clear}>Clear filters</Btn>} />
      ) : (
        <EmptyState icon={Plus} title={lockedType ? `No ${typeLabel[lockedType].toLowerCase()}s yet` : "Nothing here yet"} body="Start with the couple’s names and date. Everything else can wait." action={create} />
      )}
      <p className="mt-6 text-xs text-text-muted">Archived work is hidden unless you filter by Status: Archived.</p>
    </>
  );
}
