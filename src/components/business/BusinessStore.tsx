import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { todayIn, type Day } from "@/lib/business/dates";
import {
  buildEntries,
  cancelEvent,
  changeStatus,
  diff,
  dueReminders,
  functionFromLine,
  resolveClient,
  restoreEvent,
  splitCouple,
  syncReminders,
  validBookingLine,
  type AuditEntry,
  type BookingLine,
  type BookingStatus,
  type CalendarEntry,
  type Client,
  type ProjectEvent,
  type Reminder,
  type TeamMember,
  type Viewer,
} from "@/lib/business/model";
import { repos } from "@/lib/repos";
import type { BookingTerms } from "@/lib/workspace-model";

export type QuickBookInput = {
  clientId?: string;
  clientName: string;
  phone: string;
  /** Existing wedding project to add to; omitted means create a new one. */
  projectId?: string;
  lines: BookingLine[];
  status: BookingStatus;
  terms: BookingTerms;
  team: string[];
  notes: string;
};

export type EntryPatch = Partial<Pick<CalendarEntry, "date" | "time" | "venue" | "type" | "team" | "notes" | "status">>;

type Business = {
  status: "loading" | "error" | "ready";
  retry: () => void;
  today: Day;
  timezone: string;
  currency: string;
  clients: Client[];
  team: TeamMember[];
  entries: CalendarEntry[];
  audit: AuditEntry[];
  reminders: Reminder[];
  due: Reminder[];
  viewer: Viewer;
  viewAs: (memberId: string | null) => void;
  quickBook: (input: QuickBookInput) => { projectId: string; eventIds: string[] } | null;
  updateEntry: (id: string, patch: EntryPatch) => void;
  cancel: (id: string) => void;
  restore: (id: string) => void;
  dismissReminder: (id: string) => void;
};

const Ctx = createContext<Business | null>(null);

