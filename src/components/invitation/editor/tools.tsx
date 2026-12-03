/** The editing tools in the middle panel. Every change goes through the editor context, so Undo covers it. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronDown, Copy, Eye, EyeOff, ImagePlus, Plus, RotateCcw, Sparkles, Trash2 } from "lucide-react";

import { AssetPicker } from "@/components/workspace/AssetPicker";
import { inputStyles, textareaStyles } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { SlotId } from "@/lib/invitation/catalogue";
import {
  duplicateEvent,
  eventKinds,
  moveItem,
  orderedBlocks,
  orderedScenes,
  patchShared,
  resetWording,
  setWording,
  sharedOf,
  toggleHidden,
  wordingFor,
  type SharedInviteDetails,
} from "@/lib/invitation/model";
import { paletteById, typePairById } from "@/lib/invitation/parts";
import { dataSlots, slotLabels, suggestWording, tones, type Tone } from "@/lib/invitation/wording";
import type { WeddingFunction } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";

import { useEditor } from "./EditorContext";

/* ---------------- Panel kit ---------------- */

export function PanelSection({ title, children, note }: { title: string; children: ReactNode; note?: string }) {
  return (
    <section className="border-b border-border px-5 py-5 last:border-b-0">
      <h3 className="text-[13px] font-medium text-foreground">{title}</h3>
      {note ? <p className="mt-1 text-xs leading-5 text-text-muted">{note}</p> : null}
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

export function Advanced({ children, label = "Advanced" }: { children: ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-border px-5 py-3 last:border-b-0">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex min-h-10 w-full items-center justify-between text-[13px] text-text-secondary hover:text-foreground">
        {label}
        <ChevronDown aria-hidden="true" className={cn("size-4 transition-transform", open && "rotate-180")} />
      </button>
      {open ? <div className="space-y-3 pb-2 pt-2">{children}</div> : null}
    </div>
  );
}

function F({ label, id, children, hint }: { label: string; id: string; children: ReactNode; hint?: string }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-text-secondary">{label}</label>
      {children}
      {hint ? <p className="mt-1 text-[11px] text-text-muted">{hint}</p> : null}
    </div>
  );
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex min-h-10 w-full items-center justify-between gap-3 text-left text-[13px] text-foreground">
      {label}
      <span className={cn("relative h-6 w-10 shrink-0 rounded-full border transition-colors", checked ? "border-primary bg-primary" : "border-border-strong bg-background")}>
        <span className={cn("absolute top-0.5 size-4.5 rounded-full bg-panel shadow-sm transition-transform", checked ? "translate-x-[18px]" : "translate-x-0.5")} />
      </span>
    </button>
  );
}

/** Focus a field when its text is clicked in the preview. */
function useFocusSelected(fieldFor: (slot: SlotId) => string | null) {
  const { selected } = useEditor();
  useEffect(() => {
    if (selected?.kind !== "slot") return;
    const id = fieldFor(selected.id);
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    (el as HTMLInputElement).focus({ preventScroll: true });
  }, [selected, fieldFor]);
}

/* ---------------- Details ---------------- */

const detailField: Partial<Record<SlotId, string>> = { partner1: "d-p1", partner2: "d-p2", date: "d-date", venue: "d-venue", time: "d-start", address: "d-address", surname1: "d-s1", surname2: "d-s2", parents: "d-parents1", monogram: "d-mono" };
const fieldForDetails = (slot: SlotId) => detailField[slot] ?? null;

