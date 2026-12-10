/**
 * Enquiries & Clients rules: stages, sources, follow-ups, duplicate safety, Business
 * settings, the Overview's figures, Needs attention and the 14-day agenda.
 * Pure functions only; BusinessStore and the screens call these.
 */
import { addDays, type Day } from "./dates";
import { formatDate, formatPhone, normalizeEmail, normalizePhoneE164 } from "./format";
import type { CalendarEntry, Client } from "./model";

export const enquiryStages = ["New Enquiry", "Contacted", "Follow-up", "Discussion", "Proposal Sent", "Negotiation", "Booked", "Not Converted", "Archived"] as const;
export type EnquiryStage = (typeof enquiryStages)[number];
const CLOSED: readonly EnquiryStage[] = ["Booked", "Not Converted", "Archived"];
export const isOpenStage = (stage: EnquiryStage) => !CLOSED.includes(stage);

export const enquirySources = ["Instagram", "WhatsApp", "Website", "Google", "Referral", "Existing client", "Walk-in", "Other"] as const;
export const enquiryEventTypes = ["Wedding", "Engagement", "Mehendi", "Haldi", "Sangeet", "Reception", "Pre-wedding", "Other"] as const;
export const enquiryServices = ["Traditional photography", "Candid photography", "Cinematography", "Drone", "Pre-wedding shoot", "Album"] as const;

export type Enquiry = {
  id: string;
  studioId: string;
  clientId: string;
  stage: EnquiryStage;
  source: string;
  eventType: string;
  /** First date = main event date. Date-only. */
  eventDates: Day[];
  venue: string;
  city: string;
  services: string[];
  budgetPaise: number | null;
  assignedTo: string | null;
  notConvertedReason: string;
  notes: string;
  createdAt: number;
  updatedAt: number;
  /** First time it left "New Enquiry" — answers "unanswered for how long". */
  contactedAt?: number;
  isSample: boolean;
};

export const followUpTypes = ["call", "whatsapp", "meeting", "other"] as const;
export type FollowUpType = (typeof followUpTypes)[number];
export const followUpTypeLabels: Record<FollowUpType, string> = { call: "Call", whatsapp: "WhatsApp", meeting: "Meeting", other: "Other" };

export type FollowUp = {
  id: string;
  studioId: string;
  enquiryId: string;
  clientId: string;
  dueOn: Day;
  type: FollowUpType;
  note: string;
  doneAt: number | null;
  doneNote: string;
  createdAt: number;
  isSample: boolean;
};

/* ---------- Business settings ---------- */

export type BusinessSettings = {
  gstRegistered: boolean;
  gstin: string;
  taxLabel: string;
  /** Basis points (1800 = 18%). Empty by default; the app never picks a rate. */
  defaultTaxRateBp: number | null;
  /** 1–12; 4 = April (Indian financial year). */
  financialYearStartMonth: number;
  invoicePrefix: string;
  upiId: string;
  bankDetails: string;
  /** Needs attention: a New Enquiry nobody has answered after this many hours. */
  enquiryUnansweredHours: number;
  /** Needs attention: a sent proposal with no response after this many days. */
  proposalNoResponseDays: number;
  defaultTerms: string;
  customSources: string[];
};

export const defaultBusinessSettings: BusinessSettings = {
  gstRegistered: false,
  gstin: "",
  taxLabel: "GST",
  defaultTaxRateBp: null,
  financialYearStartMonth: 4,
  invoicePrefix: "",
  upiId: "",
  bankDetails: "",
  enquiryUnansweredHours: 24,
  proposalNoResponseDays: 3,
  defaultTerms: "",
  customSources: [],
};

export function withSettingsDefaults(saved: Partial<BusinessSettings> | null | undefined): BusinessSettings {
  return { ...defaultBusinessSettings, ...(saved ?? {}) };
}

/** GSTIN: 15 characters, 2-digit state code, PAN, entity number, Z, checksum. */
export function isGstin(value: string): boolean {
  return /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(value.trim().toUpperCase());
}

export function allSources(settings: BusinessSettings): string[] {
  const extra = settings.customSources.map((s) => s.trim()).filter((s) => s && !(enquirySources as readonly string[]).includes(s));
  return [...enquirySources.filter((s) => s !== "Other"), ...extra, "Other"];
}

/* ---------- Clients ---------- */

