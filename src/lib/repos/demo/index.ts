/**
 * Local demo implementations of every repository. Data lives in this browser only:
 * JSON in localStorage, file bytes in IndexedDB, uploads simulated (see uploads.ts).
 */
import type { Invitation, Rsvp, Wish } from "@/lib/invitation/model";
import type { QueueItem } from "@/lib/upload-queue";
import { sampleActivity, sampleMedia, sampleProfile, sampleProjects, type Activity, type MediaAsset, type Project, type StudioProfile } from "@/lib/workspace-model";

import type { Repositories, Session, WorkspaceSettings } from "../types";
import { sampleCreditEntries, samplePlan, type CreditScenario } from "./billing";
import { clearFiles, keepFile, releaseFile } from "./files";
import { clearAllJson, readJson, writeJson } from "./local-store";
import { simulateSend } from "./uploads";

const DEMO_SESSION: Session = { userId: "demo-studio", name: "Demo studio", email: "demo@dreamshooter.app" };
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
    async upsert(row: T) {
      const rows = await load();
      const index = rows.findIndex((r) => r.id === row.id);
      cache = index === -1 ? [row, ...rows] : rows.map((r) => (r.id === row.id ? row : r));
      await writeJson(key, cache);
    },
    async remove(id: string) {
      cache = (await load()).filter((r) => r.id !== id);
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

  return {
    mode: "demo",
    auth: {
      getSession: async () => DEMO_SESSION,
      signOut: async () => undefined,
    },
    projects: {
      list: () => projects.load(),
      save: (project) => projects.upsert(project),
      remove: (id) => projects.remove(id),
    },
    activity: {
      list: () => activity.load(),
      add: async (entry) => {
        const rows = await activity.load();
        await activity.replace([entry, ...rows.filter((r) => r.id !== entry.id)].slice(0, MAX_ACTIVITY));
      },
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
    resetDemo: async () => {
      clearAllJson();
      await clearFiles();
    },
  };
}
