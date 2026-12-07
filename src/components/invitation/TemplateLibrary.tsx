/** Step 1: template library — filters on the left, thumbnail grid in the middle, large live preview on the right. */
import { useMemo, useState } from "react";
import { Check, SlidersHorizontal } from "lucide-react";

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Btn, Chip, SearchField } from "@/components/workspace/kit";
import {
  activeFilterCount,
  emptyFilters,
  filterGroups,
  filterTemplates,
  isBuilt,
  sortOptions,
  sortTemplates,
  templatesFor,
  type FilterKey,
  type InviteFormat,
  type TemplateFilters,
  type TemplateMeta,
  type TemplateSort,
} from "@/lib/invitation/catalogue";
import { newInvitation, switchTemplate, type Invitation } from "@/lib/invitation/model";
import type { Project } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";

import { InvitePreview, type Device } from "./InvitePreview";
import { DeviceToggle } from "./StudioChrome";

const tileColour: Record<string, string> = { Gold: "#E9D7AE", Ivory: "#F5EEDF", White: "#FFFFFF", Black: "#1F1D1A", Burgundy: "#5A1E28", Green: "#163F34", Pastel: "#EADFEF", Custom: "#E7DDD3" };
const darkTiles = new Set(["Black", "Burgundy", "Green"]);

function previewInvitation(project: Pick<Project, "id">, t: TemplateMeta, current?: Invitation): Invitation {
  if (current) return switchTemplate(current, t, current.updatedAt).invitation;
  return newInvitation(project.id, t, `preview-${t.id}`, 0);
}

function ComingSoonTile({ t }: { t: TemplateMeta }) {
  const main = t.colours[0] ?? "Ivory";
  const second = t.colours[1] ?? "Gold";
  const dark = darkTiles.has(main);
  return (
    <div className="grid size-full place-items-center p-4 text-center" style={{ background: tileColour[main], color: dark ? "#F4EBDD" : "#3A2F27" }}>
      <div>
        <span aria-hidden="true" className="mx-auto mb-3 block h-px w-10" style={{ background: tileColour[second] === tileColour[main] ? "#B8924A" : tileColour[second] }} />
        <p className="font-display text-[22px] leading-tight">{t.name}</p>
        <p className="mt-1 text-[11px] uppercase tracking-[0.18em] opacity-70">{t.styles.slice(0, 2).join(" · ")}</p>
      </div>
    </div>
  );
}