/** "Priya" + partner "Arjun" → "Priya & Arjun"; a name that already includes the partner stays as typed. */
export function clientName(client: Pick<Client, "name" | "partnerName">): string {
  const name = client.name.trim();
  const partner = client.partnerName?.trim() ?? "";
  if (!partner || name.toLocaleLowerCase().includes(partner.toLocaleLowerCase())) return name;
  return `${name} & ${partner}`;
}

/** The client's phone in E.164 when it can be read, else "". Older records only have `phone`. */
export function clientPhone(client: Pick<Client, "phone" | "phoneE164">): string {
  if (client.phoneE164) return client.phoneE164;
  const parsed = normalizePhoneE164(client.phone);
  return parsed.ok ? parsed.e164 : "";
}

export function clientPhoneLabel(client: Pick<Client, "phone" | "phoneE164">): string {
  const e164 = clientPhone(client);
  return e164 ? formatPhone(e164) : client.phone;
}

const nameKey = (name: string) => name.toLocaleLowerCase().replace(/&|\band\b/g, " ").replace(/[^\p{L}\s]/gu, "").split(/\s+/).filter(Boolean).sort().join(" ");

export type DuplicateMatch = { client: Client; reason: "phone" | "email" | "name-date" };

/**
 * Existing clients this new enquiry probably belongs to: same phone or email, or the
 * same couple name with the same event date. Strongest reason first, one row per client.
 */
export function findDuplicates(clients: Client[], enquiries: Enquiry[], input: { name: string; partnerName?: string; phoneE164?: string; email?: string; eventDate?: Day }): DuplicateMatch[] {
  const out = new Map<string, DuplicateMatch>();
  const phone = input.phoneE164 ?? "";
  const email = input.email ? normalizeEmail(input.email) : "";
  const key = nameKey(clientName({ name: input.name, ...(input.partnerName ? { partnerName: input.partnerName } : {}) }));
  for (const c of clients) {
    if (phone && (clientPhone(c) === phone || (c.whatsappE164 ?? "") === phone)) out.set(c.id, { client: c, reason: "phone" });
  }
  for (const c of clients) {
    if (!out.has(c.id) && email && c.email && normalizeEmail(c.email) === email) out.set(c.id, { client: c, reason: "email" });
  }
  if (key && input.eventDate) {
    for (const c of clients) {
      if (out.has(c.id) || nameKey(clientName(c)) !== key) continue;
      if (enquiries.some((e) => e.clientId === c.id && e.eventDates.includes(input.eventDate as Day))) out.set(c.id, { client: c, reason: "name-date" });
    }
  }
  return [...out.values()];
}

/* ---------- Stage changes ---------- */

export function setStage(enquiry: Enquiry, stage: EnquiryStage, now: number, reason = ""): Enquiry {
  if (enquiry.stage === stage) return enquiry;
  const next: Enquiry = { ...enquiry, stage, updatedAt: now, notConvertedReason: stage === "Not Converted" ? reason.trim() : enquiry.notConvertedReason };
  if (!next.contactedAt && enquiry.stage === "New Enquiry") next.contactedAt = now;
  return next;
}

/* ---------- Follow-ups ---------- */

export type FollowUpPreset = "today" | "tomorrow" | "3days";
export function followUpDay(preset: FollowUpPreset, today: Day): Day {
  return preset === "today" ? today : addDays(today, preset === "tomorrow" ? 1 : 3);
}

export function openFollowUps(followUps: FollowUp[]): FollowUp[] {
  return followUps.filter((f) => f.doneAt === null).sort((a, b) => a.dueOn.localeCompare(b.dueOn));
}

/** Due today or overdue, not done. */
export function dueFollowUps(followUps: FollowUp[], today: Day): FollowUp[] {
  return openFollowUps(followUps).filter((f) => f.dueOn <= today);
}

/** The next open follow-up for an enquiry, if any. */
export function nextFollowUp(followUps: FollowUp[], enquiryId: string): FollowUp | undefined {
  return openFollowUps(followUps).find((f) => f.enquiryId === enquiryId);
}

/* ---------- Enquiries & Clients list ---------- */

export const listSegments = ["open", "booked", "all", "archived"] as const;
export type ListSegment = (typeof listSegments)[number];
export const listSegmentLabels: Record<ListSegment, string> = { open: "Open enquiries", booked: "Booked clients", all: "All", archived: "Archived" };

