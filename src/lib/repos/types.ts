/**
 * Repository contracts: the ONLY way the app reads or writes data.
 *
 * Today every repository has a local demo implementation (src/lib/repos/demo/).
 * To connect a real backend, write new implementations of these interfaces and
 * return them from createRepositories() in src/lib/repos/index.ts. Nothing in the
 * UI needs to change.
 */
import type { CreditSummary, Plan } from "@/lib/analytics/model";
import type { BusinessSettings, Enquiry, FollowUp } from "@/lib/business/crm";
import type { AuditEntry, Client, ProjectEvent, Reminder, TeamMember } from "@/lib/business/model";
import type { Invitation, Rsvp, Wish } from "@/lib/invitation/model";
import type { Preferences } from "@/lib/preferences";
import type { WebsiteConfig } from "@/lib/site/config";
import type { Website } from "@/lib/site/websites";
import type { QueueItem } from "@/lib/upload-queue";
import type { Activity, MediaAsset, Project, StudioProfile } from "@/lib/workspace-model";

/** "demo" shows the Demo mode badge; a real backend reports "live". */
export type BackendMode = "demo" | "live";

/** studioId scopes every Business record; a real backend enforces it with row-level security. */
export type Session = { userId: string; studioId: string; memberId: string; name: string; email: string };

export interface AuthRepo {
  getSession(): Promise<Session | null>;
  signOut(): Promise<void>;
}

