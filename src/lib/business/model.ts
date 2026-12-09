/**
 * Studio Management (Business) rules: clients, booking entries, roles, reminders, audit.
 * Pure functions only; the UI calls these, repositories store the records.
 */
import { coupleName, type Project, type WeddingFunction } from "@/lib/workspace-model";

import { addDays, daysInMonth, type Day } from "./dates";

export const bookingStatuses = ["Enquiry", "Tentative", "Booked", "Completed", "Cancelled"] as const;
export type BookingStatus = (typeof bookingStatuses)[number];
/** Statuses a person can pick directly. Cancelled goes through cancel/restore so it's audited with its reason. */
export const pickableStatuses = ["Enquiry", "Tentative", "Booked", "Completed"] as const satisfies readonly BookingStatus[];

export const eventTypes = ["Wedding", "Nikah", "Mehendi", "Haldi", "Sangeet", "Engagement", "Reception", "Pre-wedding", "Other"] as const;

export type CalendarView = "month" | "week" | "day";

/** One record per person or couple the studio works with. Projects link to it by clientId. */
export type Client = {
  id: string;
  studioId: string;
  /** Couple or person as typed ("Priya & Arjun"). */
  name: string;
  /** Phone as typed (older records) — prefer phoneE164 when present. */
  phone: string;
  createdAt: number;
  updatedAt: number;
  isSample: boolean;
  partnerName?: string;
  phoneE164?: string;
  whatsappE164?: string;
  email?: string;
  city?: string;
  referredByClientId?: string;
  source?: string;
  notes?: string;
};

export type TeamRole = "owner" | "admin" | "member";

/** Database role → what Business allows. Manager = admin (everything); photographer/editor = crew (assigned work only, no money). */
export function teamRoleOf(dbRole: string): TeamRole {
  if (dbRole === "owner") return "owner";
  if (dbRole === "admin" || dbRole === "manager") return "admin";
  return "member";
}
export type TeamMember = { id: string; studioId: string; name: string; role: TeamRole; permissions: string[]; isSample: boolean };

/**
 * project_events: the booking side of one project function (shoot day).
 * Date, time, venue and name live once on project.details.functions[functionId] so
 * invitations and the calendar can never disagree.
 */
export type ProjectEvent = {
  id: string;
  studioId: string;
  projectId: string;
  functionId: string;
  status: BookingStatus;
  /** Status to return to when a cancelled entry is restored. */
  cancelledFrom?: BookingStatus;
  team: string[];
  notes: string;
  createdAt: number;
  updatedAt: number;
  isSample: boolean;
};

export type Reminder = {
  id: string;
  studioId: string;
  /** Unique: one reminder per purpose and event (e.g. "shoot:<eventId>"). */
  dedupeKey: string;
  kind: "shoot";
  projectId: string;
  eventId: string;
  remindOn: Day;
  dueDate: Day;
  title: string;
  dismissedAt?: number;
};

export type AuditChange = { field: string; from: string; to: string };
export type AuditAction = "created" | "status" | "rescheduled" | "edited" | "cancelled" | "restored" | "stage" | "followup-scheduled" | "followup-done" | "whatsapp-opened" | "note";
/**
 * The ONE activity log (append-only). Booking entries keep their field changes; every
 * entry may carry a plain-language summary for Recent activity and record history.
 */
export type AuditEntry = { id: string; studioId: string; at: number; actorId: string; entity: "booking" | "enquiry" | "client" | "follow-up" | "settings"; entityId: string; projectId: string; action: AuditAction; changes: AuditChange[]; summary?: string; clientId?: string };

/** What the calendar shows: a booking joined with its project function. */
export type CalendarEntry = {
  id: string;
  projectId: string;
  functionId: string;
  couple: string;
  type: string;
  date: Day;
  time: string;
  venue: string;
  status: BookingStatus;
  team: string[];
  notes: string;
  isSample: boolean;
};

export type Viewer = { memberId: string; role: TeamRole; permissions: string[] };

