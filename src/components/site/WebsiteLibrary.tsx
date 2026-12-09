/**
 * Website entry: four website-type panels, a compact template grid on the left and a large
 * scrolling live preview on the right. Previewing never creates a site; "Use this template"
 * asks for a name and creates exactly one website.
 */
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { Briefcase, Check, Images, LayoutTemplate, Loader2, SlidersHorizontal, UserRound, X, type LucideIcon } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { IconBtn, StudioTopBar } from "@/components/invitation/StudioChrome";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Btn, Chip, inputStyles, SearchField } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import {
  activeSiteFilterCount,
  emptySiteFilters,
  filterSiteTemplates,
  siteCategories,
  siteCategoryCopy,
  siteFilterGroups,
  siteSortOptions,
  sortSiteTemplates,
  templatesInCategory,
  type SiteCategory,
  type SiteFilterKey,
  type SiteFilters,
  type SiteSort,
  type SiteTemplate,
} from "@/lib/site/catalogue";
import { galleryById, heroById, navById, sitePaletteById, siteTypeById } from "@/lib/site/dna";
import type { SiteContent } from "@/lib/site/sample-content";
import { suggestedWebsiteName, WEBSITE_NAME_MAX } from "@/lib/site/websites";
import { cn } from "@/lib/utils";

import { MyWebsites } from "./MyWebsites";
import { SiteDevicePreview, SiteDeviceToggle, SiteThumb, useSampleContent, type SiteDevice } from "./SitePreview";
import { useCreateWebsite, websitesQuery } from "./website-data";

export const categoryIcon: Record<SiteCategory, LucideIcon> = { business: Briefcase, portfolio: Images, "one-page": LayoutTemplate, brand: UserRound };

