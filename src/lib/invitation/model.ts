/**
 * Invitation rules. Pure functions only (tested in src/test/invitation-rules.test.ts).
 *
 * The wedding itself lives once on the Project (names, date, venue, family, events);
 * an Invitation stores only its own template, design, wording and visibility, so editing
 * the shared details updates every format without touching per-format wording or design.
 */
import type { Project, WeddingDetails, WeddingFunction } from "@/lib/workspace-model";

import { templateById, type BlockId, type InviteFormat, type SceneId, type SlotId, type TemplateMeta } from "./catalogue";

export type InviteStatus = "draft" | "published";

export type DesignConfig = {
  palette: string;
  /** Optional custom ornament colour (#RRGGBB). */
  accent?: string;
  typePair: string;
  /** Text size multiplier, 0.85–1.15. */
  textScale: number;
  /** Ornaments on/off. */
  ornaments: boolean;
  /** Animation on/off (always off for guests who prefer reduced motion). */
  motion: boolean;
};

export type Invitation = {
  id: string;
  projectId: string;
  format: InviteFormat;
  templateId: string;
  /** Optional label, e.g. "Reception card". */
  label: string;
  status: InviteStatus;
  design: DesignConfig;
  /** slotId → language → text. Missing means "use the template's wording". */
  wording: Partial<Record<SlotId, Record<string, string>>>;
  /** Slots, blocks or scenes the photographer switched off. */
  hidden: string[];
  /** Block (website) or scene (video) order; empty means the template's order. */
  order: string[];
  /** Photo slot → Media Library asset id. */
  photos: Record<string, string>;
  language: string;
  publishedVersionId: string | null;
  /** Studio frozen at publish time, so profile changes never reach guests. */
  studio?: { name: string; instagram: string; portfolio: string };
  createdAt: number;
  updatedAt: number;
};

/** Optional shared details collected only when a template uses them. Stored on project.details.invite. */
export type SharedInviteDetails = {
  surname1: string;
  surname2: string;
  /** Empty = automatic initials. */
  monogram: string;
  startTime: string;
  endTime: string;
  dateStyle: "numbers" | "words";
  address: string;
  city: string;
  parents1: string;
  parents2: string;
  contact: string;
  hashtag: string;
};

export const emptyShared: SharedInviteDetails = { surname1: "", surname2: "", monogram: "", startTime: "", endTime: "", dateStyle: "words", address: "", city: "", parents1: "", parents2: "", contact: "", hashtag: "" };

export const eventKinds = ["Engagement", "Mehendi", "Haldi", "Sangeet", "Nikah", "Milad", "Wedding Ceremony", "Muhurtham", "Thalikettu", "Reception", "Walima", "Welcome Dinner", "Custom"] as const;

export function sharedOf(details: WeddingDetails): SharedInviteDetails {
  return { ...emptyShared, ...(details.invite ?? {}) };
}

/* ---------- Dates and times ---------- */

const ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const ORD: Record<string, string> = { one: "first", two: "second", three: "third", five: "fifth", eight: "eighth", nine: "ninth", twelve: "twelfth", twenty: "twentieth", thirty: "thirtieth" };

function under100(n: number): string {
  if (n < 20) return ONES[n] ?? "";
  const t = TENS[Math.floor(n / 10)] ?? "";
  return n % 10 ? `${t}-${ONES[n % 10] ?? ""}` : t;
}

export function ordinalWords(n: number): string {
  const words = under100(n);
  const parts = words.split("-");
  const last = parts.pop() ?? "";
  const ord = ORD[last] ?? (last.endsWith("y") ? `${last.slice(0, -1)}ieth` : `${last}th`);
  return [...parts, ord].join("-");
}

export function yearWords(year: number): string {
  const thousands = Math.floor(year / 1000);
  const rest = year % 1000;
  const hundreds = Math.floor(rest / 100);
  const tail = rest % 100;
  const out = [`${ONES[thousands] ?? ""} thousand`];
  if (hundreds) out.push(`${ONES[hundreds] ?? ""} hundred`);
  if (tail) out.push(under100(tail));
  return out.join(" ");
}

