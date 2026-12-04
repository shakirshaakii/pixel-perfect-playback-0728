/**
 * Repository contracts: the ONLY way the app reads or writes data.
 *
 * Today every repository has a local demo implementation (src/lib/repos/demo/).
 * To connect a real backend, write new implementations of these interfaces and
 * return them from createRepositories() in src/lib/repos/index.ts. Nothing in the
 * UI needs to change.
 */
import type { CreditSummary, Plan } from "@/lib/analytics/model";
import type { Invitation, Rsvp, Wish } from "@/lib/invitation/model";
import type { QueueItem } from "@/lib/upload-queue";
import type { Activity, MediaAsset, Project, StudioProfile } from "@/lib/workspace-model";

/** "demo" shows the Demo mode badge; a real backend reports "live". */
export type BackendMode = "demo" | "live";

export type Session = { userId: string; name: string; email: string };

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
  /** Demo only: which sample credit history to show ("low" triggers the Low balance warning). */
  demoCredits?: { get(): Promise<"healthy" | "low">; set(value: "healthy" | "low"): Promise<void> };
  /** Demo only: wipes everything saved on this device. */
  resetDemo?: () => Promise<void>;
};