function FilterGroups({ filters, onChange }: { filters: SiteFilters; onChange: (f: SiteFilters) => void }) {
  const toggle = (key: SiteFilterKey, value: string) => {
    const list = filters[key];
    onChange({ ...filters, [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value] });
  };
  return (
    <div className="space-y-4">
      {siteFilterGroups.map((g) => (
        <fieldset key={g.key}>
          <legend className="mb-2 text-xs font-medium text-text-secondary">{g.label}{filters[g.key].length ? <span className="ml-1.5 text-accent-text">· {filters[g.key].length}</span> : null}</legend>
          <div className="flex flex-wrap gap-1.5">
            {g.values.map((v) => <Chip key={v} active={filters[g.key].includes(v)} onClick={() => toggle(g.key, v)}>{v}</Chip>)}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

function Dna({ t }: { t: SiteTemplate }) {
  const parts = [
    ["Hero", heroById(t.dna.hero).name],
    ["Navigation", navById(t.dna.nav).name],
    ["Gallery", galleryById(t.dna.gallery).name],
    ["Colours", sitePaletteById(t.dna.palette).name],
    ["Type", siteTypeById(t.dna.type).name],
  ];
  return (
    <dl className="flex flex-wrap gap-x-5 gap-y-1 text-xs">
      {parts.map(([k, v]) => (
        <div key={k} className="flex gap-1.5"><dt className="text-text-muted">{k}</dt><dd className="text-text-secondary">{v}</dd></div>
      ))}
    </dl>
  );
}

/** Larger hover preview, drawn beside the tile so the grid never moves. */
function HoverPeek({ peek, content }: { peek: { t: SiteTemplate; x: number; y: number } | null; content: SiteContent }) {
  if (!peek) return null;
  return (
    <div className="pointer-events-none fixed z-[80] w-[440px] overflow-hidden rounded-xl border border-border bg-panel shadow-[0_24px_60px_-20px_rgba(41,39,34,.4)]" style={{ left: peek.x, top: peek.y }} aria-hidden="true">
      <SiteThumb template={peek.t} content={content} sections={3} className="h-[300px]" />
      <p className="border-t border-border px-3 py-2 text-[13px] text-foreground">{peek.t.name}</p>
    </div>
  );
}

function FullscreenSite({ t, content, onClose, action }: { t: SiteTemplate; content: SiteContent; onClose: () => void; action: ReactNode }) {
  const [device, setDevice] = useState<SiteDevice>("desktop");
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={`${t.name} preview`} className="fixed inset-0 z-[70] flex flex-col bg-invite-canvas">
      <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-panel px-3">
        <p className="min-w-0 truncate text-sm text-text-secondary">Preview · <span className="text-foreground">{t.name}</span></p>
        <div className="flex items-center gap-2">
          <SiteDeviceToggle device={device} onChange={setDevice} />
          {action}
          <IconBtn label="Close preview" onClick={onClose}><X className="size-5" strokeWidth={1.5} aria-hidden="true" /></IconBtn>
        </div>
      </div>
      <div className="min-h-0 flex-1 p-3 sm:p-6">
        <SiteDevicePreview template={t} content={content} device={device} label={`${t.name} · sample preview`} />
      </div>
    </div>
  );
}

/** Four equal website-type panels with radio-group keyboard behaviour (arrow keys move and select). */
function CategoryPanels({ category, onCategory, content }: { category: SiteCategory; onCategory: (c: SiteCategory) => void; content: SiteContent }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: ReactKeyboardEvent, index: number) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (index + step + siteCategories.length) % siteCategories.length;
    const cat = siteCategories[next];
    if (!cat) return;
    onCategory(cat.id);
    refs.current[next]?.focus();
  };
  return (
    <div role="radiogroup" aria-label="Website type" className="-mx-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-3 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 xl:grid-cols-4">
      {siteCategories.map((c, i) => {
        const on = c.id === category;
        const copy = siteCategoryCopy[c.id];
        const Icon = categoryIcon[c.id];
        const list = templatesInCategory(c.id);
        const sample = list[0];
        return (
          <div
            key={c.id}
            className={cn(
              "relative grid w-[260px] shrink-0 snap-start grid-cols-[minmax(0,1fr)_88px] gap-3 rounded-xl border p-3 transition-[transform,border-color,background-color] duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring sm:w-auto",
              on ? "border-home-bronze bg-home-bronze-soft" : "border-home-line bg-home-surface hover:-translate-y-px hover:border-home-line-hover",
            )}
          >
            {/* The radio covers the whole panel; the thumbnail sits beside it so no button holds another. */}
            <button
              ref={(el) => { refs.current[i] = el; }}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={`${copy.title}. ${copy.promise} ${list.length} templates`}
              tabIndex={on ? 0 : -1}
              onClick={() => onCategory(c.id)}
              onKeyDown={(e) => onKey(e, i)}
              className="min-w-0 text-left outline-hidden before:absolute before:inset-0 before:rounded-xl"
            >
              <span className="flex items-center gap-2">
                <Icon aria-hidden="true" className="size-4 shrink-0 text-home-bronze" strokeWidth={1.5} />
                <span className="truncate text-sm font-medium text-home-ink">{copy.title}</span>
              </span>
              <span className="mt-1 block text-[13px] leading-snug text-home-ink">{copy.promise}</span>
              <span className="mt-1 hidden text-xs leading-snug text-home-ink-muted 2xl:block">{copy.forWho}</span>
              <span className="mt-1.5 block text-xs text-home-ink-muted">{list.length} templates</span>
            </button>
            <span className="pointer-events-none relative block h-[66px] self-center overflow-hidden rounded-md border border-home-line bg-home-surface">
              {sample ? <SiteThumb template={sample} content={content} sections={1} /> : null}
            </span>
            {on ? <span className="pointer-events-none absolute right-2 top-2 grid size-5 place-items-center rounded-full bg-home-bronze text-home-on-bronze"><Check aria-hidden="true" className="size-3" /></span> : null}
          </div>
        );
      })}
    </div>
  );
}

/** "Use this template" with its small inline name step. Disabled (with a reason) until a template is chosen. */
function UseTemplate({ template, content, compact }: { template: SiteTemplate | null; content: SiteContent; compact?: boolean }) {
  const { profile } = useWorkspace();
  const { create, pending, error } = useCreateWebsite();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [touched, setTouched] = useState(false);
  const button = "ml-1 inline-flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
  if (!template) {
    return (
      <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span tabIndex={0} className="rounded-full focus-visible:outline-2 focus-visible:outline-ring">
            <button type="button" disabled aria-describedby="use-template-hint" className={cn(button, "pointer-events-none opacity-45")}>Use this template</button>
          </span>
        </TooltipTrigger>
        <TooltipContent id="use-template-hint" className="z-[90]">Choose a template first</TooltipContent>
      </Tooltip>
      </TooltipProvider>
    );
  }
  const empty = touched && !name.trim();
  return (
    <Popover open={open} onOpenChange={(o) => { setOpen(o); if (o) { setName(suggestedWebsiteName(profile.name, template)); setTouched(false); } }}>
      <PopoverTrigger asChild>
        <button type="button" className={button}>{compact ? "Use" : "Use this template"}</button>
      </PopoverTrigger>
      <PopoverContent align="end" className="z-[90] w-[320px] rounded-2xl border-border p-4 text-foreground">
        <form
          noValidate
          onSubmit={(e) => { e.preventDefault(); setTouched(true); if (name.trim()) void create(template, name, content); }}
        >
          <label htmlFor="website-name" className="text-sm font-medium">Name your website</label>
          <p className="mt-0.5 text-xs text-text-secondary">Only you see this name. You can change it later.</p>
          <input
            id="website-name"
            autoFocus
            value={name}
            maxLength={WEBSITE_NAME_MAX}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => setTouched(true)}
            aria-invalid={empty}
            aria-describedby={empty ? "website-name-error" : undefined}
            className={cn(inputStyles, "mt-2")}
          />
          {empty ? <p id="website-name-error" className="mt-1.5 text-xs text-destructive">Enter a name for your website.</p> : null}
          {error ? <p role="alert" className="mt-1.5 text-xs text-destructive">{error}</p> : null}
          <div className="mt-4 flex justify-end gap-2">
            <Btn type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Btn>
            <Btn type="submit" disabled={pending}>{pending ? <><Loader2 aria-hidden="true" className="size-4 animate-spin" />Creating…</> : `Create with ${template.name}`}</Btn>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}

function PreviewEmpty() {
  return (
    <div className="grid size-full place-items-center rounded-xl border border-dashed border-home-line bg-home-surface/60 p-8 text-center">
      <div>
        <div className="flex justify-center gap-3" aria-hidden="true">
          {siteCategories.map((c) => { const Icon = categoryIcon[c.id]; return <span key={c.id} className="grid size-10 place-items-center rounded-full bg-home-bronze-soft text-home-bronze"><Icon className="size-4" strokeWidth={1.5} /></span>; })}
        </div>
        <p className="mt-5 font-display text-[28px] leading-tight text-home-ink">Choose a template to preview the full website</p>
        <p className="mx-auto mt-2 max-w-[420px] text-sm text-home-ink-muted">Pick any design on the left. Its complete website appears here, ready to scroll and click through.</p>
      </div>
    </div>
  );
}

export function WebsiteLibrary({ view, category, filters, selectedId, onView, onCategory, onFilters, onSelect, onBack }: {
  view: "templates" | "mine";
  category: SiteCategory;
  filters: SiteFilters;
  selectedId: string | null;
  onView: (v: "templates" | "mine") => void;
  onCategory: (c: SiteCategory) => void;
  onFilters: (f: SiteFilters) => void;
  onSelect: (id: string | null) => void;
  onBack: () => void;
}) {
  const content = useSampleContent();
  const sites = useQuery(websitesQuery);
  const [device, setDevice] = useState<SiteDevice>("desktop");
  const [fullscreen, setFullscreen] = useState(false);
  const [peek, setPeek] = useState<{ t: SiteTemplate; x: number; y: number } | null>(null);
  const peekTimer = useRef<number | undefined>(undefined);
  const grid = useRef<HTMLDivElement>(null);
  const scrollByCat = useRef<Partial<Record<SiteCategory, number>>>({});

  const all = templatesInCategory(category);
  const list = sortSiteTemplates(filterSiteTemplates(all, filters), filters.sort);
  // Nothing is selected until the photographer chooses a template.
  const focus = all.find((t) => t.id === selectedId) ?? null;
  const active = activeSiteFilterCount(filters);
  const cat = siteCategories.find((c) => c.id === category)!;
  const copy = siteCategoryCopy[category];

  useLayoutEffect(() => {
    if (grid.current) grid.current.scrollTop = scrollByCat.current[category] ?? 0;
  }, [category]);
  useEffect(() => () => window.clearTimeout(peekTimer.current), []);

  const hidePeek = () => { window.clearTimeout(peekTimer.current); setPeek(null); };
  const showPeek = (t: SiteTemplate, el: HTMLElement) => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    window.clearTimeout(peekTimer.current);
    peekTimer.current = window.setTimeout(() => {
      const r = el.getBoundingClientRect();
      const w = 440, h = 336, gap = 12;
      const x = r.right + gap + w < window.innerWidth ? r.right + gap : Math.max(8, r.left - gap - w);
      const y = Math.min(Math.max(72, r.top - 40), window.innerHeight - h - 8);
      setPeek({ t, x, y });
    }, 450);
  };

  const choose = (t: SiteTemplate) => {
    hidePeek();
    onSelect(t.id);
    if (!window.matchMedia("(min-width: 1024px)").matches) setFullscreen(true);
  };

  const reset = () => onFilters({ ...emptySiteFilters, sort: filters.sort });
  const mineCount = sites.data?.length ?? 0;

  const tabs = (
    <div role="tablist" aria-label="Website" className="inline-flex rounded-full border border-border bg-panel p-1">
      {([["templates", "Templates"], ["mine", mineCount ? `My websites (${mineCount})` : "My websites"]] as const).map(([id, label]) => (
        <button key={id} type="button" role="tab" aria-selected={view === id} onClick={() => onView(id)} className={cn("min-h-8 rounded-full px-3.5 text-sm focus-visible:outline-2 focus-visible:outline-ring", view === id ? "bg-home-bronze-soft font-medium text-home-ink" : "text-text-secondary hover:text-foreground")}>{label}</button>
      ))}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-invite-canvas text-foreground">
      <StudioTopBar
        title="Studio website"
        subtitle={view === "mine" ? "Your saved websites" : "Template previews · Sample wedding photography"}
        status={view === "mine" ? "websites" : "preview"}
        stepLabel={tabs}
        onBack={onBack}
        backLabel="Back to workspace"
        {...(focus && view === "templates" ? { onPreview: () => setFullscreen(true) } : {})}
        action={view === "templates" ? <UseTemplate template={focus} content={content} /> : null}
      />
      <div className="flex justify-center border-b border-border bg-panel py-2 md:hidden">{tabs}</div>

      {view === "mine" ? (
        <MyWebsites query={sites} onChooseTemplate={() => onView("templates")} />
      ) : (
        <>
          <div className="shrink-0 space-y-2.5 border-b border-border bg-panel px-3 pb-2.5 pt-3 sm:px-4">
            <CategoryPanels category={category} onCategory={(c) => { hidePeek(); onCategory(c); }} content={content} />
            <div className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
              <p key={category} className="animate-in fade-in text-[13px] leading-snug text-home-ink-muted duration-150" aria-live="polite">
                <span className="font-medium text-home-ink">{copy.title}.</span> {copy.explain}
              </p>
              <div className="flex items-center gap-1.5 lg:justify-end">
                <SearchField value={filters.q} onChange={(q) => onFilters({ ...filters, q })} label="Search templates" placeholder="Search templates" className="min-w-0 flex-1 lg:w-[220px] lg:flex-none [&_input]:h-9 [&_input]:text-[13px]" />
                <Popover>
                  <PopoverTrigger asChild>
                    <button type="button" aria-label={active ? `Filters, ${active} active` : "Filters"} className={cn("inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] hover:bg-selected focus-visible:outline-2 focus-visible:outline-ring", active ? "border-primary bg-selected text-foreground" : "border-border bg-panel text-text-secondary")}>
                      <SlidersHorizontal aria-hidden="true" className="size-3.5" /><span className="hidden sm:inline">Filters</span>{active ? <span className="text-accent-text">· {active}</span> : null}
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="ds-glass w-[340px] rounded-2xl border-border p-4 text-foreground">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-sm font-medium">Filters</p>
                      {active ? <button type="button" onClick={reset} className="min-h-9 text-[13px] text-accent-text hover:underline">Reset filters</button> : null}
                    </div>
                    <FilterGroups filters={filters} onChange={onFilters} />
                  </PopoverContent>
                </Popover>
                <label className="sr-only" htmlFor="site-sort">Sort templates</label>
                <select id="site-sort" value={filters.sort} onChange={(e) => onFilters({ ...filters, sort: e.target.value as SiteSort })} className="h-9 shrink-0 rounded-full border border-border bg-panel px-3 text-[13px] text-text-secondary focus-visible:outline-2 focus-visible:outline-ring">
                  {siteSortOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                </select>
              </div>
            </div>
          </div>

          <main className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <section id="site-template-grid" aria-label={`${cat.long} templates`} className="flex min-h-0 flex-col">
              <div className="flex min-h-9 shrink-0 items-center justify-between gap-3 px-4 pt-2 text-xs text-text-secondary">
                <span aria-live="polite">{list.length === all.length ? `${all.length} templates` : `${list.length} of ${all.length} matching`} · {cat.structure}</span>
                {active || filters.q ? <button type="button" onClick={reset} className="min-h-9 shrink-0 text-accent-text hover:underline">Clear all</button> : null}
              </div>
              <div ref={grid} onScroll={(e) => { scrollByCat.current[category] = e.currentTarget.scrollTop; hidePeek(); }} onMouseLeave={hidePeek} className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-2">
                {list.length ? (
                  <ul className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(150px,1fr))]">
                    {list.map((t) => {
                      const selected = focus?.id === t.id;
                      return (
                        <li key={t.id} className="group relative has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring">
                          <span className={cn("pointer-events-none relative block aspect-[4/3] overflow-hidden rounded-lg border bg-panel transition-[border-color,box-shadow] duration-150", selected ? "border-home-bronze ring-2 ring-home-bronze" : "border-border group-hover:border-border-strong")}>
                            <SiteThumb template={t} content={content} />
                            {selected ? <span className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-home-bronze text-home-on-bronze"><Check aria-hidden="true" className="size-3" /></span> : null}
                          </span>
                          {/* The button's hit area covers the thumbnail too; the thumbnail stays outside it. */}
                          <button type="button" onClick={() => choose(t)} onMouseEnter={(e) => showPeek(t, e.currentTarget)} onMouseLeave={hidePeek} aria-pressed={selected} aria-label={t.name} className="mt-1.5 block w-full truncate text-left text-[13px] text-foreground outline-hidden before:absolute before:inset-0">
                            {t.name}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="grid place-items-center py-16 text-center">
                    <p className="font-display text-[28px] text-foreground">No templates match</p>
                    <p className="mt-1 text-sm text-text-secondary">Try fewer filters or a different word.</p>
                    <Btn variant="secondary" className="mt-5" onClick={reset}>Reset filters</Btn>
                  </div>
                )}
              </div>
            </section>

            <section aria-label="Template preview" className="hidden min-h-0 flex-col border-l border-border lg:flex">
              {focus ? (
                <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border bg-panel px-4 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm text-foreground">{focus.name}<span className="ml-2 text-text-muted">{cat.long}</span></p>
                    <div className="mt-1"><Dna t={focus} /></div>
                  </div>
                  <SiteDeviceToggle device={device} onChange={setDevice} />
                </div>
              ) : null}
              <div className="min-h-0 flex-1 p-4 xl:p-5">
                {focus ? <SiteDevicePreview template={focus} content={content} device={device} label={`${focus.name} · sample preview, scroll to see every section`} /> : <PreviewEmpty />}
              </div>
            </section>
          </main>
        </>
      )}

      <HoverPeek peek={peek} content={content} />
      {fullscreen && focus ? <FullscreenSite t={focus} content={content} onClose={() => setFullscreen(false)} action={<UseTemplate template={focus} content={content} compact />} /> : null}
    </div>
  );
}
