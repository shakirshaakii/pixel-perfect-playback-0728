/**
 * Lovable Cloud implementations of every repository. Rows live in public.studio_records
 * (one row per record, scoped by studio_id with row-level security); files in the private
 * "media" bucket via ./files.ts. Starts empty: demo data is never copied here.
 */
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { teamRoleOf, type TeamMember } from "@/lib/business/model";
import type { QueueItem } from "@/lib/upload-queue";
import { sampleProfile, type StudioProfile } from "@/lib/workspace-model";

import type { Repositories, Session, WorkspaceSettings } from "../types";
import { createCloudWebsites } from "./websites";
import { decodeStored, encodeStored, keepCloudFile, readCloudFile, releaseCloudFile, uploadFinished } from "./files";

type Kind = "projects" | "activity" | "media" | "invitations" | "rsvps" | "wishes" | "clients" | "project-events" | "reminders" | "audit-log" | "profile" | "settings" | "upload-queue" | "enquiries" | "follow-ups" | "business-settings";
const SINGLE = "main";
const MAX_ACTIVITY = 40;
const defaultSettings: WorkspaceSettings = { recentSearches: [], notifyList: [], extraFolders: [], uploadChime: false };

let sessionPromise: Promise<Session | null> | undefined;

export function loadCloudSession(): Promise<Session | null> {
  sessionPromise ??= (async () => {
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    if (!user) return null;
    const { data: member } = await supabase.from("studio_members").select("id, studio_id, display_name, email").eq("user_id", user.id).order("created_at").limit(1).maybeSingle();
    if (!member) return null;
    return { userId: user.id, studioId: member.studio_id, memberId: member.id, name: member.display_name || user.email || "", email: member.email || user.email || "" };
  })();
  return sessionPromise;
}

async function studioId(): Promise<string> {
  const session = await loadCloudSession();
  if (!session) throw new Error("Not signed in");
  return session.studioId;
}

function rows<T extends { id: string }>(kind: Kind) {
  return {
    async list(): Promise<T[]> {
      const sid = await studioId();
      const { data, error } = await supabase.from("studio_records").select("data").eq("studio_id", sid).eq("kind", kind).order("updated_at", { ascending: false });
      if (error) throw error;
      return decodeStored((data ?? []).map((r) => r.data as unknown as T));
    },
    async save(row: T): Promise<void> {
      const sid = await studioId();
      const { error } = await supabase.from("studio_records").upsert({ studio_id: sid, kind, id: row.id, data: encodeStored(row) as unknown as NonNullable<Json>, updated_at: new Date().toISOString() });
      if (error) throw error;
    },
    async insert(row: T): Promise<void> {
      const sid = await studioId();
      const { error } = await supabase.from("studio_records").insert({ studio_id: sid, kind, id: row.id, data: encodeStored(row) as unknown as NonNullable<Json> });
      if (error) throw error;
    },
    async remove(id: string): Promise<void> {
      const sid = await studioId();
      const { error } = await supabase.from("studio_records").delete().eq("studio_id", sid).eq("kind", kind).eq("id", id);
      if (error) throw error;
    },
  };
}

function single<T>(kind: Kind) {
  const store = rows<{ id: string; value: T }>(kind);
  return {
    get: async (): Promise<T | undefined> => (await store.list())[0]?.value,
    save: (value: T) => store.save({ id: SINGLE, value }),
  };
}

/** A new studio's profile: the same fields, all blank, so nothing invented appears. */
function blankProfile(session: Session | null): StudioProfile {
  const base = sampleProfile();
  const blank = Object.fromEntries(Object.entries(base).map(([k, v]) => [k, typeof v === "string" ? "" : Array.isArray(v) ? [] : v])) as unknown as StudioProfile;
  return { ...blank, name: "", photographer: session?.name ?? "", email: session?.email ?? "", primaryColor: base.primaryColor, secondaryColor: base.secondaryColor, fontPreset: base.fontPreset, watermarkPosition: base.watermarkPosition, logoPlacement: base.logoPlacement, language: base.language, timezone: base.timezone, currency: base.currency };
}