export function buildEntries(events: ProjectEvent[], projects: Project[]): CalendarEntry[] {
  const byId = new Map(projects.map((p) => [p.id, p]));
  const out: CalendarEntry[] = [];
  for (const event of events) {
    const project = byId.get(event.projectId);
    const fn = project?.details.functions.find((f) => f.id === event.functionId);
    if (!project || !fn || !fn.date) continue;
    out.push({ id: event.id, projectId: project.id, functionId: fn.id, couple: coupleName(project), type: fn.name, date: fn.date, time: fn.time, venue: fn.venue, status: event.status, team: event.team, notes: event.notes, isSample: event.isSample });
  }
  return sortEntries(out);
}

export function sortEntries(entries: CalendarEntry[]): CalendarEntry[] {
  return [...entries].sort((a, b) => a.date.localeCompare(b.date) || (a.time || "99").localeCompare(b.time || "99") || a.couple.localeCompare(b.couple));
}

export const canSeeAll = (viewer: Viewer) => viewer.role === "owner" || viewer.role === "admin";
export const canEditBookings = canSeeAll;
export const canSeeMoney = (viewer: Viewer) => canSeeAll(viewer) || viewer.permissions.includes("finance");

/** Owners/admins see every entry; a member sees only entries they are assigned to. Cancelled hidden unless asked. */
export function visibleEntries(entries: CalendarEntry[], viewer: Viewer, opts: { showCancelled: boolean; query?: string }): CalendarEntry[] {
  const q = (opts.query ?? "").trim().toLocaleLowerCase();
  return entries.filter((e) => {
    if (!canSeeAll(viewer) && !e.team.includes(viewer.memberId)) return false;
    if (!opts.showCancelled && e.status === "Cancelled") return false;
    if (q && ![e.couple, e.type, e.venue].join(" ").toLocaleLowerCase().includes(q)) return false;
    return true;
  });
}

export function entriesByDate(entries: CalendarEntry[]): Map<Day, CalendarEntry[]> {
  const map = new Map<Day, CalendarEntry[]>();
  for (const e of entries) {
    const list = map.get(e.date);
    if (list) list.push(e);
    else map.set(e.date, [e]);
  }
  return map;
}

const active = (e: CalendarEntry) => e.status !== "Cancelled";

/** Other live entries on the same date (for the overlap warning). */
export function overlapsOn(entries: CalendarEntry[], date: Day, excludeIds: string[] = []): CalendarEntry[] {
  return entries.filter((e) => e.date === date && active(e) && !excludeIds.includes(e.id));
}

/** A date is Available when no live entry sits on it. Computed, never stored. */
export function isAvailable(entries: CalendarEntry[], date: Day): boolean {
  return !entries.some((e) => e.date === date && active(e));
}

/** Free dates from today to the end of today's month. */
export function availableThisMonth(entries: CalendarEntry[], today: Day): Day[] {
  const busy = new Set(entries.filter(active).map((e) => e.date));
  return daysInMonth(today).filter((d) => d >= today && !busy.has(d));
}

export function upcoming(entries: CalendarEntry[], today: Day, limit = 7): CalendarEntry[] {
  return sortEntries(entries.filter((e) => e.date >= today && (e.status === "Booked" || e.status === "Tentative"))).slice(0, limit);
}

export function pendingEnquiries(entries: CalendarEntry[]): CalendarEntry[] {
  return sortEntries(entries.filter((e) => e.status === "Enquiry"));
}

/** Changing status is always an explicit choice; nothing auto-promotes an Enquiry. */
export function changeStatus(event: ProjectEvent, to: BookingStatus, now: number): ProjectEvent {
  if (to === "Cancelled") return cancelEvent(event, now);
  if (event.status === to) return event;
  const { cancelledFrom: _drop, ...rest } = event;
  return { ...rest, status: to, updatedAt: now };
}

export function cancelEvent(event: ProjectEvent, now: number): ProjectEvent {
  if (event.status === "Cancelled") return event;
  return { ...event, status: "Cancelled", cancelledFrom: event.status, updatedAt: now };
}

export function restoreEvent(event: ProjectEvent, now: number): ProjectEvent {
  if (event.status !== "Cancelled") return event;
  const { cancelledFrom, ...rest } = event;
  return { ...rest, status: cancelledFrom ?? "Tentative", updatedAt: now };
}