export type ClientRow = { key: string; client: Client; enquiry: Enquiry | null; eventDate: Day | ""; nextFollowUp: Day | "" };
export type ListFilters = { segment: ListSegment; q: string; stage?: EnquiryStage; source?: string; assigned?: string; from?: Day; to?: Day; /** Only rows with an open follow-up due on or before this day. */ dueBy?: Day };

function latest(enquiries: Enquiry[]): Enquiry | null {
  return [...enquiries].sort((a, b) => b.createdAt - a.createdAt)[0] ?? null;
}

/**
 * Open and Archived list one row per enquiry; Booked and All list one row per client
 * (with their latest enquiry), so a returning client never appears twice there.
 */
export function clientRows(clients: Client[], enquiries: Enquiry[], followUps: FollowUp[], filters: ListFilters, bookedClientIds: Set<string> = new Set()): ClientRow[] {
  const byClient = new Map<string, Enquiry[]>();
  for (const e of enquiries) byClient.set(e.clientId, [...(byClient.get(e.clientId) ?? []), e]);
  const clientById = new Map(clients.map((c) => [c.id, c]));
  const row = (client: Client, enquiry: Enquiry | null): ClientRow => ({
    key: enquiry ? enquiry.id : client.id,
    client,
    enquiry,
    eventDate: enquiry?.eventDates[0] ?? "",
    nextFollowUp: enquiry ? nextFollowUp(followUps, enquiry.id)?.dueOn ?? "" : "",
  });
  let rows: ClientRow[];
  if (filters.dueBy || filters.segment === "open" || filters.segment === "archived") {
    // "Follow-ups due" lists every enquiry with one due, whatever its stage.
    const want = (e: Enquiry) => (filters.dueBy ? true : filters.segment === "open" ? isOpenStage(e.stage) : e.stage === "Archived");
    rows = enquiries.filter(want).flatMap((e) => {
      const c = clientById.get(e.clientId);
      return c ? [row(c, e)] : [];
    });
  } else {
    rows = clients
      .filter((c) => filters.segment === "all" || bookedClientIds.has(c.id) || (byClient.get(c.id) ?? []).some((e) => e.stage === "Booked"))
      .map((c) => row(c, latest(byClient.get(c.id) ?? [])));
  }
  const q = filters.q.trim().toLocaleLowerCase();
  const qDigits = filters.q.replace(/\D/g, "");
  return rows
    .filter((r) => {
      if (q) {
        const nameHit = clientName(r.client).toLocaleLowerCase().includes(q);
        const phoneHit = qDigits.length >= 3 && [clientPhone(r.client), r.client.whatsappE164 ?? "", r.client.phone].some((p) => p.replace(/\D/g, "").includes(qDigits));
        const emailHit = (r.client.email ?? "").toLocaleLowerCase().includes(q);
        if (!nameHit && !phoneHit && !emailHit) return false;
      }
      if (filters.stage && r.enquiry?.stage !== filters.stage) return false;
      if (filters.source && (r.enquiry?.source ?? r.client.source) !== filters.source) return false;
      if (filters.assigned && r.enquiry?.assignedTo !== filters.assigned) return false;
      if (filters.dueBy && (!r.nextFollowUp || r.nextFollowUp > filters.dueBy)) return false;
      if (filters.from && (!r.eventDate || r.eventDate < filters.from)) return false;
      if (filters.to && (!r.eventDate || r.eventDate > filters.to)) return false;
      return true;
    })
    .sort((a, b) => (b.enquiry?.createdAt ?? b.client.createdAt) - (a.enquiry?.createdAt ?? a.client.createdAt));
}

/* ---------- Overview ---------- */

export type OverviewFigures = { newEnquiries: number; upcomingBookings: number; followUpsDue: number };

export function overviewFigures(enquiries: Enquiry[], followUps: FollowUp[], entries: CalendarEntry[], today: Day): OverviewFigures {
  return {
    newEnquiries: enquiries.filter((e) => e.stage === "New Enquiry").length,
    upcomingBookings: entries.filter((e) => e.status === "Booked" && e.date >= today).length,
    /** Enquiries with a follow-up due today or overdue (matches the "Follow-ups due" list). */
    followUpsDue: new Set(dueFollowUps(followUps, today).filter((f) => enquiries.some((e) => e.id === f.enquiryId)).map((f) => f.enquiryId)).size,
  };
}