export function createCloudRepositories(): Repositories {
  const projects = rows<import("@/lib/workspace-model").Project>("projects");
  const activity = rows<import("@/lib/workspace-model").Activity>("activity");
  const media = rows<import("@/lib/workspace-model").MediaAsset>("media");
  const invitations = rows<import("@/lib/invitation/model").Invitation>("invitations");
  const rsvps = rows<import("@/lib/invitation/model").Rsvp>("rsvps");
  const wishes = rows<import("@/lib/invitation/model").Wish>("wishes");
  const clients = rows<import("@/lib/business/model").Client>("clients");
  const projectEvents = rows<import("@/lib/business/model").ProjectEvent>("project-events");
  const reminders = rows<import("@/lib/business/model").Reminder>("reminders");
  const audit = rows<import("@/lib/business/model").AuditEntry>("audit-log");
  const enquiries = rows<import("@/lib/business/crm").Enquiry>("enquiries");
  const followUps = rows<import("@/lib/business/crm").FollowUp>("follow-ups");
  const businessSettings = single<import("@/lib/business/crm").BusinessSettings>("business-settings");
  const profile = single<StudioProfile>("profile");
  const settings = single<WorkspaceSettings>("settings");
  const queue = single<QueueItem[]>("upload-queue");
  let currentStudio = "";
  void loadCloudSession().then((s) => (currentStudio = s?.studioId ?? ""));

  return {
    mode: "live",
    auth: {
      getSession: loadCloudSession,
      signOut: async () => {
        await supabase.auth.signOut();
      },
    },
    projects,
    activity: {
      list: async () => (await activity.list()).slice(0, MAX_ACTIVITY),
      add: (entry) => activity.save(entry),
    },
    profile: {
      get: async () => (await profile.get()) ?? blankProfile(await loadCloudSession()),
      save: (value) => profile.save(value),
    },
    settings: {
      get: async () => ({ ...defaultSettings, ...(await settings.get()) }),
      save: (value) => settings.save(value),
    },
    files: {
      localUrl: (file, name) => {
        if (!currentStudio) throw new Error("Not signed in");
        return keepCloudFile(currentStudio, file, name);
      },
      release: releaseCloudFile,
      listMedia: () => media.list(),
      saveMedia: (asset) => media.save(asset),
      removeMedia: (id) => media.remove(id),
      read: readCloudFile,
    },
    uploads: {
      listQueue: async () => (await queue.get()) ?? [],
      saveQueue: (items) => queue.save(items),
      // The bytes started uploading when the file was picked; this waits for that transfer.
      send: async (item, opts) => {
        const result = await uploadFinished(item.url);
        if (opts.signal.aborted) return { ok: false, aborted: true };
        if (!result.ok) return { ok: false, error: result.error, retryable: false };
        opts.onProgress(item.size);
        return { ok: true };
      },
    },
    invitations,
    rsvps: { list: async (id) => (await rsvps.list()).filter((r) => r.invitationId === id), save: (r) => rsvps.save(r) },
    wishes: { list: async (id) => (await wishes.list()).filter((w) => w.invitationId === id), save: (w) => wishes.save(w), remove: (id) => wishes.remove(id) },
    // Billing and AI credits come in a later slice: null shows the honest "not connected" states.
    billing: { getPlan: async () => null },
    credits: { getCreditSummary: async () => null },
    clients: { list: () => clients.list(), save: (c) => clients.save(c), remove: (id) => clients.remove(id) },
    enquiries: { list: () => enquiries.list(), save: (e) => enquiries.save(e), remove: (id) => enquiries.remove(id) },
    followUps: { list: () => followUps.list(), save: (f) => followUps.save(f), remove: (id) => followUps.remove(id) },
    businessSettings: { get: async () => (await businessSettings.get()) ?? null, save: (value) => businessSettings.save(value) },
    team: {
      list: async () => {
        const sid = await studioId();
        const { data, error } = await supabase.from("studio_members").select("id, studio_id, display_name, email, role").eq("studio_id", sid).order("created_at");
        if (error) throw error;
        return (data ?? []).map((m): TeamMember => ({ id: m.id, studioId: m.studio_id, name: m.display_name || m.email, role: teamRoleOf(m.role), permissions: [], isSample: false }));
      },
    },
    projectEvents: { list: () => projectEvents.list(), save: (e) => projectEvents.save(e) },
    reminders: {
      list: () => reminders.list(),
      upsert: async (reminder) => {
        const same = (await reminders.list()).find((r) => r.dedupeKey === reminder.dedupeKey);
        await reminders.save(same ? { ...reminder, id: same.id } : reminder);
      },
    },
    audit: { list: () => audit.list(), append: (entry) => audit.insert(entry) },
    websites: createCloudWebsites(),
  };
}
