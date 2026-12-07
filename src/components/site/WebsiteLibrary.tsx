/**
 * Website entry: four category tabs, a compact template grid on the left and a large
 * scrolling live preview on the right. Previewing never creates a site.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, SlidersHorizontal, X } from "lucide-react";

import { IconBtn, StudioTopBar } from "@/components/invitation/StudioChrome";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Btn, Chip, SearchField } from "@/components/workspace/kit";
import {
  activeSiteFilterCount,
  emptySiteFilters,
  filterSiteTemplates,
  siteCategories,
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
import { cn } from "@/lib/utils";

import { SiteDevicePreview, SiteDeviceToggle, SiteThumb, useSampleContent, type SiteDevice } from "./SitePreview";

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

function FullscreenSite({ t, content, onClose }: { t: SiteTemplate; content: SiteContent; onClose: () => void }) {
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
          <IconBtn label="Close preview" onClick={onClose}><X className="size-5" strokeWidth={1.5} aria-hidden="true" /></IconBtn>
        </div>
      </div>
      <div className="min-h-0 flex-1 p-3 sm:p-6">
        <SiteDevicePreview template={t} content={content} device={device} label={`${t.name} · sample preview`} />
      </div>
    </div>
  );
}

export function WebsiteLibrary({ category, filters, selectedId, onCategory, onFilters, onSelect, onBack }: {
  category: SiteCategory;
  filters: SiteFilters;
  selectedId: string | null;
  onCategory: (c: SiteCategory) => void;
  onFilters: (f: SiteFilters) => void;
  onSelect: (id: string) => void;
  onBack: () => void;
}) {
  const content = useSampleContent();
  const [device, setDevice] = useState<SiteDevice>("desktop");
  const [fullscreen, setFullscreen] = useState(false);
  const [peek, setPeek] = useState<{ t: SiteTemplate; x: number; y: number } | null>(null);
  const peekTimer = useRef<number | undefined>(undefined);
  const grid = useRef<HTMLDivElement>(null);
  const scrollByCat = useRef<Partial<Record<SiteCategory, number>>>({});

  const all = templatesInCategory(category);
  const list = sortSiteTemplates(filterSiteTemplates(all, filters), filters.sort);
  const focus = list.find((t) => t.id === selectedId) ?? all.find((t) => t.id === selectedId) ?? list[0] ?? null;
  const active = activeSiteFilterCount(filters);
  const cat = siteCategories.find((c) => c.id === category)!;

  // Each tab keeps its own grid scroll position.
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

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-invite-canvas text-foreground">
      <StudioTopBar
        title="Studio website"
        subtitle="Nothing is created until you choose a template"
        status="not started"
        stepLabel={<>Website · <span className="font-medium text-foreground">Choose a template</span></>}
        onBack={onBack}
        backLabel="Back to workspace"
        {...(focus ? { onPreview: () => setFullscreen(true) } : {})}
        onContinue={() => undefined}
        continueLabel="Use this template"
        continueDisabled={!focus?.built}
      />

      {/* Category tabs + search, sort and filters */}
      <div className="grid shrink-0 gap-3 border-b border-border bg-panel px-3 py-2.5 sm:px-4 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center">
        <div role="tablist" aria-label="Website categories" className="-mx-1 flex gap-1 overflow-x-auto px-1">
          {siteCategories.map((c) => {
            const on = c.id === category;
            return (
              <button key={c.id} type="button" role="tab" aria-selected={on} aria-controls="site-template-grid" onClick={() => { hidePeek(); onCategory(c.id); }}
                className={cn("inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm focus-visible:outline-2 focus-visible:outline-ring", on ? "bg-selected font-medium text-foreground ring-1 ring-primary" : "text-text-secondary hover:bg-background hover:text-foreground")}>
                {c.name}<span className={cn("text-xs", on ? "text-accent-text" : "text-text-muted")}>({templatesInCategory(c.id).length})</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2 lg:justify-end">
          <SearchField value={filters.q} onChange={(q) => onFilters({ ...filters, q })} label="Search templates" placeholder="Search: dark, masonry, video, editorial…" className="min-w-0 flex-1 lg:max-w-[320px]" />
          <Popover>
            <PopoverTrigger asChild>
              <button type="button" aria-label={active ? `Filters, ${active} active` : "Filters"} className={cn("inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm hover:bg-selected focus-visible:outline-2 focus-visible:outline-ring", active ? "border-primary bg-selected text-foreground" : "border-border bg-panel text-foreground")}>
                <SlidersHorizontal aria-hidden="true" className="size-4" /><span className="hidden sm:inline">Filters</span>{active ? <span className="text-accent-text">· {active}</span> : null}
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
          <select id="site-sort" value={filters.sort} onChange={(e) => onFilters({ ...filters, sort: e.target.value as SiteSort })} className="h-11 shrink-0 rounded-full border border-border bg-panel px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring sm:px-4">
            {siteSortOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
        </div>
      </div>

      <main className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* Grid */}
        <section id="site-template-grid" role="tabpanel" aria-label={`${cat.long} templates`} className="flex min-h-0 flex-col">
          <div className="flex min-h-10 shrink-0 items-center justify-between gap-3 px-4 pt-2 text-xs text-text-secondary">
            <span aria-live="polite">{list.length === all.length ? `${all.length} templates` : `${list.length} of ${all.length} matching`} · {cat.structure}</span>
            {active || filters.q ? <button type="button" onClick={() => onFilters({ ...emptySiteFilters, sort: filters.sort })} className="min-h-9 shrink-0 text-accent-text hover:underline">Clear all</button> : null}
          </div>
          <div ref={grid} onScroll={(e) => { scrollByCat.current[category] = e.currentTarget.scrollTop; hidePeek(); }} onMouseLeave={hidePeek} className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-2">
            {list.length ? (
              <ul className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(150px,1fr))]">
                {list.map((t) => {
                  const selected = focus?.id === t.id;
                  return (
                    <li key={t.id}>
                      <button
                        type="button"
                        onClick={() => choose(t)}
                        onMouseEnter={(e) => showPeek(t, e.currentTarget)}
                        onMouseLeave={hidePeek}
                        aria-pressed={selected}
                        aria-label={`${t.name}${t.built ? "" : ", coming soon"}`}
                        className="group block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        <span className={cn("relative block aspect-[4/3] overflow-hidden rounded-lg border bg-panel transition-[border-color,box-shadow] duration-150", selected ? "border-primary ring-2 ring-primary" : "border-border group-hover:border-border-strong")}>
                          <SiteThumb template={t} content={content} />
                          {!t.built ? <span className="absolute left-1.5 top-1.5 rounded-full bg-panel/95 px-1.5 py-0.5 text-[10px] leading-none text-text-secondary">Soon</span> : null}
                          {selected ? <span className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground"><Check aria-hidden="true" className="size-3" /></span> : null}
                        </span>
                        <span className="mt-1.5 block truncate text-[13px] text-foreground">{t.name}</span>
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

        {/* Large live preview */}
        <section aria-label="Template preview" className="hidden min-h-0 flex-col border-l border-border lg:flex">
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border bg-panel px-4 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm text-foreground">{focus?.name ?? "Preview"}<span className="ml-2 text-text-muted">{cat.long}</span></p>
              {focus ? <div className="mt-1"><Dna t={focus} /></div> : null}
            </div>
            <SiteDeviceToggle device={device} onChange={setDevice} />
          </div>
          <div className="min-h-0 flex-1 p-4 xl:p-5">
            {focus ? <SiteDevicePreview template={focus} content={content} device={device} label={`${focus.name} · sample preview, scroll to see every section`} /> : null}
          </div>
          {focus && !focus.built ? (
            <p className="shrink-0 border-t border-border bg-panel px-4 py-2.5 text-[13px] text-text-secondary">
              <Chip tone="soon" className="mr-2">Coming soon</Chip>This design is still being built, so it can’t be used yet. Photos are labelled samples.
            </p>
          ) : null}
        </section>
      </main>

      <HoverPeek peek={peek} content={content} />
      {fullscreen && focus ? <FullscreenSite t={focus} content={content} onClose={() => setFullscreen(false)} /> : null}
    </div>
  );
}
