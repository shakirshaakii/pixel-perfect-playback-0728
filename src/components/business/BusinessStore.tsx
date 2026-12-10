import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { setStage as stageChange, withSettingsDefaults, clientName, type BusinessSettings, type Enquiry, type EnquiryStage, type FollowUp, type FollowUpType } from "@/lib/business/crm";
import { todayIn, type Day } from "@/lib/business/dates";
import { formatDate } from "@/lib/business/format";
import { sampleBusinessData } from "@/lib/business/sample-data";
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

/** New enquiry: either an existing client (clientId) or the new client's details. */
export type NewEnquiryInput = {
  clientId?: string;
  client: Omit<Client, "id" | "studioId" | "createdAt" | "updatedAt" | "isSample">;
  enquiry: Pick<Enquiry, "source" | "eventType" | "eventDates" | "venue" | "city" | "services" | "budgetPaise" | "assignedTo" | "notes">;
  followUpOn?: Day;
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
  /* Enquiries & Clients (owners and managers; empty for crew, enforced by row-level security) */
  enquiries: Enquiry[];
  followUps: FollowUp[];
  settings: BusinessSettings;
  canManage: boolean;
  addEnquiry: (input: NewEnquiryInput) => Promise<{ clientId: string; enquiryId: string }>;
  /** Creates or updates a client (new when the id isn't known yet). */
  saveClient: (client: Client) => Promise<void>;
  newClientId: () => string;
  studioId: string;
  saveEnquiry: (enquiry: Enquiry) => Promise<void>;
  changeStage: (enquiryId: string, stage: EnquiryStage, reason?: string) => Promise<void>;
  scheduleFollowUp: (input: { enquiryId: string; dueOn: Day; type: FollowUpType; note: string }) => Promise<void>;
  completeFollowUp: (id: string, doneNote: string) => Promise<void>;
  rescheduleFollowUp: (id: string, dueOn: Day) => Promise<void>;
  addNote: (clientId: string, text: string) => Promise<void>;
  logWhatsApp: (clientId: string, purpose: string) => void;
  saveSettings: (settings: BusinessSettings) => Promise<void>;
  hasSampleData: boolean;
  addSampleData: () => Promise<void>;
  removeSampleData: () => Promise<void>;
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
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [settings, setSettings] = useState<BusinessSettings>(withSettingsDefaults(null));
  const eventsRef = useRef(events);
  eventsRef.current = events;

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    Promise.all([repos.clients.list(), repos.team.list(), repos.projectEvents.list(), repos.reminders.list(), repos.audit.list(), repos.demoViewer?.get() ?? Promise.resolve(null), repos.enquiries.list(), repos.followUps.list(), repos.businessSettings.get()])
      .then(([c, t, e, r, a, v, enq, fu, bs]) => {
        if (!alive) return;
        setClients(c);
        setTeam(t);
        setEvents(e);
        setReminders(r);
        setAudit(a);
        setViewerId(v);
        setEnquiries(enq);
        setFollowUps(fu);
        setSettings(withSettingsDefaults(bs));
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

  /* ---------- Enquiries & Clients ---------- */
  const canManage = viewer.role === "owner" || viewer.role === "admin";
  const clientLabel = (id: string) => {
    const c = clients.find((x) => x.id === id);
    return c ? clientName(c) : "a client";
  };

  const addEnquiry = useCallback<Business["addEnquiry"]>(
    async (input) => {
      const now = Date.now();
      let client = input.clientId ? clients.find((c) => c.id === input.clientId) : undefined;
      if (client) {
        // Returning client: fill only the blanks, never overwrite what's on file.
        const filled: Client = { ...client, updatedAt: now };
        for (const [k, v] of Object.entries(input.client) as [keyof typeof input.client, string | undefined][]) {
          if (v && !(filled as Record<string, unknown>)[k]) (filled as Record<string, unknown>)[k] = v;
        }
        client = filled;
      } else {
        client = { ...input.client, id: uid("client"), studioId, createdAt: now, updatedAt: now, isSample: false };
      }
      const enquiry: Enquiry = { ...input.enquiry, id: uid("enq"), studioId, clientId: client.id, stage: "New Enquiry", notConvertedReason: "", createdAt: now, updatedAt: now, isSample: false };
      await repos.clients.save(client);
      await repos.enquiries.save(enquiry);
      const savedClient = client;
      setClients((list) => (list.some((c) => c.id === savedClient.id) ? list.map((c) => (c.id === savedClient.id ? savedClient : c)) : [savedClient, ...list]));
      setEnquiries((list) => [enquiry, ...list]);
      logAudit({ entity: "enquiry", entityId: enquiry.id, projectId: "", clientId: client.id, action: "created", changes: [], summary: `New enquiry from ${clientName(client)}${enquiry.source ? ` (${enquiry.source})` : ""}` });
      if (input.followUpOn) {
        const fu: FollowUp = { id: uid("fu"), studioId, enquiryId: enquiry.id, clientId: client.id, dueOn: input.followUpOn, type: "call", note: "", doneAt: null, doneNote: "", createdAt: now, isSample: false };
        await repos.followUps.save(fu);
        setFollowUps((list) => [fu, ...list]);
      }
      return { clientId: client.id, enquiryId: enquiry.id };
    },
    [clients, studioId, logAudit],
  );

  const saveClient = useCallback<Business["saveClient"]>(
    async (client) => {
      const isNew = !clients.some((c) => c.id === client.id);
      const next = { ...client, updatedAt: Date.now() };
      await repos.clients.save(next);
      setClients((list) => (isNew ? [next, ...list] : list.map((c) => (c.id === next.id ? next : c))));
      logAudit({ entity: "client", entityId: next.id, projectId: "", clientId: next.id, action: isNew ? "created" : "edited", changes: [], summary: isNew ? `Client added: ${clientName(next)}` : `Details updated for ${clientName(next)}` });
    },
    [clients, logAudit],
  );

  const saveEnquiry = useCallback<Business["saveEnquiry"]>(async (enquiry) => {
    const next = { ...enquiry, updatedAt: Date.now() };
    await repos.enquiries.save(next);
    setEnquiries((list) => list.map((e) => (e.id === next.id ? next : e)));
  }, []);

  const changeStage = useCallback<Business["changeStage"]>(
    async (enquiryId, stage, reason = "") => {
      const before = enquiries.find((e) => e.id === enquiryId);
      if (!before || before.stage === stage) return;
      const next = stageChange(before, stage, Date.now(), reason);
      await repos.enquiries.save(next);
      setEnquiries((list) => list.map((e) => (e.id === enquiryId ? next : e)));
      logAudit({ entity: "enquiry", entityId: enquiryId, projectId: "", clientId: next.clientId, action: "stage", changes: [{ field: "stage", from: before.stage, to: stage }], summary: `${clientLabel(next.clientId)} moved to ${stage}${stage === "Not Converted" && reason.trim() ? ` (${reason.trim()})` : ""}` });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [enquiries, clients, logAudit],
  );

  const scheduleFollowUp = useCallback<Business["scheduleFollowUp"]>(
    async ({ enquiryId, dueOn, type, note }) => {
      const enquiry = enquiries.find((e) => e.id === enquiryId);
      if (!enquiry) return;
      const fu: FollowUp = { id: uid("fu"), studioId, enquiryId, clientId: enquiry.clientId, dueOn, type, note: note.trim(), doneAt: null, doneNote: "", createdAt: Date.now(), isSample: false };
      await repos.followUps.save(fu);
      setFollowUps((list) => [fu, ...list]);
      logAudit({ entity: "follow-up", entityId: fu.id, projectId: "", clientId: fu.clientId, action: "followup-scheduled", changes: [], summary: `Follow-up set for ${clientLabel(fu.clientId)} on ${formatDate(dueOn)}` });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [enquiries, clients, studioId, logAudit],
  );

  const completeFollowUp = useCallback<Business["completeFollowUp"]>(
    async (id, doneNote) => {
      const fu = followUps.find((f) => f.id === id);
      if (!fu || fu.doneAt !== null) return;
      const next: FollowUp = { ...fu, doneAt: Date.now(), doneNote: doneNote.trim() };
      await repos.followUps.save(next);
      setFollowUps((list) => list.map((f) => (f.id === id ? next : f)));
      logAudit({ entity: "follow-up", entityId: id, projectId: "", clientId: fu.clientId, action: "followup-done", changes: [], summary: `Followed up with ${clientLabel(fu.clientId)}${next.doneNote ? `: ${next.doneNote}` : ""}` });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [followUps, clients, logAudit],
  );

  const rescheduleFollowUp = useCallback<Business["rescheduleFollowUp"]>(
    async (id, dueOn) => {
      const fu = followUps.find((f) => f.id === id);
      if (!fu || fu.doneAt !== null || fu.dueOn === dueOn) return;
      const next: FollowUp = { ...fu, dueOn };
      await repos.followUps.save(next);
      setFollowUps((list) => list.map((f) => (f.id === id ? next : f)));
      logAudit({ entity: "follow-up", entityId: id, projectId: "", clientId: fu.clientId, action: "followup-scheduled", changes: [{ field: "dueOn", from: fu.dueOn, to: dueOn }], summary: `Follow-up for ${clientLabel(fu.clientId)} moved to ${formatDate(dueOn)}` });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [followUps, clients, logAudit],
  );

  const addNote = useCallback<Business["addNote"]>(
    async (clientId, text) => {
      const row: AuditEntry = { id: uid("audit"), studioId, at: Date.now(), actorId, entity: "client", entityId: clientId, projectId: "", clientId, action: "note", changes: [], summary: text.trim() };
      await repos.audit.append(row);
      setAudit((list) => [row, ...list]);
    },
    [studioId, actorId],
  );

  const logWhatsApp = useCallback<Business["logWhatsApp"]>(
    (clientId, purpose) => logAudit({ entity: "client", entityId: clientId, projectId: "", clientId, action: "whatsapp-opened", changes: [], summary: `WhatsApp opened for ${clientLabel(clientId)}${purpose ? ` · ${purpose}` : ""}` }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [clients, logAudit],
  );

  const saveSettings = useCallback<Business["saveSettings"]>(
    async (next) => {
      await repos.businessSettings.save(next);
      setSettings(next);
      logAudit({ entity: "settings", entityId: "business", projectId: "", action: "edited", changes: [], summary: "Business settings updated" });
    },
    [logAudit],
  );

  const hasSampleData = enquiries.some((e) => e.isSample) || followUps.some((f) => f.isSample) || clients.some((c) => c.isSample && c.id.startsWith("sample-"));

  const addSampleData = useCallback(async () => {
    const data = sampleBusinessData(studioId, Date.now(), today);
    for (const c of data.clients) await repos.clients.save(c);
    for (const e of data.enquiries) await repos.enquiries.save(e);
    for (const f of data.followUps) await repos.followUps.save(f);
    const ids = (rows: { id: string }[]) => new Set(rows.map((r) => r.id));
    const cIds = ids(data.clients), eIds = ids(data.enquiries), fIds = ids(data.followUps);
    setClients((list) => [...data.clients, ...list.filter((c) => !cIds.has(c.id))]);
    setEnquiries((list) => [...data.enquiries, ...list.filter((e) => !eIds.has(e.id))]);
    setFollowUps((list) => [...data.followUps, ...list.filter((f) => !fIds.has(f.id))]);
  }, [studioId, today]);

  const removeSampleData = useCallback(async () => {
    const sampleClients = clients.filter((c) => c.isSample && c.id.startsWith("sample-"));
    for (const f of followUps.filter((x) => x.isSample)) await repos.followUps.remove(f.id);
    for (const e of enquiries.filter((x) => x.isSample)) await repos.enquiries.remove(e.id);
    for (const c of sampleClients) await repos.clients.remove(c.id);
    const gone = new Set(sampleClients.map((c) => c.id));
    setFollowUps((list) => list.filter((f) => !f.isSample));
    setEnquiries((list) => list.filter((e) => !e.isSample));
    setClients((list) => list.filter((c) => !gone.has(c.id)));
  }, [clients, enquiries, followUps]);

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
    enquiries,
    followUps,
    settings,
    canManage,
    addEnquiry,
    saveClient,
    newClientId: () => uid("client"),
    studioId,
    saveEnquiry,
    changeStage,
    scheduleFollowUp,
    completeFollowUp,
    rescheduleFollowUp,
    addNote,
    logWhatsApp,
    saveSettings,
    hasSampleData,
    addSampleData,
    removeSampleData,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBusiness(): Business {
  const value = useContext(Ctx);
  if (!value) throw new Error("useBusiness must be used inside BusinessProvider");
  return value;
}