export function DetailsTool() {
  const { shared, setShared, template } = useEditor();
  const s = sharedOf(shared.details);
  const set = (patch: Partial<SharedInviteDetails>, key: string) => setShared((x) => ({ ...x, details: patchShared(x.details, patch) }), key);
  const uses = (slot: SlotId) => template.slots.includes(slot);
  useFocusSelected(fieldForDetails);
  return (
    <>
      <PanelSection title="Essentials" note="Shared by every invitation of this wedding. Each design keeps its own wording.">
        <div className="grid grid-cols-2 gap-3">
          <F label="Partner 1" id="d-p1"><input id="d-p1" className={inputStyles} value={shared.partner1} onChange={(e) => setShared((x) => ({ ...x, partner1: e.target.value }), "p1")} /></F>
          <F label="Partner 2" id="d-p2"><input id="d-p2" className={inputStyles} value={shared.partner2} onChange={(e) => setShared((x) => ({ ...x, partner2: e.target.value }), "p2")} /></F>
        </div>
        <F label="Wedding date" id="d-date"><input id="d-date" type="date" className={inputStyles} value={shared.date} onChange={(e) => setShared((x) => ({ ...x, date: e.target.value }), "date")} /></F>
        <F label="Venue" id="d-venue"><input id="d-venue" className={inputStyles} placeholder="Le Méridien, Kochi" value={shared.details.venue} onChange={(e) => setShared((x) => ({ ...x, details: { ...x.details, venue: e.target.value } }), "venue")} /></F>
      </PanelSection>
      {uses("time") ? (
        <PanelSection title="When">
          <div className="grid grid-cols-2 gap-3">
            <F label="Starts" id="d-start"><input id="d-start" type="time" className={inputStyles} value={s.startTime} onChange={(e) => set({ startTime: e.target.value }, "start")} /></F>
            <F label="Ends" id="d-end"><input id="d-end" type="time" className={inputStyles} value={s.endTime} onChange={(e) => set({ endTime: e.target.value }, "end")} /></F>
          </div>
          <div role="radiogroup" aria-label="Show the date as" className="grid grid-cols-2 gap-2">
            {(["words", "numbers"] as const).map((style) => (
              <button key={style} type="button" role="radio" aria-checked={s.dateStyle === style} onClick={() => set({ dateStyle: style }, "datestyle")} className={cn("min-h-10 rounded-lg border px-3 text-[13px]", s.dateStyle === style ? "border-primary bg-selected text-foreground" : "border-border text-text-secondary hover:border-border-strong")}>
                {style === "words" ? "Date in words" : "Date in numbers"}
              </button>
            ))}
          </div>
        </PanelSection>
      ) : null}
      {uses("address") ? (
        <PanelSection title="Where">
          <F label="Address" id="d-address"><input id="d-address" className={inputStyles} value={s.address} onChange={(e) => set({ address: e.target.value }, "address")} /></F>
          <F label="City" id="d-city"><input id="d-city" className={inputStyles} value={s.city} onChange={(e) => set({ city: e.target.value }, "city")} /></F>
          <F label="Google Maps link" id="d-map" hint="Paste a link from Google Maps. Without one, guests get a search for the venue name.">
            <input id="d-map" inputMode="url" className={inputStyles} placeholder="https://maps.google.com/…" value={shared.details.mapLink} onChange={(e) => setShared((x) => ({ ...x, details: { ...x.details, mapLink: e.target.value } }), "map")} />
          </F>
        </PanelSection>
      ) : null}
      {uses("surname1") || uses("surname2") ? (
        <PanelSection title="Couple">
          <div className="grid grid-cols-2 gap-3">
            <F label="Partner 1 surname" id="d-s1"><input id="d-s1" className={inputStyles} value={s.surname1} onChange={(e) => set({ surname1: e.target.value }, "s1")} /></F>
            <F label="Partner 2 surname" id="d-s2"><input id="d-s2" className={inputStyles} value={s.surname2} onChange={(e) => set({ surname2: e.target.value }, "s2")} /></F>
          </div>
        </PanelSection>
      ) : null}
      {uses("parents") ? (
        <PanelSection title="Family" note="Optional. Shown as one line, e.g. “Son of Mr & Mrs Rahman”.">
          <F label="Partner 1’s parents" id="d-parents1"><input id="d-parents1" className={inputStyles} value={s.parents1} onChange={(e) => set({ parents1: e.target.value }, "par1")} /></F>
          <F label="Partner 2’s parents" id="d-parents2"><input id="d-parents2" className={inputStyles} value={s.parents2} onChange={(e) => set({ parents2: e.target.value }, "par2")} /></F>
        </PanelSection>
      ) : null}
      <Advanced>
        {uses("monogram") ? <F label="Monogram" id="d-mono" hint="Leave empty for automatic initials."><input id="d-mono" maxLength={6} className={inputStyles} value={s.monogram} onChange={(e) => set({ monogram: e.target.value }, "mono")} /></F> : null}
        <F label="Wedding hashtag" id="d-tag"><input id="d-tag" className={inputStyles} placeholder="#AishaWedsFahad" value={s.hashtag} onChange={(e) => set({ hashtag: e.target.value }, "tag")} /></F>
        <F label="Contact or WhatsApp number" id="d-contact" hint="Optional. Shown only if a template displays it."><input id="d-contact" className={inputStyles} value={s.contact} onChange={(e) => set({ contact: e.target.value }, "contact")} /></F>
      </Advanced>
    </>
  );
}