/** Old/new values for the audit log. */
export function diff(before: Record<string, string>, after: Record<string, string>): AuditChange[] {
  return Object.keys(after).filter((k) => (before[k] ?? "") !== (after[k] ?? "")).map((k) => ({ field: k, from: before[k] ?? "", to: after[k] ?? "" }));
}

/* ---------- Clients: link, never duplicate ---------- */

export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function findClients(clients: Client[], query: string, limit = 5): Client[] {
  const q = query.trim().toLocaleLowerCase();
  const phone = normalizePhone(query);
  if (q.length < 2 && phone.length < 4) return [];
  return clients.filter((c) => c.name.toLocaleLowerCase().includes(q) || (phone.length >= 4 && normalizePhone(c.phone).includes(phone))).slice(0, limit);
}

/** The client a quick booking should use: the picked one, else one with the same phone. Undefined means create. */
export function resolveClient(clients: Client[], input: { clientId?: string; phone: string }): Client | undefined {
  if (input.clientId) return clients.find((c) => c.id === input.clientId);
  const phone = normalizePhone(input.phone);
  if (phone.length < 6) return undefined;
  return clients.find((c) => normalizePhone(c.phone) === phone);
}

/** "Aisha & Fahad" → ["Aisha", "Fahad"]; a single name stays partner1. */
export function splitCouple(name: string): [string, string] {
  const parts = name.split(/\s*(?:&|\+|\band\b)\s*/i).map((p) => p.trim()).filter(Boolean);
  return [parts[0] ?? name.trim(), parts.slice(1).join(" & ")];
}

export function projectsForClient(projects: Project[], clientId: string): Project[] {
  return projects.filter((p) => p.clientId === clientId && p.status !== "Archived");
}

/* ---------- Reminders (dedupe_key unique) ---------- */

export function shootReminderKey(eventId: string): string {
  return `shoot:${eventId}`;
}

/** Reminders to create or update so every live entry has exactly one shoot-date reminder (the day before). */
export function syncReminders(existing: Reminder[], entries: CalendarEntry[], make: (entry: CalendarEntry) => Pick<Reminder, "id" | "studioId">): Reminder[] {
  const byKey = new Map(existing.map((r) => [r.dedupeKey, r]));
  const out: Reminder[] = [];
  for (const entry of entries) {
    if (!active(entry) || entry.status === "Completed") continue;
    const key = shootReminderKey(entry.id);
    const title = `${entry.type} · ${entry.couple}`;
    const remindOn = addDays(entry.date, -1);
    const prev = byKey.get(key);
    if (prev && prev.dueDate === entry.date && prev.title === title) continue;
    const base: Reminder = prev ?? { ...make(entry), dedupeKey: key, kind: "shoot", projectId: entry.projectId, eventId: entry.id, remindOn, dueDate: entry.date, title };
    // A moved shoot is a new date to remember, so an earlier dismissal no longer applies.
    const { dismissedAt, ...rest } = { ...base, remindOn, dueDate: entry.date, title };
    out.push(prev && prev.dueDate === entry.date && dismissedAt ? { ...rest, dismissedAt } : rest);
  }
  return out;
}

export function dueReminders(reminders: Reminder[], entries: CalendarEntry[], today: Day): Reminder[] {
  const live = new Map(entries.filter((e) => active(e) && e.status !== "Completed").map((e) => [e.id, e]));
  return reminders.filter((r) => !r.dismissedAt && r.remindOn <= today && r.dueDate >= today && live.has(r.eventId)).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

/* ---------- Quick booking ---------- */

export type BookingLine = { type: string; date: Day; time: string; venue: string };

export function validBookingLine(line: BookingLine): boolean {
  return line.type.trim().length > 0 && /^\d{4}-\d{2}-\d{2}$/.test(line.date);
}

export function functionFromLine(line: BookingLine, id: string): WeddingFunction {
  return { id, name: line.type.trim(), date: line.date, time: line.time, venue: line.venue.trim() };
}