let seq = 0;
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(seq += 1)}-${Math.random().toString(36).slice(2, 6)}`;

export function BusinessProvider({ children }: { children: ReactNode }) {
  const ws = useWorkspace();
  const [status, setStatus] = useState<Business["status"]>("loading");
  const [attempt, setAttempt] = useState(0);
  const [clients, setClients] = useState<Client[]>([]);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [events, setEvents] = useState<ProjectEvent[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const eventsRef = useRef(events);
  eventsRef.current = events;

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    Promise.all([repos.clients.list(), repos.team.list(), repos.projectEvents.list(), repos.reminders.list(), repos.audit.list(), repos.demoViewer?.get() ?? Promise.resolve(null)])
      .then(([c, t, e, r, a, v]) => {
        if (!alive) return;
        setClients(c);
        setTeam(t);
        setEvents(e);
        setReminders(r);
        setAudit(a);
        setViewerId(v);
        setStatus("ready");
      })
      .catch(() => alive && setStatus("error"));
    return () => {
      alive = false;
    };
  }, [attempt]);

  const studioId = ws.session?.studioId ?? "";
  const selfId = ws.session?.memberId ?? "";
  const timezone = ws.profile.timezone || "Asia/Kolkata";
  const currency = ws.profile.currency || "INR";
  const today = todayIn(timezone, ws.now);

  const member = team.find((m) => m.id === (viewerId ?? selfId)) ?? team.find((m) => m.id === selfId);
  const viewer: Viewer = member ? { memberId: member.id, role: member.role, permissions: member.permissions } : { memberId: selfId, role: "owner", permissions: [] };
  const actorId = viewer.memberId;

  const entries = useMemo(() => buildEntries(events, ws.projects), [events, ws.projects]);

  const write = useCallback((p: Promise<void>) => {
    void p.catch(() => toast.error("That change couldn’t be saved. Please try again."));
  }, []);

  const logAudit = useCallback(
    (entry: Omit<AuditEntry, "id" | "studioId" | "at" | "actorId">) => {
      const row: AuditEntry = { ...entry, id: uid("audit"), studioId, at: Date.now(), actorId };
      setAudit((list) => [row, ...list]);
      write(repos.audit.append(row));
    },
    [studioId, actorId, write],
  );

  const saveEvent = useCallback(
    (event: ProjectEvent) => {
      setEvents((list) => (list.some((e) => e.id === event.id) ? list.map((e) => (e.id === event.id ? event : e)) : [...list, event]));
      write(repos.projectEvents.save(event));
    },
    [write],
  );

  // One shoot-date reminder per live entry, keyed by dedupe_key; rescheduling updates it.
  useEffect(() => {
    if (status !== "ready") return;
    const changes = syncReminders(reminders, entries, () => ({ id: uid("rem"), studioId }));
    if (!changes.length) return;
    setReminders((list) => {
      const byKey = new Map(list.map((r) => [r.dedupeKey, r]));
      for (const r of changes) byKey.set(r.dedupeKey, r);
      return [...byKey.values()];
    });
    for (const r of changes) write(repos.reminders.upsert(r));
  }, [entries, reminders, status, studioId, write]);

  const quickBook = useCallback<Business["quickBook"]>(
    (input) => {
      const lines = input.lines.filter(validBookingLine);
      const first = lines[0];
      if (!first || !input.clientName.trim()) return null;
      const now = Date.now();

      let client = resolveClient(clients, input.clientId ? { clientId: input.clientId, phone: input.phone } : { phone: input.phone });
      if (!client) {
        client = { id: uid("client"), studioId, name: input.clientName.trim(), phone: input.phone.trim(), createdAt: now, updatedAt: now, isSample: false };
        setClients((list) => [client as Client, ...list]);
        write(repos.clients.save(client));
      } else if (!client.phone && input.phone.trim()) {
        client = { ...client, phone: input.phone.trim(), updatedAt: now };
        const updated = client;
        setClients((list) => list.map((c) => (c.id === updated.id ? updated : c)));
        write(repos.clients.save(updated));
      }
      const clientId = client.id;

      const fns = lines.map((line) => functionFromLine(line, uid("fn")));
      const hasTerms = input.terms.packageName.trim() !== "" || input.terms.agreedPriceMinor !== null || input.terms.advanceMinor !== null;
      const existing = input.projectId ? ws.projects.find((p) => p.id === input.projectId) : undefined;
      let projectId: string;
      if (existing) {
        projectId = existing.id;
      } else {
        const [partner1, partner2] = splitCouple(input.clientName);
        projectId = ws.createEvent({ partner1, partner2, date: first.date });
      }
      ws.updateProject(projectId, (p) => ({
        ...p,
        clientId: p.clientId ?? clientId,
        ...(hasTerms ? { booking: { ...input.terms, packageName: input.terms.packageName.trim() } } : {}),
        details: { ...p.details, functions: [...p.details.functions, ...fns] },
      }));

      const eventIds: string[] = [];
      for (const fn of fns) {
        const event: ProjectEvent = { id: uid("pe"), studioId, projectId, functionId: fn.id, status: input.status, team: input.team, notes: input.notes.trim(), createdAt: now, updatedAt: now, isSample: false };
        eventIds.push(event.id);
        saveEvent(event);
        logAudit({ entity: "booking", entityId: event.id, projectId, action: "created", changes: [{ field: "date", from: "", to: fn.date }, { field: "status", from: "", to: input.status }] });
      }
      return { projectId, eventIds };
    },
    [clients, studioId, write, ws, saveEvent, logAudit],
  );

  const updateEntry = useCallback<Business["updateEntry"]>(
    (id, patch) => {
      const event = eventsRef.current.find((e) => e.id === id);
      const entry = entries.find((e) => e.id === id);
      if (!event || !entry) return;
      const now = Date.now();
      const fnBefore = { date: entry.date, time: entry.time, venue: entry.venue, type: entry.type };
      const fnAfter = { date: patch.date ?? entry.date, time: patch.time ?? entry.time, venue: patch.venue ?? entry.venue, type: (patch.type ?? entry.type).trim() || entry.type };
      const fnChanges = diff(fnBefore, fnAfter);
      if (fnChanges.length) {
        ws.updateProject(entry.projectId, (p) => ({
          ...p,
          details: { ...p.details, functions: p.details.functions.map((f) => (f.id === entry.functionId ? { ...f, name: fnAfter.type, date: fnAfter.date, time: fnAfter.time, venue: fnAfter.venue } : f)) },
        }));
        const moved = fnChanges.find((c) => c.field === "date");
        if (moved) logAudit({ entity: "booking", entityId: id, projectId: entry.projectId, action: "rescheduled", changes: [moved] });
        const rest = fnChanges.filter((c) => c.field !== "date");
        if (rest.length) logAudit({ entity: "booking", entityId: id, projectId: entry.projectId, action: "edited", changes: rest });
      }
      let next = event;
      if (patch.status && patch.status !== event.status) {
        next = changeStatus(next, patch.status, now);
        logAudit({ entity: "booking", entityId: id, projectId: entry.projectId, action: patch.status === "Cancelled" ? "cancelled" : "status", changes: [{ field: "status", from: event.status, to: patch.status }] });
      }
      const bookingChanges = diff({ team: event.team.join(","), notes: event.notes }, { team: (patch.team ?? event.team).join(","), notes: patch.notes ?? event.notes });
      if (bookingChanges.length) {
        next = { ...next, team: patch.team ?? next.team, notes: patch.notes ?? next.notes, updatedAt: now };
        logAudit({ entity: "booking", entityId: id, projectId: entry.projectId, action: "edited", changes: bookingChanges });
      }
      if (next !== event) saveEvent(next);
    },
    [entries, ws, logAudit, saveEvent],
  );

  const cancel = useCallback(
    (id: string) => {
      const event = eventsRef.current.find((e) => e.id === id);
      if (!event || event.status === "Cancelled") return;
      saveEvent(cancelEvent(event, Date.now()));
      logAudit({ entity: "booking", entityId: id, projectId: event.projectId, action: "cancelled", changes: [{ field: "status", from: event.status, to: "Cancelled" }] });
    },
    [saveEvent, logAudit],
  );

  const restore = useCallback(
    (id: string) => {
      const event = eventsRef.current.find((e) => e.id === id);
      if (!event || event.status !== "Cancelled") return;
      const next = restoreEvent(event, Date.now());
      saveEvent(next);
      logAudit({ entity: "booking", entityId: id, projectId: event.projectId, action: "restored", changes: [{ field: "status", from: "Cancelled", to: next.status }] });
    },
    [saveEvent, logAudit],
  );

  const dismissReminder = useCallback(
    (id: string) => {
      const reminder = reminders.find((r) => r.id === id);
      if (!reminder) return;
      const next = { ...reminder, dismissedAt: Date.now() };
      setReminders((list) => list.map((r) => (r.id === id ? next : r)));
      write(repos.reminders.upsert(next));
    },
    [reminders, write],
  );

  const viewAs = useCallback((memberId: string | null) => {
    setViewerId(memberId);
    void repos.demoViewer?.set(memberId);
  }, []);

  const visibleIds = new Set(entries.filter((e) => viewer.role !== "member" || e.team.includes(viewer.memberId)).map((e) => e.id));
  const due = dueReminders(reminders, entries, today).filter((r) => visibleIds.has(r.eventId));

  const value: Business = {
    status,
    retry: () => setAttempt((n) => n + 1),
    today,
    timezone,
    currency,
    clients,
    team,
    entries,
    audit,
    reminders,
    due,
    viewer,
    viewAs,
    quickBook,
    updateEntry,
    cancel,
    restore,
    dismissReminder,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBusiness(): Business {
  const value = useContext(Ctx);
  if (!value) throw new Error("useBusiness must be used inside BusinessProvider");
  return value;
}
