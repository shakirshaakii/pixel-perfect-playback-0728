import { useRef, useState } from "react";
import { HelpIcon } from "@/components/assistant/HelpIcon";
import { FolderInput, ImagePlus, Repeat, RotateCcw, Star, Trash2, Wand2 } from "lucide-react";

import { reorderModes, type ReorderMode } from "@/lib/build-presets";
import { livePhotos, movePhotosBefore, movePhotosToEvent, reorderPhotos, toBuildPhoto, type BuildPhoto } from "@/lib/build-model";
import { cn } from "@/lib/utils";

import { repos } from "@/lib/repos";
import { useBuild } from "./BuildContext";
import { BarButton, Chips, PresetCard, Section, SelectionBar, SmartImage, Tabs } from "./primitives";

const ALL = "All";

export function OrganizeTool({ initialView = "photos" }: { initialView?: "photos" | "trash" } = {}) {
  const { state, set, events, notify } = useBuild();
  const [view, setView] = useState<"photos" | "trash">(initialView);
  const [active, setActive] = useState<string>(ALL);
  const [selected, setSelected] = useState<string[]>([]);
  const [anchor, setAnchor] = useState<string | null>(null);
  const [moveOpen, setMoveOpen] = useState(false);
  const [scope, setScope] = useState<"all" | "event">("all");
  const [lastOrder, setLastOrder] = useState<string | null>(null);
  const [dragOverEvent, setDragOverEvent] = useState<string | null>(null);
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const boxStart = useRef<{ x: number; y: number } | null>(null);
  const press = useRef<{ timer: number | null; fired: boolean }>({ timer: null, fired: false });
  const addRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const dragIds = useRef<string[]>([]);

  const visible = livePhotos(state, active === ALL ? undefined : active);
  const trashed = state.photos.filter((photo) => photo.trashed);
  const tabs = [ALL, ...events];

  const toggle = (id: string) => setSelected((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));

  const onTileClick = (event: React.MouseEvent, photo: BuildPhoto) => {
    if (press.current.fired) {
      press.current.fired = false;
      return;
    }
    if (event.shiftKey && anchor) {
      const ids = visible.map((entry) => entry.id);
      const [from, to] = [ids.indexOf(anchor), ids.indexOf(photo.id)].sort((a, b) => a - b);
      if (from !== undefined && to !== undefined && from >= 0) {
        setSelected((current) => [...new Set([...current, ...ids.slice(from, to + 1)])]);
        return;
      }
    }
    toggle(photo.id);
    setAnchor(photo.id);
  };

  const startPress = (event: React.PointerEvent, id: string) => {
    if (event.pointerType !== "touch") return;
    press.current.fired = false;
    press.current.timer = window.setTimeout(() => {
      press.current.fired = true;
      toggle(id);
      setAnchor(id);
    }, 450);
  };
  const endPress = () => {
    if (press.current.timer !== null) window.clearTimeout(press.current.timer);
    press.current.timer = null;
  };

  const onGridPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || event.target !== event.currentTarget) return;
    const rect = event.currentTarget.getBoundingClientRect();
    boxStart.current = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    event.currentTarget.setPointerCapture(event.pointerId);
    if (!event.shiftKey) setSelected([]);
  };
  const onGridPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = boxStart.current;
    const grid = gridRef.current;
    if (!start || !grid) return;
    const rect = grid.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const next = { x: Math.min(start.x, x), y: Math.min(start.y, y), w: Math.abs(x - start.x), h: Math.abs(y - start.y) };
    setBox(next);
    const hits: string[] = [];
    grid.querySelectorAll<HTMLElement>("[data-photo-id]").forEach((node) => {
      const r = node.getBoundingClientRect();
      const left = r.left - rect.left;
      const top = r.top - rect.top;
      if (left < next.x + next.w && left + r.width > next.x && top < next.y + next.h && top + r.height > next.y) {
        const id = node.dataset["photoId"];
        if (id) hits.push(id);
      }
    });
    setSelected(hits);
  };
  const onGridPointerUp = () => {
    boxStart.current = null;
    setBox(null);
  };

  const trashSelected = () => {
    const ids = new Set(selected);
    const count = selected.length;
    set((s) => {
      const photos = s.photos.map((photo) => (ids.has(photo.id) ? { ...photo, trashed: true } : photo));
      const coverGone = ids.has(s.cover.photoId);
      const nextCover = photos.find((photo) => !photo.trashed)?.id ?? "";
      return { ...s, photos, cover: coverGone ? { ...s.cover, photoId: nextCover } : s.cover };
    });
    setSelected([]);
    notify(`${count} photo${count === 1 ? "" : "s"} moved to Trash`);
  };

  const moveTo = (event: string, ids: string[]) => {
    set((s) => ({ ...s, photos: movePhotosToEvent(s.photos, ids, event) }));
    notify(`Moved ${ids.length} photo${ids.length === 1 ? "" : "s"} to ${event}`);
    setSelected([]);
    setMoveOpen(false);
  };

  const applyReorder = (mode: ReorderMode) => {
    const event = scope === "event" && active !== ALL ? active : null;
    set((s) => ({ ...s, photos: reorderPhotos(s.photos, mode, event) }));
    setLastOrder(mode);
    notify(`Reordered: ${reorderModes.find((entry) => entry.id === mode)?.name}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2"><span className="text-sm font-medium text-foreground">Organize</span><HelpIcon helpKey="organize" /></div>
      <Tabs label="Organize view" value={view} onChange={(value) => { setView(value); setSelected([]); }} options={[{ id: "photos", name: "Photos" }, { id: "trash", name: `Trash (${trashed.length})` }]} />

      {view === "trash" ? (
        <div className="space-y-2">
          {!trashed.length ? <p className="text-[13px] text-text-secondary">Trash is empty.</p> : null}
          <div className="grid grid-cols-3 gap-2">
            {trashed.map((photo) => (
              <div key={photo.id} className="overflow-hidden rounded-xl border border-border">
                <SmartImage src={photo.url} alt={photo.name} className="aspect-square opacity-70" />
                <button type="button" onClick={() => set((s) => ({ ...s, photos: s.photos.map((entry) => (entry.id === photo.id ? { ...entry, trashed: false } : entry)) }))} className="flex min-h-9 w-full items-center justify-center gap-1 text-[11px] font-medium text-accent-text hover:bg-background">
                  <RotateCcw aria-hidden="true" className="size-3" /> Restore
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          <div role="tablist" aria-label="Events" className="flex gap-1.5 overflow-x-auto pb-1">
            {tabs.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active === tab}
                onClick={() => { setActive(tab); setSelected([]); }}
                onDragOver={(event) => { if (tab !== ALL) { event.preventDefault(); setDragOverEvent(tab); } }}
                onDragLeave={() => setDragOverEvent(null)}
                onDrop={() => { setDragOverEvent(null); if (tab !== ALL && dragIds.current.length) moveTo(tab, dragIds.current); }}
                className={cn(
                  "min-h-9 shrink-0 rounded-full border px-3 text-xs font-medium focus-visible:outline-2 focus-visible:outline-ring",
                  active === tab ? "border-primary bg-selected text-foreground" : "border-border text-text-secondary",
                  dragOverEvent === tab && "border-primary bg-primary/20",
                )}
              >
                {tab} <span className="text-text-muted">{livePhotos(state, tab === ALL ? undefined : tab).length}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
            <p className="text-[13px] leading-5 text-text-secondary">Click to select, Shift-click for a range, or drag a box. Drag photos to reorder or onto an event.</p>
            <button type="button" onClick={() => addRef.current?.click()} className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium text-foreground hover:border-primary">
              <ImagePlus aria-hidden="true" className="size-4" strokeWidth={1.6} /> Add
            </button>
            <input
              ref={addRef}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              aria-label="Add photos"
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []);
                event.target.value = "";
                if (!files.length) return;
                const target = active === ALL ? (events[0] ?? "Wedding") : active;
                set((s) => ({
                  ...s,
                  photos: [
                    ...s.photos,
                    ...files.map((file, index) => toBuildPhoto({ id: `added-${Date.now()}-${index}`, name: file.name, url: repos.files.localUrl(file, file.name) }, s.photos.length + index, target)),
                  ],
                }));
                notify(`Added ${files.length} photo${files.length === 1 ? "" : "s"} to ${target}`);
              }}
            />
          </div>

          <div
            ref={gridRef}
            onPointerDown={onGridPointerDown}
            onPointerMove={onGridPointerMove}
            onPointerUp={onGridPointerUp}
            className="relative grid min-h-32 select-none grid-cols-3 gap-2 rounded-xl bg-background p-2"
          >
            {visible.map((photo) => {
              const isSelected = selected.includes(photo.id);
              const isCover = photo.id === state.cover.photoId;
              return (
                <button
                  key={photo.id}
                  type="button"
                  data-photo-id={photo.id}
                  aria-pressed={isSelected}
                  aria-label={`${photo.name}${isCover ? " (cover)" : ""}`}
                  draggable
                  onDragStart={() => { dragIds.current = isSelected ? selected : [photo.id]; }}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    const ids = dragIds.current;
                    if (ids.length) set((s) => ({ ...s, photos: movePhotosBefore(s.photos, ids, photo.id) }));
                    dragIds.current = [];
                  }}
                  onClick={(event) => onTileClick(event, photo)}
                  onPointerDown={(event) => startPress(event, photo.id)}
                  onPointerUp={endPress}
                  onPointerLeave={endPress}
                  onContextMenu={(event) => { if (press.current.fired) event.preventDefault(); }}
                  className={cn("relative aspect-square overflow-hidden rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", isSelected && "ring-2 ring-primary ring-offset-2 ring-offset-background")}
                >
                  <SmartImage src={photo.url} alt="" className="pointer-events-none size-full" draggable={false} />
                  {isSelected ? <span className="absolute inset-0 bg-primary/20" /> : null}
                  <span className={cn("absolute right-1 top-1 size-4 rounded-full border-2 border-white", isSelected ? "bg-primary" : "bg-black/20")} />
                  {isCover ? <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1 text-[9px] font-semibold uppercase text-white">Cover</span> : null}
                </button>
              );
            })}
            {!visible.length ? <p className="col-span-3 py-6 text-center text-[13px] text-text-secondary">No photos in {active}. Drag some onto this tab, or add photos.</p> : null}
            {box ? <span aria-hidden="true" className="pointer-events-none absolute border border-primary bg-primary/15" style={{ left: box.x, top: box.y, width: box.w, height: box.h }} /> : null}
          </div>

          <SelectionBar count={selected.length} onClear={() => { setSelected([]); setMoveOpen(false); }}>
            <BarButton onClick={() => setMoveOpen((value) => !value)}><FolderInput aria-hidden="true" className="size-3.5" />Move to…</BarButton>
            <BarButton onClick={trashSelected}><Trash2 aria-hidden="true" className="size-3.5" />Remove</BarButton>
            <BarButton disabled={selected.length !== 1} onClick={() => { const id = selected[0]; if (id) { set((s) => ({ ...s, cover: { ...s.cover, photoId: id } })); notify("Cover updated"); } }}><Star aria-hidden="true" className="size-3.5" />Set as cover</BarButton>
            <BarButton disabled={selected.length !== 1} onClick={() => replaceRef.current?.click()}><Repeat aria-hidden="true" className="size-3.5" />Replace</BarButton>
          </SelectionBar>
          <input
            ref={replaceRef}
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label="Replace photo"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              const id = selected[0];
              if (!file || !id) return;
              const url = repos.files.localUrl(file, file.name);
              set((s) => ({ ...s, photos: s.photos.map((photo) => (photo.id === id ? { ...photo, url, name: file.name } : photo)) }));
              notify("Photo replaced");
            }}
          />
          {moveOpen && selected.length ? (
            <div className="rounded-xl border border-border bg-panel p-2 shadow-md">
              <p className="px-2 pb-1 text-[13px] font-medium text-foreground">Move {selected.length} to…</p>
              {events.map((event) => (
                <button key={event} type="button" onClick={() => moveTo(event, selected)} className="flex min-h-11 w-full items-center rounded-md px-2 text-left text-sm text-foreground hover:bg-background">
                  {event}
                </button>
              ))}
            </div>
          ) : null}

          <Section title="Smart reorder" helper="One click puts the best story first. Undo any time.">
            <Chips label="Reorder scope" value={scope} onChange={setScope} options={[{ id: "all", name: "All events" }, { id: "event", name: active === ALL ? "This event only (pick a tab)" : `${active} only` }]} />
            <div className="grid grid-cols-1 gap-2">
              {reorderModes.map((mode) => (
                <PresetCard key={mode.id} selected={lastOrder === mode.id} onClick={() => applyReorder(mode.id)}>
                  <span className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 p-3">
                    <Wand2 aria-hidden="true" className="mt-0.5 size-4 text-accent-text" strokeWidth={1.6} />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-foreground">{mode.name}</span>
                      <span className="block text-[13px] leading-5 text-text-secondary">{mode.description}</span>
                    </span>
                  </span>
                </PresetCard>
              ))}
            </div>
            {lastOrder ? (
              <div>
                <p className="mb-1.5 text-[13px] text-text-secondary">New order</p>
                <div className="flex gap-1 overflow-x-auto">
                  {visible.slice(0, 10).map((photo, index) => (
                    <span key={photo.id} className="relative shrink-0">
                      <SmartImage src={photo.url} alt="" className="size-12 rounded-md" />
                      <span className="absolute left-0.5 top-0.5 rounded bg-black/60 px-1 text-[9px] text-white">{index + 1}</span>
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </Section>
        </>
      )}
    </div>
  );
}