/* ---------------- Events ---------------- */

export function EventsTool() {
  const { shared, setShared } = useEditor();
  const list = shared.details.functions;
  const setList = (next: WeddingFunction[], key?: string) => setShared((x) => ({ ...x, details: { ...x.details, functions: next } }), key);
  const patch = (id: string, change: Partial<WeddingFunction>, key: string) => setList(list.map((f) => (f.id === id ? { ...f, ...change } : f)), `${key}-${id}`);
  const add = (name: string) => setList([...list, { id: `f-${Date.now().toString(36)}`, name: name === "Custom" ? "" : name, date: shared.date, time: "", venue: shared.details.venue }]);
  return (
    <>
      <PanelSection title="Events" note="Shared with the album and every invitation. Switch one off to keep it saved but hide it from invitations.">
        {list.length ? null : <p className="text-[13px] text-text-muted">No events yet. Add the functions guests are invited to.</p>}
        <ol className="space-y-3">
          {list.map((f, i) => (
            <li key={f.id} className={cn("rounded-xl border border-border p-3", f.hidden && "opacity-60")}>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                <input aria-label="Event name" list="event-kinds" className={inputStyles} placeholder="Event name" value={f.name} onChange={(e) => patch(f.id, { name: e.target.value }, "name")} />
                <div className="flex">
                  <button type="button" aria-label={f.hidden ? `Show ${f.name || "event"}` : `Hide ${f.name || "event"}`} onClick={() => patch(f.id, { hidden: !f.hidden }, "hide")} className="grid size-9 place-items-center rounded-md text-text-secondary hover:bg-selected">{f.hidden ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}</button>
                </div>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                <input aria-label="Event date" type="date" className={cn(inputStyles, "px-2 text-[13px]")} value={f.date} onChange={(e) => patch(f.id, { date: e.target.value }, "date")} />
                <input aria-label="Start time" type="time" className={cn(inputStyles, "px-2 text-[13px]")} value={f.time} onChange={(e) => patch(f.id, { time: e.target.value }, "time")} />
                <input aria-label="End time" type="time" className={cn(inputStyles, "px-2 text-[13px]")} value={f.endTime ?? ""} onChange={(e) => patch(f.id, { endTime: e.target.value }, "end")} />
              </div>
              <input aria-label="Event venue" className={cn(inputStyles, "mt-2")} placeholder="Venue" value={f.venue} onChange={(e) => patch(f.id, { venue: e.target.value }, "venue")} />
              <input aria-label="Event map link" inputMode="url" className={cn(inputStyles, "mt-2")} placeholder="Map link (optional)" value={f.mapLink ?? ""} onChange={(e) => patch(f.id, { mapLink: e.target.value }, "map")} />
              <input aria-label="Dress code" className={cn(inputStyles, "mt-2")} placeholder="Dress code (optional)" value={f.dressCode ?? ""} onChange={(e) => patch(f.id, { dressCode: e.target.value }, "dress")} />
              <div className="mt-2 flex justify-end gap-1">
                <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => setList(moveItem(list, i, -1))} className="grid size-9 place-items-center rounded-md text-text-secondary hover:bg-selected disabled:opacity-30"><ArrowUp aria-hidden="true" className="size-4" /></button>
                <button type="button" aria-label="Move down" disabled={i === list.length - 1} onClick={() => setList(moveItem(list, i, 1))} className="grid size-9 place-items-center rounded-md text-text-secondary hover:bg-selected disabled:opacity-30"><ArrowDown aria-hidden="true" className="size-4" /></button>
                <button type="button" aria-label="Duplicate" onClick={() => setList(duplicateEvent(list, f.id, `f-${Date.now().toString(36)}`))} className="grid size-9 place-items-center rounded-md text-text-secondary hover:bg-selected"><Copy aria-hidden="true" className="size-4" /></button>
                <button type="button" aria-label={`Delete ${f.name || "event"}`} onClick={() => setList(list.filter((x) => x.id !== f.id))} className="grid size-9 place-items-center rounded-md text-text-secondary hover:bg-selected hover:text-status-failed"><Trash2 aria-hidden="true" className="size-4" /></button>
              </div>
            </li>
          ))}
        </ol>
        <datalist id="event-kinds">{eventKinds.filter((k) => k !== "Custom").map((k) => <option key={k} value={k} />)}</datalist>
        <Popover>
          <PopoverTrigger className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border px-4 text-[13px] text-foreground hover:bg-selected focus-visible:outline-2 focus-visible:outline-ring">
            <Plus aria-hidden="true" className="size-4" /> Add event
          </PopoverTrigger>
          <PopoverContent align="start" className="w-64 rounded-xl border-border bg-panel p-2">
            <div className="grid grid-cols-2 gap-1">
              {eventKinds.map((k) => (
                <button key={k} type="button" onClick={() => add(k)} className="min-h-9 rounded-md px-2 text-left text-[13px] text-foreground hover:bg-selected">{k}</button>
              ))}
            </div>
          </PopoverContent>
        </Popover>
      </PanelSection>
    </>
  );
}

