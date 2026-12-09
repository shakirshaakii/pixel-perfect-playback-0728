/**
 * Local demo implementations of every repository. Data lives in this browser only:
 * JSON in localStorage, file bytes in IndexedDB, uploads simulated (see uploads.ts).
 */
import type { BusinessSettings, Enquiry, FollowUp } from "@/lib/business/crm";
import { todayIn } from "@/lib/business/dates";
import type { AuditEntry, Client, ProjectEvent, Reminder, TeamMember } from "@/lib/business/model";
import { sampleBusinessData } from "@/lib/business/sample-data";
import type { Invitation, Rsvp, Wish } from "@/lib/invitation/model";
import type { QueueItem } from "@/lib/upload-queue";
import { sampleActivity, sampleMedia, sampleProfile, sampleProjects, type Activity, type MediaAsset, type Project, type StudioProfile } from "@/lib/workspace-model";

import type { Repositories, Session, WorkspaceSettings } from "../types";
import { sampleCreditEntries, samplePlan, type CreditScenario } from "./billing";
import { DEMO_OWNER_ID, DEMO_STUDIO_ID, sampleClients, sampleProjectEvents, sampleTeam } from "./business";
import { clearFiles, keepFile, releaseFile } from "./files";
import { clearAllJson, readJson, writeJson } from "./local-store";
import { simulateSend } from "./uploads";
import { createDemoWebsites } from "./websites";

const DEMO_SESSION: Session = { userId: "demo-studio", studioId: DEMO_STUDIO_ID, memberId: DEMO_OWNER_ID, name: "Demo studio", email: "demo@dreamshooter.app" };
const MAX_ACTIVITY = 40;

export const defaultSettings: WorkspaceSettings = { recentSearches: [], notifyList: [], extraFolders: [], uploadChime: false };

/** A keyed list saved as one JSON array; first read seeds clearly-labelled sample rows. */
function list<T extends { id: string }>(key: string, seed: () => T[]) {
  let cache: T[] | undefined;
  const load = async (): Promise<T[]> => {
    if (cache) return cache;
    const stored = await readJson<T[]>(key);
    cache = stored ?? seed();
    if (!stored) await writeJson(key, cache);
    return cache;
  };
  return {
    load,
    // Each change reads the latest cache synchronously after load(), so concurrent writes never lose each other.
    async upsert(row: T) {
      await load();
      const rows = cache ?? [];
      const index = rows.findIndex((r) => r.id === row.id);
      cache = index === -1 ? [row, ...rows] : rows.map((r) => (r.id === row.id ? row : r));
      await writeJson(key, cache);
    },
    async prepend(row: T, max = Infinity) {
      await load();
      cache = [row, ...(cache ?? []).filter((r) => r.id !== row.id)].slice(0, max);
      await writeJson(key, cache);
    },
    async remove(id: string) {
      await load();
      cache = (cache ?? []).filter((r) => r.id !== id);
      await writeJson(key, cache);
    },
    async replace(rows: T[]) {
      cache = rows;
      await writeJson(key, rows);
    },
  };
}