export type DateParts = { weekday: string; day: string; month: string; year: string; ok: boolean };

export function dateParts(iso: string): DateParts {
  const d = new Date(`${iso}T12:00:00`);
  if (!iso || Number.isNaN(d.getTime())) return { weekday: "", day: "", month: "", year: "", ok: false };
  return {
    weekday: new Intl.DateTimeFormat("en", { weekday: "long" }).format(d),
    day: String(d.getDate()),
    month: new Intl.DateTimeFormat("en", { month: "long" }).format(d),
    year: String(d.getFullYear()),
    ok: true,
  };
}

/** "Sunday, 20 December 2026" or "Sunday, the twentieth of December, two thousand twenty-six". */
export function formatInviteDate(iso: string, style: "numbers" | "words"): string {
  const p = dateParts(iso);
  if (!p.ok) return "Date to be announced";
  if (style === "words") return `${p.weekday}, the ${ordinalWords(Number(p.day))} of ${p.month}, ${yearWords(Number(p.year))}`;
  return `${p.weekday}, ${p.day} ${p.month} ${p.year}`;
}

const HOUR_WORDS = ["twelve", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven"];

/** "17:00" → "5:00 PM" or "at five o'clock in the evening". */
export function formatInviteTime(hhmm: string, style: "numbers" | "words"): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!m) return "";
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return "";
  if (style === "numbers") return `${h % 12 || 12}:${String(min).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
  const part = h < 12 ? "in the morning" : h < 17 ? "in the afternoon" : h < 21 ? "in the evening" : "at night";
  const hour = HOUR_WORDS[h % 12] ?? "";
  const minutes = min === 0 ? "o'clock" : min === 30 ? "thirty" : under100(min);
  return `at ${hour} ${minutes} ${part}`;
}

/** Days/hours/minutes/seconds until a moment. Never negative: after the moment everything is 0 and `past` is true. */
export function countdown(targetMs: number, nowMs: number): { days: number; hours: number; minutes: number; seconds: number; past: boolean } {
  const diff = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  return { days: Math.floor(diff / 86_400), hours: Math.floor((diff % 86_400) / 3600), minutes: Math.floor((diff % 3600) / 60), seconds: diff % 60, past: targetMs <= nowMs };
}

export function weddingMoment(date: string, time: string): number {
  const t = /^\d{1,2}:\d{2}$/.test(time) ? time : "12:00";
  const ms = Date.parse(`${date}T${t.padStart(5, "0")}:00`);
  return Number.isNaN(ms) ? 0 : ms;
}

export function autoMonogram(p1: string, p2: string): string {
  const a = p1.trim().charAt(0).toUpperCase();
  const b = p2.trim().charAt(0).toUpperCase();
  return a && b ? `${a}${b}` : a || b || "";
}

/* ---------- Resolved data: what renderers draw ---------- */

export type InviteEvent = { id: string; name: string; dateText: string; time: string; venue: string; mapLink: string; dressCode: string };

export type InviteData = {
  partner1: string;
  partner2: string;
  date: string;
  dateParts: DateParts;
  time: string;
  /** Every slot's text, after overrides, template wording and shared details. */
  text: Record<SlotId, string>;
  events: InviteEvent[];
  mapLink: string;
  studio: { name: string; instagram: string; portfolio: string };
  photos: Record<string, string>;
  hashtag: string;
  /** Moment the countdown counts to (ms), 0 when unknown. */
  moment: number;
  /** True when sample names are shown because the couple hasn't been named yet. */
  sample: boolean;
};

export const SAMPLE_COUPLE = { partner1: "Aisha", partner2: "Fahad" };

const globalWording: Partial<Record<SlotId, string>> = {
  intro: "Together with their families",
  connector: "&",
  invite: "invite you to celebrate their wedding",
  closing: "Reception to follow",
  rsvp: "Kindly reply by",
  message: "We would love for you to join us.",
  headline: "Save the date",
  blessing: "",
};

export function wordingFor(inv: Pick<Invitation, "wording" | "language">, template: Pick<TemplateMeta, "wording">, slot: SlotId): string {
  const own = inv.wording[slot]?.[inv.language];
  if (own !== undefined) return own;
  return template.wording[slot] ?? globalWording[slot] ?? "";
}

export function resolveInvite(
  project: Pick<Project, "partner1" | "partner2" | "date" | "details">,
  inv: Pick<Invitation, "wording" | "language" | "photos">,
  template: Pick<TemplateMeta, "wording">,
  studio: { name: string; instagram: string; portfolio: string },
  photoUrl: (assetId: string) => string | undefined,
): InviteData {
  const shared = sharedOf(project.details);
  const sample = !project.partner1.trim() && !project.partner2.trim();
  const p1 = project.partner1.trim() || SAMPLE_COUPLE.partner1;
  const p2 = project.partner2.trim() || SAMPLE_COUPLE.partner2;
  const style = shared.dateStyle;
  const time = formatInviteTime(shared.startTime, style === "words" ? "words" : "numbers");
  const venue = project.details.venue.trim();
  const address = [shared.address.trim(), shared.city.trim()].filter(Boolean).join(", ");
  const parents = [shared.parents1.trim(), shared.parents2.trim()].filter(Boolean).join(" · ");
  const fromData: Partial<Record<SlotId, string>> = {
    partner1: p1,
    partner2: p2,
    surname1: shared.surname1,
    surname2: shared.surname2,
    monogram: shared.monogram.trim() || autoMonogram(p1, p2),
    date: formatInviteDate(project.date, style),
    time,
    venue: venue || "Venue to be announced",
    address,
    parents,
  };
  const text = {} as Record<SlotId, string>;
  const keys: SlotId[] = ["monogram", "blessing", "intro", "partner1", "surname1", "connector", "partner2", "surname2", "invite", "date", "time", "venue", "address", "closing", "rsvp", "parents", "message", "headline"];
  for (const slot of keys) {
    const own = inv.wording[slot]?.[inv.language];
    text[slot] = own !== undefined ? own : (fromData[slot] ?? wordingFor(inv, template, slot));
  }
  const photos: Record<string, string> = {};
  for (const [slot, id] of Object.entries(inv.photos)) {
    const url = photoUrl(id);
    if (url) photos[slot] = url;
  }
  return {
    partner1: p1,
    partner2: p2,
    date: project.date,
    dateParts: dateParts(project.date),
    time: formatInviteTime(shared.startTime, "numbers"),
    text,
    events: visibleEvents(project.details.functions),
    mapLink: project.details.mapLink,
    studio,
    photos,
    hashtag: shared.hashtag,
    moment: weddingMoment(project.date, shared.startTime),
    sample,
  };
}

export function visibleEvents(functions: WeddingFunction[]): InviteEvent[] {
  return functions
    .filter((f) => !f.hidden && f.name.trim())
    .map((f) => ({
      id: f.id,
      name: f.name.trim(),
      dateText: formatInviteDate(f.date, "numbers"),
      time: [formatInviteTime(f.time, "numbers"), formatInviteTime(f.endTime ?? "", "numbers")].filter(Boolean).join(" – "),
      venue: f.venue.trim(),
      mapLink: f.mapLink ?? "",
      dressCode: f.dressCode ?? "",
    }));
}

/* ---------- Events (shared) ---------- */

export function moveItem<T>(list: T[], index: number, delta: number): T[] {
  const target = index + delta;
  if (index < 0 || index >= list.length || target < 0 || target >= list.length) return list;
  const copy = [...list];
  const [item] = copy.splice(index, 1);
  if (item === undefined) return list;
  copy.splice(target, 0, item);
  return copy;
}

export function duplicateEvent(list: WeddingFunction[], id: string, newId: string): WeddingFunction[] {
  const index = list.findIndex((f) => f.id === id);
  const source = list[index];
  if (!source) return list;
  const copy = [...list];
  copy.splice(index + 1, 0, { ...source, id: newId, name: `${source.name} (copy)` });
  return copy;
}

/* ---------- Text fitting (cards) ---------- */

/**
 * Shrinks a line to fit its slot: full size up to `maxChars`, then proportionally smaller,
 * never below 60%. `overflow` means even the smallest size is too long (show a warning dot).
 */
export function fitText(text: string, maxChars: number): { scale: number; overflow: boolean } {
  const len = [...text].length;
  if (len <= maxChars) return { scale: 1, overflow: false };
  const scale = maxChars / len;
  return scale >= 0.6 ? { scale, overflow: false } : { scale: 0.6, overflow: true };
}

/* ---------- Invitations ---------- */

export function defaultDesign(t: TemplateMeta): DesignConfig {
  return { palette: t.recipe?.palette ?? t.palettes[0] ?? "ivory-gold", typePair: t.recipe?.type ?? t.typePairs[0] ?? "cormorant", textScale: 1, ornaments: true, motion: true };
}

export function newInvitation(projectId: string, template: TemplateMeta, id: string, now: number): Invitation {
  return {
    id,
    projectId,
    format: template.format,
    templateId: template.id,
    label: "",
    status: "draft",
    design: defaultDesign(template),
    wording: {},
    hidden: [],
    order: [],
    photos: {},
    language: "en",
    publishedVersionId: null,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Switching template never deletes content. Wording, photos, hidden flags and order are kept;
 * design choices the new template doesn't allow fall back to its defaults.
 * `notShown` lists content that is saved but this template doesn't display.
 */
export function switchTemplate(inv: Invitation, next: TemplateMeta, now: number): { invitation: Invitation; notShown: SlotId[] } {
  const design: DesignConfig = { ...inv.design };
  const fallback = defaultDesign(next);
  if (!next.palettes.includes(design.palette)) design.palette = fallback.palette;
  if (!next.typePairs.includes(design.typePair)) design.typePair = fallback.typePair;
  const notShown = (Object.keys(inv.wording) as SlotId[]).filter((slot) => !next.slots.includes(slot) && Object.values(inv.wording[slot] ?? {}).some((v) => v.trim()));
  return { invitation: { ...inv, templateId: next.id, design, updatedAt: now }, notShown };
}

export function setWording(inv: Invitation, slot: SlotId, text: string): Invitation {
  return { ...inv, wording: { ...inv.wording, [slot]: { ...(inv.wording[slot] ?? {}), [inv.language]: text } } };
}

/** Drops the override so the line follows the template / shared details again. */
export function resetWording(inv: Invitation, slot: SlotId): Invitation {
  const forSlot = { ...(inv.wording[slot] ?? {}) };
  delete forSlot[inv.language];
  const wording = { ...inv.wording };
  if (Object.keys(forSlot).length) wording[slot] = forSlot;
  else delete wording[slot];
  return { ...inv, wording };
}

export function toggleHidden(inv: Invitation, key: string): Invitation {
  return { ...inv, hidden: inv.hidden.includes(key) ? inv.hidden.filter((k) => k !== key) : [...inv.hidden, key] };
}

export function orderedBlocks(inv: Pick<Invitation, "order">, t: Pick<TemplateMeta, "blocks">): BlockId[] {
  const own = inv.order.filter((b): b is BlockId => (t.blocks as string[]).includes(b));
  return [...own, ...t.blocks.filter((b) => !own.includes(b))];
}

export function orderedScenes(inv: Pick<Invitation, "order">, t: Pick<TemplateMeta, "scenes">): SceneId[] {
  const own = inv.order.filter((s): s is SceneId => (t.scenes as string[]).includes(s));
  return [...own, ...t.scenes.filter((s) => !own.includes(s))];
}

export function invitationTitle(inv: Invitation): string {
  return inv.label.trim() || templateById(inv.templateId)?.name || "Invitation";
}

/* ---------- Publish checklist ---------- */

export type CheckItem = { id: string; label: string; ok: boolean; required: boolean; hint: string };

export function publishChecklist(project: Pick<Project, "partner1" | "partner2" | "date" | "details">, inv: Invitation, template: TemplateMeta): CheckItem[] {
  const names = Boolean(project.partner1.trim() && project.partner2.trim());
  const date = dateParts(project.date).ok;
  const venue = Boolean(project.details.venue.trim());
  const requiredPhotos = template.photoSlots.filter((p) => p.required);
  const photos = requiredPhotos.every((p) => inv.photos[p.id]);
  const items: CheckItem[] = [
    { id: "names", label: "Couple names", ok: names, required: true, hint: "Add both names in Details." },
    { id: "date", label: "Wedding date", ok: date, required: true, hint: "Pick the date in Details." },
    { id: "venue", label: "Venue", ok: venue, required: true, hint: "Add the venue in Details." },
    { id: "photos", label: requiredPhotos.length ? "Required photos" : "Photos", ok: photos, required: requiredPhotos.length > 0, hint: "Choose photos in Photos." },
    { id: "language", label: "Language", ok: Boolean(inv.language), required: false, hint: "English is used." },
  ];
  if (template.format === "website") items.push({ id: "rsvp", label: "RSVP", ok: false, required: false, hint: "RSVP arrives with the website editor." });
  return items;
}

export function canPublish(items: CheckItem[]): boolean {
  return items.every((i) => i.ok || !i.required);
}

/** The project patch for a shared-details edit. */
export function patchShared(details: WeddingDetails, patch: Partial<SharedInviteDetails>): WeddingDetails {
  return { ...details, invite: { ...sharedOf(details), ...patch } };
}

/* ---------- Guest replies (website; stored now, shown from Phase 3) ---------- */

export type Rsvp = { id: string; invitationId: string; name: string; attending: boolean; guests: number; phone: string; message: string; events: string[]; at: number };
export type WishStatus = "pending" | "approved" | "hidden";
export type Wish = { id: string; invitationId: string; name: string; message: string; status: WishStatus; at: number };

/* ---------- Video timeline ---------- */

export const sceneDurations: Record<SceneId, number> = { opening: 3.5, names: 4.5, date: 3.5, events: 3, venue: 3.5, closing: 3.5 };
export const MAX_VIDEO_EVENTS = 4;

export type TimelineEntry = { id: SceneId; start: number; duration: number; eventIndex?: number };

/** Scene order → timed entries. The events scene repeats once per event (up to 4) and is skipped when there are none. */
export function videoTimeline(scenes: SceneId[], hidden: string[], eventCount: number): { entries: TimelineEntry[]; duration: number } {
  const entries: TimelineEntry[] = [];
  let t = 0;
  for (const id of scenes) {
    if (hidden.includes(id)) continue;
    if (id === "events") {
      for (let i = 0; i < Math.min(eventCount, MAX_VIDEO_EVENTS); i += 1) {
        entries.push({ id, start: t, duration: sceneDurations.events, eventIndex: i });
        t += sceneDurations.events;
      }
      continue;
    }
    entries.push({ id, start: t, duration: sceneDurations[id] });
    t += sceneDurations[id];
  }
  return { entries, duration: t };
}

export function sceneAt(entries: TimelineEntry[], t: number): { entry: TimelineEntry; progress: number } | null {
  for (const entry of entries) {
    if (t >= entry.start && t < entry.start + entry.duration) return { entry, progress: (t - entry.start) / entry.duration };
  }
  const last = entries[entries.length - 1];
  return last ? { entry: last, progress: 1 } : null;
}