/* ---------------- Wording ---------------- */

function SuggestButton({ slot, current, onPick }: { slot: SlotId; current: string; onPick: (text: string) => void }) {
  const [tone, setTone] = useState<Tone>("classic");
  const [pending, setPending] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const list = suggestWording(slot, tone, "en");
  if (!suggestWording(slot, "classic", "en").length) return null;
  const choose = (text: string) => {
    if (current.trim() && current.trim() !== text) {
      setPending(text);
      return;
    }
    onPick(text);
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={(v) => { setOpen(v); if (!v) setPending(null); }}>
      <PopoverTrigger className="inline-flex min-h-8 items-center gap-1 rounded-full px-2 text-xs text-accent-text hover:bg-selected focus-visible:outline-2 focus-visible:outline-ring">
        <Sparkles aria-hidden="true" className="size-3.5" /> Suggest
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 rounded-xl border-border bg-panel p-3">
        {pending ? (
          <div>
            <p className="text-[13px] text-foreground">Replace your wording with this?</p>
            <p className="mt-2 rounded-lg bg-background p-2 text-[13px] text-text-secondary">{pending}</p>
            <div className="mt-3 flex justify-end gap-2">
              <button type="button" onClick={() => setPending(null)} className="min-h-9 rounded-full px-3 text-[13px] text-text-secondary hover:bg-selected">Keep mine</button>
              <button type="button" onClick={() => { onPick(pending); setPending(null); setOpen(false); }} className="min-h-9 rounded-full bg-primary px-4 text-[13px] font-medium text-primary-foreground">Replace</button>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-2 flex flex-wrap gap-1">
              {tones.map((t) => (
                <button key={t.id} type="button" aria-pressed={tone === t.id} onClick={() => setTone(t.id)} className={cn("min-h-8 rounded-full border px-2.5 text-xs", tone === t.id ? "border-primary bg-selected text-foreground" : "border-border text-text-secondary")}>{t.label}</button>
              ))}
            </div>
            <ul className="max-h-64 space-y-1 overflow-y-auto">
              {list.map((phrase) => (
                <li key={phrase}>
                  <button type="button" onClick={() => choose(phrase)} className="w-full rounded-lg px-2 py-2 text-left text-[13px] leading-5 text-foreground hover:bg-selected" dir="auto">{phrase}</button>
                </li>
              ))}
            </ul>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}

const fieldForWording = (slot: SlotId) => `w-${slot}`;

function SectionsList() {
  const { inv, setInv, template } = useEditor();
  const isVideo = template.format === "video";
  const items: string[] = isVideo ? orderedScenes(inv, template) : orderedBlocks(inv, template).filter((b) => b !== "intro");
  if (!items.length) return null;
  const label = (id: string) => ({ opening: "Opening", names: "Names", family: "Family", message: "Message", date: "Date", countdown: "Countdown", events: "Events", venue: "Venue & map", credit: "Photographer credit", closing: "Closing" } as Record<string, string>)[id] ?? id;
  const move = (i: number, d: number) => setInv((x) => ({ ...x, order: moveItem(items, i, d) }));
  return (
    <PanelSection title={isVideo ? "Scenes" : "Sections"} note={isVideo ? "Switch scenes off or change their order." : "Switch sections off or change their order."}>
      <ul className="divide-y divide-border rounded-xl border border-border">
        {items.map((id, i) => {
          const hidden = inv.hidden.includes(id);
          return (
            <li key={id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-1.5">
              <span className={cn("truncate text-[13px]", hidden ? "text-text-muted line-through" : "text-foreground")}>{label(id)}</span>
              <span className="flex">
                <button type="button" aria-label={`Move ${label(id)} up`} disabled={i === 0} onClick={() => move(i, -1)} className="grid size-9 place-items-center rounded-md text-text-secondary hover:bg-selected disabled:opacity-30"><ArrowUp aria-hidden="true" className="size-4" /></button>
                <button type="button" aria-label={`Move ${label(id)} down`} disabled={i === items.length - 1} onClick={() => move(i, 1)} className="grid size-9 place-items-center rounded-md text-text-secondary hover:bg-selected disabled:opacity-30"><ArrowDown aria-hidden="true" className="size-4" /></button>
                <button type="button" aria-label={hidden ? `Show ${label(id)}` : `Hide ${label(id)}`} onClick={() => setInv((x) => toggleHidden(x, id))} className="grid size-9 place-items-center rounded-md text-text-secondary hover:bg-selected">{hidden ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}</button>
              </span>
            </li>
          );
        })}
      </ul>
    </PanelSection>
  );
}

export function WordingTool() {
  const { inv, setInv, template, shared } = useEditor();
  useFocusSelected(fieldForWording);
  const s = sharedOf(shared.details);
  const sharedValue: Partial<Record<SlotId, string>> = { partner1: shared.partner1, partner2: shared.partner2, venue: shared.details.venue, surname1: s.surname1, surname2: s.surname2, address: [s.address, s.city].filter(Boolean).join(", "), monogram: s.monogram, time: s.startTime, date: shared.date, parents: [s.parents1, s.parents2].filter(Boolean).join(" · ") };
  return (
    <>
      <PanelSection title="Wording" note="Every line on this design. Lines marked “from details” follow the wedding details until you type here.">
        <ul className="space-y-3">
          {template.slots.map((slot) => {
            const own = inv.wording[slot]?.[inv.language];
            const isData = dataSlots.includes(slot);
            const value = own ?? (isData ? "" : wordingFor(inv, template, slot));
            const hidden = inv.hidden.includes(slot);
            const long = slot === "message" || slot === "invite";
            const id = fieldForWording(slot);
            return (
              <li key={slot}>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label htmlFor={id} className={cn("text-xs font-medium", hidden ? "text-text-muted" : "text-text-secondary")}>
                    {slotLabels[slot]}
                    {isData && own === undefined ? <span className="ml-1.5 font-normal text-text-muted">· from details</span> : null}
                  </label>
                  <span className="flex items-center">
                    {own !== undefined ? <button type="button" aria-label={`Reset ${slotLabels[slot]}`} title={isData ? "Follow wedding details again" : "Back to template wording"} onClick={() => setInv((x) => resetWording(x, slot))} className="grid size-8 place-items-center rounded-md text-text-secondary hover:bg-selected"><RotateCcw aria-hidden="true" className="size-3.5" /></button> : null}
                    {isData ? null : <SuggestButton slot={slot} current={value} onPick={(text) => setInv((x) => setWording(x, slot, text))} />}
                    <button type="button" aria-label={hidden ? `Show ${slotLabels[slot]}` : `Hide ${slotLabels[slot]}`} onClick={() => setInv((x) => toggleHidden(x, slot))} className="grid size-8 place-items-center rounded-md text-text-secondary hover:bg-selected">{hidden ? <EyeOff aria-hidden="true" className="size-3.5" /> : <Eye aria-hidden="true" className="size-3.5" />}</button>
                  </span>
                </div>
                {long ? (
                  <textarea id={id} dir="auto" className={textareaStyles} value={value} placeholder={isData ? sharedValue[slot] || "From wedding details" : ""} onChange={(e) => setInv((x) => setWording(x, slot, e.target.value), `w-${slot}`)} />
                ) : (
                  <input id={id} dir="auto" className={inputStyles} value={value} placeholder={isData ? sharedValue[slot] || "From wedding details" : ""} onChange={(e) => setInv((x) => setWording(x, slot, e.target.value), `w-${slot}`)} />
                )}
              </li>
            );
          })}
        </ul>
      </PanelSection>
      <SectionsList />
    </>
  );
}

/* ---------------- Photos ---------------- */

export function PhotosTool() {
  const { inv, setInv, template, selected } = useEditor();
  const { media } = useWorkspace();
  const [picking, setPicking] = useState<string | null>(null);
  const focusRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (selected?.kind === "photo") focusRef.current?.scrollIntoView({ block: "center" });
  }, [selected]);
  return (
    <PanelSection title="Photos" note="From your Media Library. Uploading here adds the file there too.">
      <ul className="space-y-3">
        {template.photoSlots.map((slot) => {
          const asset = media.find((m) => m.id === inv.photos[slot.id]);
          return (
            <li key={slot.id} ref={selected?.kind === "photo" && selected.id === slot.id ? focusRef : undefined} className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-3 rounded-xl border border-border p-2.5">
              <span className="grid size-[72px] place-items-center overflow-hidden rounded-lg bg-background">
                {asset ? <img src={asset.url} alt={asset.name} className="size-full object-cover" /> : <ImagePlus aria-hidden="true" className="size-5 text-text-muted" />}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13px] text-foreground">{slot.label}{slot.required ? " · required" : " · optional"}</p>
                <div className="mt-1.5 flex gap-1.5">
                  <button type="button" onClick={() => setPicking(slot.id)} className="min-h-9 rounded-full border border-border px-3 text-[13px] text-foreground hover:bg-selected">{asset ? "Replace" : "Choose photo"}</button>
                  {asset ? <button type="button" onClick={() => setInv((x) => { const photos = { ...x.photos }; delete photos[slot.id]; return { ...x, photos }; })} className="min-h-9 rounded-full px-3 text-[13px] text-text-secondary hover:bg-selected">Remove</button> : null}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-[11px] leading-5 text-text-muted">Crop, zoom and rotate arrive with the website editor. Photos are centred and never stretched.</p>
      <AssetPicker open={picking !== null} onOpenChange={(v) => { if (!v) setPicking(null); }} category="Wedding Photos" title="Choose a photo" onPick={([asset]) => { if (asset && picking) setInv((x) => ({ ...x, photos: { ...x.photos, [picking]: asset.id } })); }} />
    </PanelSection>
  );
}

/* ---------------- Design ---------------- */

export function DesignTool({ onChangeTemplate }: { onChangeTemplate: () => void }) {
  const { inv, setInv, template } = useEditor();
  const d = inv.design;
  const set = (patch: Partial<typeof d>, key?: string) => setInv((x) => ({ ...x, design: { ...x.design, ...patch } }), key);
  return (
    <>
      <PanelSection title="Template">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <p className="truncate text-[13px] text-foreground">{template.name}<span className="block text-xs text-text-muted">{template.category}</span></p>
          <button type="button" onClick={onChangeTemplate} className="min-h-9 rounded-full border border-border px-3 text-[13px] text-foreground hover:bg-selected">Change template</button>
        </div>
      </PanelSection>
      <PanelSection title="Colour palette">
        <div role="radiogroup" aria-label="Colour palette" className="grid grid-cols-2 gap-2">
          {template.palettes.map((id) => {
            const p = paletteById(id);
            const on = d.palette === id;
            return (
              <button key={id} type="button" role="radio" aria-checked={on} onClick={() => set({ palette: id })} className={cn("flex min-h-11 items-center gap-2 rounded-lg border px-2.5 text-left text-[13px]", on ? "border-primary ring-1 ring-primary" : "border-border hover:border-border-strong")}>
                <span aria-hidden="true" className="flex overflow-hidden rounded-full border border-border">{[p.bg, p.accent, p.ink].map((c, i) => <span key={i} className="size-4" style={{ background: c }} />)}</span>
                <span className="truncate text-foreground">{p.name}</span>
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <label htmlFor="ds-accent" className="text-[13px] text-foreground">Custom accent colour</label>
          <span className="flex items-center gap-2">
            {d.accent ? <button type="button" onClick={() => setInv((x) => { const design = { ...x.design }; delete design.accent; return { ...x, design }; })} className="min-h-8 px-2 text-xs text-text-secondary hover:underline">Reset</button> : null}
            <input id="ds-accent" type="color" value={d.accent ?? paletteById(d.palette).accent} onChange={(e) => set({ accent: e.target.value }, "accent")} className="h-9 w-12 cursor-pointer rounded-md border border-border bg-panel" />
          </span>
        </div>
      </PanelSection>
      <PanelSection title="Fonts">
        <div role="radiogroup" aria-label="Font pairing" className="space-y-2">
          {template.typePairs.map((id) => {
            const t = typePairById(id);
            const on = d.typePair === id;
            return (
              <button key={id} type="button" role="radio" aria-checked={on} onClick={() => set({ typePair: id })} className={cn("flex min-h-12 w-full items-center justify-between gap-2 rounded-lg border px-3 text-left", on ? "border-primary ring-1 ring-primary" : "border-border hover:border-border-strong")}>
                <span className="truncate text-[20px] text-foreground" style={{ fontFamily: t.display }}>Aa Bb</span>
                <span className="truncate text-xs text-text-secondary">{t.name}</span>
              </button>
            );
          })}
        </div>
      </PanelSection>
      <Advanced>
        <div>
          <label htmlFor="ds-size" className="mb-1 flex justify-between text-xs text-text-secondary"><span>Text size</span><span>{Math.round(d.textScale * 100)}%</span></label>
          <input id="ds-size" type="range" min={0.85} max={1.15} step={0.01} value={d.textScale} onChange={(e) => set({ textScale: Number(e.target.value) }, "size")} className="w-full accent-primary" />
        </div>
        <Switch label="Ornaments and artwork" checked={d.ornaments} onChange={(v) => set({ ornaments: v })} />
        {template.format !== "card" ? <Switch label="Animation" checked={d.motion} onChange={(v) => set({ motion: v })} /> : null}
        {template.format !== "card" ? <p className="text-[11px] leading-5 text-text-muted">Guests who ask their phone for reduced motion always see a calm version.</p> : null}
      </Advanced>
    </>
  );
}