/** One record per event; project.album is the Gallery Builder's AlbumDraft. */
export interface ProjectsRepo {
  list(): Promise<Project[]>;
  save(project: Project): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface ActivityRepo {
  list(): Promise<Activity[]>;
  add(entry: Activity): Promise<void>;
}

export interface ProfileRepo {
  get(): Promise<StudioProfile>;
  save(profile: StudioProfile): Promise<void>;
}

export type WorkspaceSettings = {
  recentSearches: string[];
  notifyList: string[];
  extraFolders: string[];
  uploadChime: boolean;
  /** Theme, interface language and notification choices (Settings). */
  preferences?: Partial<Preferences>;
};

export interface SettingsRepo {
  get(): Promise<WorkspaceSettings>;
  save(settings: WorkspaceSettings): Promise<void>;
}

/** File bytes and the Media Library. */
export interface FilesRepo {
  /** A URL the browser can show right away for a picked or recorded file. */
  localUrl(file: Blob, name: string): string;
  /** The app no longer needs this file. */
  release(url: string): void;
  listMedia(): Promise<MediaAsset[]>;
  saveMedia(asset: MediaAsset): Promise<void>;
  removeMedia(id: string): Promise<void>;
  /** The stored bytes (the original when one is stored) for a file URL. Throws when unavailable. */
  read(url: string, signal: AbortSignal): Promise<Blob>;
}

/** Invitations (Website, Card, Video) for a project. Several per format are allowed. */
export interface InvitationRepo {
  list(): Promise<Invitation[]>;
  save(invitation: Invitation): Promise<void>;
  remove(id: string): Promise<void>;
}

/** Guest RSVPs for a published invitation website. */
export interface RsvpRepo {
  list(invitationId: string): Promise<Rsvp[]>;
  save(rsvp: Rsvp): Promise<void>;
}

/** Guest wishes, with moderation status. */
export interface WishesRepo {
  list(invitationId: string): Promise<Wish[]>;
  save(wish: Wish): Promise<void>;
  remove(id: string): Promise<void>;
}

export type SendResult =
  | { ok: true }
  | { ok: false; aborted: true }
  | { ok: false; aborted?: false; error: string; retryable: boolean };

export interface UploadsRepo {
  /** Saved queue so uploads can be resumed after a reload. */
  listQueue(): Promise<QueueItem[]>;
  saveQueue(items: QueueItem[]): Promise<void>;
  /**
   * Sends item bytes from `offset` to the end. Reports progress as total bytes sent.
   * Aborting the signal (pause, cancel, offline) resolves with { aborted: true }.
   */
  send(item: QueueItem, opts: { offset: number; signal: AbortSignal; onProgress: (sent: number) => void }): Promise<SendResult>;
}

/** The studio's subscription. Returns null while no billing system is connected. */
export interface BillingRepo {
  getPlan(): Promise<Plan | null>;
}

/** The studio's AI credit ledger. Returns null while credit tracking isn't connected. */
export interface CreditsRepo {
  getCreditSummary(): Promise<CreditSummary | null>;
}

/** Business clients. One record per person/couple; projects point at it with clientId. */
export interface ClientsRepo {
  list(): Promise<Client[]>;
  save(client: Client): Promise<void>;
  remove(id: string): Promise<void>;
}

/** Enquiries: one per request from a client; a returning client gets a new one on the same client. */
export interface EnquiriesRepo {
  list(): Promise<Enquiry[]>;
  save(enquiry: Enquiry): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface FollowUpsRepo {
  list(): Promise<FollowUp[]>;
  save(followUp: FollowUp): Promise<void>;
  remove(id: string): Promise<void>;
}

/** Settings → Business (tax, invoice prefix, UPI, financial year, attention thresholds). Owners/managers only. */
export interface BusinessSettingsRepo {
  get(): Promise<Partial<BusinessSettings> | null>;
  save(settings: BusinessSettings): Promise<void>;
}

/** Studio team and roles (Owner/Admin see everything; Member only assigned work). */
export interface TeamRepo {
  list(): Promise<TeamMember[]>;
}

/** project_events: booking status, team and notes for each project function (shoot day). */
export interface ProjectEventsRepo {
  list(): Promise<ProjectEvent[]>;
  save(event: ProjectEvent): Promise<void>;
}

/** In-app reminders. upsert() keys on dedupeKey, so the same reminder is never created twice. */
export interface RemindersRepo {
  list(): Promise<Reminder[]>;
  upsert(reminder: Reminder): Promise<void>;
}

/** Append-only audit log: there is no update or delete. */
export interface AuditRepo {
  list(): Promise<AuditEntry[]>;
  append(entry: AuditEntry): Promise<void>;
}

export type NewWebsite = Pick<Website, "name" | "templateId" | "category" | "config">;
export type WebsitePatch = Partial<{ name: string; config: WebsiteConfig; customAccent: string | null }>;

/** The photographer's own studio websites. Only the owner can read or change them. */
export interface WebsitesRepo {
  list(): Promise<Website[]>;
  /** null when it doesn't exist or belongs to someone else. */
  get(id: string): Promise<Website | null>;
  create(input: NewWebsite): Promise<Website>;
  /** Saves changes and returns the stored website with its new edit time. */
  update(id: string, patch: WebsitePatch): Promise<Website>;
  remove(id: string): Promise<void>;
}

export type Repositories = {
  mode: BackendMode;
  auth: AuthRepo;
  projects: ProjectsRepo;
  activity: ActivityRepo;
  profile: ProfileRepo;
  settings: SettingsRepo;
  files: FilesRepo;
  uploads: UploadsRepo;
  invitations: InvitationRepo;
  rsvps: RsvpRepo;
  wishes: WishesRepo;
  billing: BillingRepo;
  credits: CreditsRepo;
  clients: ClientsRepo;
  enquiries: EnquiriesRepo;
  followUps: FollowUpsRepo;
  businessSettings: BusinessSettingsRepo;
  team: TeamRepo;
  projectEvents: ProjectEventsRepo;
  reminders: RemindersRepo;
  audit: AuditRepo;
  websites: WebsitesRepo;
  /** Demo only: look at Business as another team member, to check what a restricted member sees. */
  demoViewer?: { get(): Promise<string | null>; set(memberId: string | null): Promise<void> };
  /** Demo only: which sample credit history to show ("low" triggers the Low balance warning). */
  demoCredits?: { get(): Promise<"healthy" | "low">; set(value: "healthy" | "low"): Promise<void> };
  /** Demo only: wipes everything saved on this device. */
  resetDemo?: () => Promise<void>;
};