export type AttentionItem =
  | { id: string; kind: "follow-up"; priority: number; date: Day; overdue: boolean; clientId: string; name: string; title: string; detail: string; due: string; followUpId: string }
  | { id: string; kind: "unanswered"; priority: number; date: Day; overdue: boolean; clientId: string; name: string; title: string; detail: string; due: string; enquiryId: string }
  | { id: string; kind: "no-team"; priority: number; date: Day; overdue: boolean; projectId: string; name: string; title: string; detail: string; due: string; entryId: string };

export const attentionKinds = ["follow-up", "unanswered", "no-team"] as const;
export type AttentionKind = (typeof attentionKinds)[number];
export const attentionKindLabels: Record<AttentionKind, string> = { "follow-up": "Follow-ups", unanswered: "New enquiries", "no-team": "Team" };

/** Priority order from the brief; lower = more urgent. Overdue payments etc. arrive with their phases. */
const PRIORITY = { followUp: 2, unanswered: 3, noTeam: 5 } as const;

export function attentionItems(input: { clients: Client[]; enquiries: Enquiry[]; followUps: FollowUp[]; entries: CalendarEntry[]; today: Day; now: number; settings: BusinessSettings }): AttentionItem[] {
  const { clients, enquiries, followUps, entries, today, now, settings } = input;
  const name = (id: string) => {
    const c = clients.find((x) => x.id === id);
    return c ? clientName(c) : "A client";
  };
  const items: AttentionItem[] = [];
  for (const f of dueFollowUps(followUps, today)) {
    const overdue = f.dueOn < today;
    items.push({ id: `fu:${f.id}`, kind: "follow-up", priority: PRIORITY.followUp, date: f.dueOn, overdue, clientId: f.clientId, followUpId: f.id, name: name(f.clientId), title: "Follow up", detail: `${followUpTypeLabels[f.type]}${f.note ? ` · ${f.note}` : ""}`, due: overdue ? `Overdue since ${formatDate(f.dueOn)}` : "Due today" });
  }
  const limit = settings.enquiryUnansweredHours * 3_600_000;
  for (const e of enquiries) {
    if (e.stage !== "New Enquiry" || now - e.createdAt < limit) continue;
    if (followUps.some((f) => f.enquiryId === e.id && f.doneAt === null && f.dueOn <= today)) continue; // already listed as a follow-up
    const hours = Math.floor((now - e.createdAt) / 3_600_000);
    items.push({ id: `un:${e.id}`, kind: "unanswered", priority: PRIORITY.unanswered, date: today, overdue: false, clientId: e.clientId, enquiryId: e.id, name: name(e.clientId), title: "Reply to new enquiry", detail: e.source, due: hours >= 48 ? `${Math.floor(hours / 24)} days waiting` : `${hours}h waiting` });
  }
  const week = addDays(today, 7);
  for (const e of entries) {
    if ((e.status !== "Booked" && e.status !== "Tentative") || e.date < today || e.date > week || e.team.length > 0) continue;
    items.push({ id: `nt:${e.id}`, kind: "no-team", priority: PRIORITY.noTeam, date: e.date, overdue: false, projectId: e.projectId, entryId: e.id, name: e.couple, title: "Assign a team", detail: e.type, due: e.date === today ? "Today" : formatDate(e.date) });
  }
  return items.sort((a, b) => a.priority - b.priority || a.date.localeCompare(b.date));
}

/* ---------- Overview figures strip ---------- */

export type OverviewStrip = { openEnquiries: number; newThisWeek: number; shootsNext7: number };

/** Shoots = booked or tentative entries from today through the next 6 days (7 days in all). */
export function shootsInNextDays(entries: CalendarEntry[], today: Day, days = 7): CalendarEntry[] {
  const end = addDays(today, days - 1);
  return entries
    .filter((e) => (e.status === "Booked" || e.status === "Tentative") && e.date >= today && e.date <= end)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time || "99").localeCompare(b.time || "99"));
}