export function createDemoRepositories(): Repositories {
  const projects = list<Project>("projects", () => sampleProjects(Date.now()));
  const activity = list<Activity>("activity", () => sampleActivity(Date.now()));
  const media = list<MediaAsset>("media", () => sampleMedia(Date.now()));
  const invitations = list<Invitation>("invitations", () => []);
  const rsvps = list<Rsvp>("rsvps", () => []);
  const wishes = list<Wish>("wishes", () => []);
  const samples = () => sampleBusinessData(DEMO_STUDIO_ID, Date.now(), todayIn("Asia/Kolkata", Date.now()));
  const clients = list<Client>("clients", () => [...sampleClients(Date.now()), ...samples().clients]);
  const enquiries = list<Enquiry>("enquiries", () => samples().enquiries);
  const followUps = list<FollowUp>("follow-ups", () => samples().followUps);
  const team = list<TeamMember>("team", sampleTeam);
  const projectEvents = list<ProjectEvent>("project-events", () => sampleProjectEvents(Date.now()));
  const reminders = list<Reminder>("reminders", () => []);
  const audit = list<AuditEntry>("audit-log", () => []);

  return {
    mode: "demo",
    auth: {
      getSession: async () => DEMO_SESSION,
      signOut: async () => undefined,
    },
    projects: {
      list: async () => {
        const rows = await projects.load();
        // Older sample weddings arrived later; add them once to demo data saved before they existed.
        if (!(await readJson<boolean>("samples-older-v1"))) {
          await writeJson("samples-older-v1", true);
          const ids = new Set(rows.map((r) => r.id));
          const added = sampleProjects(Date.now()).filter((p) => p.isSample && p.date < "2026-01-01" && !ids.has(p.id));
          if (added.length) {
            await projects.replace([...rows, ...added]);
            return projects.load();
          }
        }
        return rows;
      },
      save: (project) => projects.upsert(project),
      remove: (id) => projects.remove(id),
    },
    activity: {
      list: () => activity.load(),
      add: (entry) => activity.prepend(entry, MAX_ACTIVITY),
    },
    profile: {
      get: async () => {
        const stored = await readJson<StudioProfile>("profile");
        if (stored) return { ...sampleProfile(), ...stored };
        const seeded = sampleProfile();
        await writeJson("profile", seeded);
        return seeded;
      },
      save: (profile) => writeJson("profile", profile),
    },
    settings: {
      get: async () => ({ ...defaultSettings, ...(await readJson<Partial<WorkspaceSettings>>("settings")) }),
      save: (settings) => writeJson("settings", settings),
    },
    files: {
      localUrl: keepFile,
      release: releaseFile,
      listMedia: () => media.load(),
      saveMedia: (asset) => media.upsert(asset),
      removeMedia: (id) => media.remove(id),
      read: async (url, signal) => {
        const res = await fetch(url, { signal });
        if (!res.ok) throw new Error(`File unavailable (${res.status})`);
        return res.blob();
      },
    },
    uploads: {
      listQueue: async () => (await readJson<QueueItem[]>("upload-queue")) ?? [],
      saveQueue: (items) => writeJson("upload-queue", items),
      send: simulateSend,
    },
    invitations: {
      list: () => invitations.load(),
      save: (invitation) => invitations.upsert(invitation),
      remove: (id) => invitations.remove(id),
    },
    rsvps: {
      list: async (invitationId) => (await rsvps.load()).filter((r) => r.invitationId === invitationId),
      save: (rsvp) => rsvps.upsert(rsvp),
    },
    wishes: {
      list: async (invitationId) => (await wishes.load()).filter((w) => w.invitationId === invitationId),
      save: (wish) => wishes.upsert(wish),
      remove: (id) => wishes.remove(id),
    },
    billing: { getPlan: async () => samplePlan(Date.now()) },
    credits: { getCreditSummary: async () => ({ entries: sampleCreditEntries(Date.now(), (await readJson<CreditScenario>("demo-credit-scenario")) ?? "healthy") }) },
    demoCredits: {
      get: async () => (await readJson<CreditScenario>("demo-credit-scenario")) ?? "healthy",
      set: (value) => writeJson("demo-credit-scenario", value),
    },
    clients: { list: () => clients.load(), save: (client) => clients.upsert(client), remove: (id) => clients.remove(id) },
    enquiries: { list: () => enquiries.load(), save: (e) => enquiries.upsert(e), remove: (id) => enquiries.remove(id) },
    followUps: { list: () => followUps.load(), save: (f) => followUps.upsert(f), remove: (id) => followUps.remove(id) },
    businessSettings: {
      get: async () => (await readJson<Partial<BusinessSettings>>("business-settings")) ?? null,
      save: (value) => writeJson("business-settings", value),
    },
    team: { list: () => team.load() },
    projectEvents: { list: () => projectEvents.load(), save: (event) => projectEvents.upsert(event) },
    reminders: {
      list: () => reminders.load(),
      upsert: async (reminder) => {
        // dedupe_key is unique: an existing reminder with the same key is updated, never duplicated.
        const same = (await reminders.load()).find((r) => r.dedupeKey === reminder.dedupeKey);
        await reminders.upsert(same ? { ...reminder, id: same.id } : reminder);
      },
    },
    audit: {
      list: () => audit.load(),
      append: (entry) => audit.prepend(entry),
    },
    websites: createDemoWebsites(),
    demoViewer: {
      get: async () => (await readJson<string>("demo-viewer")) ?? null,
      set: (memberId) => writeJson("demo-viewer", memberId),
    },
    resetDemo: async () => {
      clearAllJson();
      await clearFiles();
    },
  };
}