function FilterPanel({ filters, onChange }: { filters: TemplateFilters; onChange: (f: TemplateFilters) => void }) {
  const toggle = (key: FilterKey, value: string) => {
    const list = filters[key];
    onChange({ ...filters, [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value] });
  };
  return (
    <div className="space-y-5">
      {filterGroups.map((group) => (
        <fieldset key={group.key}>
          <legend className="mb-2 text-xs font-medium text-text-secondary">
            {group.label}
            {filters[group.key].length ? <span className="ml-1.5 text-accent-text">· {filters[group.key].length}</span> : null}
          </legend>
          <div className="flex flex-wrap gap-1.5">
            {group.values.map((value) => (
              <Chip key={value} active={filters[group.key].includes(value)} onClick={() => toggle(group.key, value)}>{value}</Chip>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

export function TemplateLibrary({ format, project, filters, onFilters, selectedId, onSelect, current, weddingTags }: {
  format: InviteFormat;
  project: Pick<Project, "id" | "partner1" | "partner2" | "date" | "details" | "studio">;
  filters: TemplateFilters;
  onFilters: (f: TemplateFilters) => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** When changing template: preview with this invitation's own wording and photos. */
  current?: Invitation;
  weddingTags: string[];
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const [device, setDevice] = useState<Device>("desktop");
  const [replay, setReplay] = useState(0);
  const [sheet, setSheet] = useState(false);
  const all = templatesFor(format);
  const list = useMemo(() => sortTemplates(filterTemplates(all, filters), filters.sort, weddingTags), [all, filters, weddingTags]);
  const active = activeFilterCount(filters);
  const focusId = hovered ?? selectedId ?? list.find(isBuilt)?.id ?? null;
  const focus = all.find((t) => t.id === focusId) ?? null;
  const reset = () => onFilters({ ...emptyFilters, sort: filters.sort });

  const preview = focus ? (
    isBuilt(focus) ? (
      <InvitePreview key={`${focus.id}-${device}`} project={project} inv={previewInvitation(project, focus, current)} template={focus} mode="auto" device={device} replayKey={replay} />
    ) : (
      <div className="grid size-full place-items-center rounded-xl border border-dashed border-border-strong bg-panel/60 p-8 text-center">
        <div>
          <p className="font-display text-[34px] leading-tight text-foreground">{focus.name}</p>
          <p className="mt-2 text-sm text-text-secondary">{focus.category} · {focus.styles.join(", ")}</p>
          <Chip tone="soon" className="mt-4">Coming soon</Chip>
          <p className="mx-auto mt-4 max-w-xs text-[13px] leading-5 text-text-muted">This design is still being built, so it can’t be chosen yet. The ones without a badge are ready.</p>
        </div>
      </div>
    )
  ) : null;

  return (
    <main className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] bg-invite-canvas lg:grid-cols-[248px_minmax(0,1fr)_minmax(0,44%)] lg:grid-rows-1">
      {/* Filters */}
      <aside aria-label="Filters" className="hidden min-h-0 overflow-y-auto border-r border-border bg-panel p-5 lg:block">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm font-medium text-foreground">Filters{active ? <span className="ml-1.5 rounded-full bg-selected px-2 py-0.5 text-xs text-accent-text">{active}</span> : null}</p>
          {active ? <button type="button" onClick={reset} className="min-h-9 text-[13px] text-accent-text hover:underline">Reset</button> : null}
        </div>
        <FilterPanel filters={filters} onChange={onFilters} />
      </aside>

      {/* Grid */}
      <section aria-label="Templates" className="flex min-h-0 flex-col">
        <div className="grid gap-3 border-b border-border bg-panel px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <SearchField value={filters.q} onChange={(q) => onFilters({ ...filters, q })} label="Search templates" placeholder="Search: gold, minimal, Nikah, Kerala wedding…" />
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setSheet(true)} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-panel px-4 text-sm text-foreground hover:bg-selected lg:hidden">
              <SlidersHorizontal aria-hidden="true" className="size-4" /> Filters{active ? ` · ${active}` : ""}
            </button>
            <label className="sr-only" htmlFor="tpl-sort">Sort templates</label>
            <select id="tpl-sort" value={filters.sort} onChange={(e) => onFilters({ ...filters, sort: e.target.value as TemplateSort })} className="h-11 rounded-full border border-border bg-panel px-4 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring">
              {sortOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </div>
        </div>
        <div className="flex items-center justify-between px-4 pt-3 text-xs text-text-secondary">
          <span aria-live="polite">{list.length} matching</span>
          {active || filters.q ? <button type="button" onClick={() => onFilters({ ...emptyFilters, sort: filters.sort })} className="min-h-9 text-accent-text hover:underline">Clear all</button> : null}
        </div>

        {/* Mobile: preview above the grid */}
        <div className="h-[42vh] shrink-0 px-4 pt-3 lg:hidden">{preview}</div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4" onMouseLeave={() => setHovered(null)}>
          {list.length ? (
            <ul className="grid grid-cols-2 gap-4 xl:grid-cols-3">
              {list.map((t) => {
                const built = isBuilt(t);
                const selected = t.id === selectedId;
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setHovered(t.id)}
                      onFocus={() => setHovered(t.id)}
                      onClick={() => (built ? onSelect(t.id) : setHovered(t.id))}
                      aria-pressed={selected}
                      aria-disabled={!built}
                      aria-label={`${t.name}${built ? "" : ", coming soon"}`}
                      className={cn("group block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", !built && "cursor-default")}
                    >
                      <span className={cn("relative block overflow-hidden rounded-xl border bg-panel transition-shadow", t.format === "card" ? "aspect-[5/7]" : "aspect-[4/5]", selected ? "border-primary ring-2 ring-primary" : "border-border group-hover:border-border-strong")}>
                        {built ? (
                          <span inert className="pointer-events-none block size-full">
                            <InvitePreview project={project} inv={previewInvitation(project, t, current)} template={t} mode="static" device="mobile" stillAt={1.6} />
                          </span>
                        ) : (
                          <ComingSoonTile t={t} />
                        )}
                        {!built ? <span className="absolute left-2 top-2 rounded-full bg-panel/95 px-2 py-0.5 text-[11px] text-text-secondary">Coming soon</span> : null}
                        {selected ? <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground"><Check aria-hidden="true" className="size-3.5" /></span> : null}
                      </span>
                      <span className="mt-2 block truncate text-sm text-foreground">{t.name}</span>
                      <span className="block truncate text-xs text-text-muted">{t.category}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="grid place-items-center py-16 text-center">
              <p className="font-display text-[28px] text-foreground">No templates match</p>
              <p className="mt-1 text-sm text-text-secondary">Try fewer filters or a different word.</p>
              <Btn variant="secondary" className="mt-5" onClick={() => onFilters({ ...emptyFilters, sort: filters.sort })}>Reset filters</Btn>
            </div>
          )}
        </div>
      </section>

      {/* Large live preview */}
      <section aria-label="Template preview" className="hidden min-h-0 flex-col border-l border-border lg:flex">
        <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border bg-panel px-4">
          <p className="min-w-0 truncate text-sm text-foreground">{focus?.name ?? "Preview"}<span className="ml-2 text-text-muted">{focus ? focus.category : ""}</span></p>
          <DeviceToggle device={device} onChange={setDevice} onReplay={() => setReplay((n) => n + 1)} showDevice={format === "website"} />
        </div>
        <div className="min-h-0 flex-1 p-6">{preview}</div>
      </section>

      <Sheet open={sheet} onOpenChange={setSheet}>
        <SheetContent side="bottom" className="max-h-[80vh] overflow-y-auto rounded-t-2xl border-border bg-panel p-5">
          <div className="mb-4 flex items-center justify-between pr-8">
            <SheetTitle className="text-base font-medium">Filters{active ? ` · ${active}` : ""}</SheetTitle>
            {active ? <button type="button" onClick={reset} className="min-h-9 text-[13px] text-accent-text">Reset</button> : null}
          </div>
          <SheetDescription className="sr-only">Narrow the template list</SheetDescription>
          <FilterPanel filters={filters} onChange={onFilters} />
          <Btn className="mt-6 w-full" onClick={() => setSheet(false)}>Show {list.length} templates</Btn>
        </SheetContent>
      </Sheet>
    </main>
  );
}