/** Open = every enquiry not Booked, Not Converted or Archived (the Clients "Open" list); new = created in the last 7 days. */
export function overviewStrip(enquiries: Enquiry[], entries: CalendarEntry[], today: Day, now: number): OverviewStrip {
  const open = enquiries.filter((e) => isOpenStage(e.stage));
  return {
    openEnquiries: open.length,
    newThisWeek: open.filter((e) => now - e.createdAt < 7 * 86_400_000).length,
    shootsNext7: shootsInNextDays(entries, today).length,
  };
}

/** The next shoots from today on (booked or tentative), soonest first. */
export function upcomingShoots(entries: CalendarEntry[], today: Day, limit = 5): CalendarEntry[] {
  return entries
    .filter((e) => (e.status === "Booked" || e.status === "Tentative") && e.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time || "99").localeCompare(b.time || "99"))
    .slice(0, limit);
}

/** "Priya & Arjun" → "PA"; "Meera" → "ME". */
export function initials(name: string): string {
  const words = name.replace(/&|\band\b/gi, " ").split(/\s+/).filter((w) => /\p{L}/u.test(w));
  const first = words[0] ?? "";
  if (words.length >= 2) return `${first[0] ?? ""}${words[words.length - 1]?.[0] ?? ""}`.toLocaleUpperCase();
  return first.slice(0, 2).toLocaleUpperCase();
}

export type AgendaItem = { id: string; date: Day; time: string; kind: "shoot" | "follow-up"; title: string; detail: string; clientId?: string; entryId?: string };

/** Shoots and follow-ups from today through the next 14 days, in date order. */
export function agenda(entries: CalendarEntry[], followUps: FollowUp[], clients: Client[], today: Day, days = 14): AgendaItem[] {
  const end = addDays(today, days - 1);
  const name = (id: string) => {
    const c = clients.find((x) => x.id === id);
    return c ? clientName(c) : "A client";
  };
  const shoots: AgendaItem[] = entries
    .filter((e) => e.status !== "Cancelled" && e.status !== "Enquiry" && e.date >= today && e.date <= end)
    .map((e) => ({ id: `s:${e.id}`, date: e.date, time: e.time, kind: "shoot", title: `${e.type} · ${e.couple}`, detail: [e.status === "Tentative" ? "Tentative" : "", e.venue].filter(Boolean).join(" · "), entryId: e.id }));
  const fus: AgendaItem[] = openFollowUps(followUps)
    .filter((f) => f.dueOn >= today && f.dueOn <= end)
    .map((f) => ({ id: `f:${f.id}`, date: f.dueOn, time: "", kind: "follow-up", title: `Follow up · ${name(f.clientId)}`, detail: followUpTypeLabels[f.type], clientId: f.clientId }));
  return [...shoots, ...fus].sort((a, b) => a.date.localeCompare(b.date) || (a.time || "99").localeCompare(b.time || "99"));
}

export type StartStep = { id: "studio" | "enquiry"; label: string; done: boolean };

/** Brand-new studio checklist; each step ticks itself from real data. */
export function getStarted(input: { studioName: string; enquiries: Enquiry[]; clients: Client[] }): StartStep[] {
  return [
    { id: "studio", label: "Add your studio details", done: input.studioName.trim() !== "" },
    { id: "enquiry", label: "Add your first enquiry", done: input.enquiries.length > 0 },
  ];
}

/** Show the checklist instead of the empty numbers until the studio has any sales data. */
export function isBrandNew(input: { enquiries: Enquiry[]; clients: Client[]; entries: CalendarEntry[] }): boolean {
  return input.enquiries.length === 0 && input.clients.length === 0 && input.entries.length === 0;
}

/* ---------- Today line (complete Business brief) ---------- */

export type TodayPart = { key: "shoots" | "follow-ups"; count: number; text: string };

/** "Today: 1 shoot, 3 follow-ups". Only parts with a count appear; money joins once Money is built. */
export function todayParts(entries: CalendarEntry[], followUps: FollowUp[], today: Day): TodayPart[] {
  const shoots = entries.filter((e) => e.date === today && (e.status === "Booked" || e.status === "Tentative")).length;
  const due = dueFollowUps(followUps, today).length;
  const parts: TodayPart[] = [];
  if (shoots > 0) parts.push({ key: "shoots", count: shoots, text: `${shoots} shoot${shoots === 1 ? "" : "s"}` });
  if (due > 0) parts.push({ key: "follow-ups", count: due, text: `${due} follow-up${due === 1 ? "" : "s"}` });
  return parts;
}
