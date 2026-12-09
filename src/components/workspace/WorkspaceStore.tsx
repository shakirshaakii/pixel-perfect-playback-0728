import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { StudioIdentityProvider } from "@/components/StudioIdentity";
import { samplePhotos, type AlbumDraft } from "@/lib/album-model";
import type { Invitation } from "@/lib/invitation/model";
import { supportedCodes } from "@/lib/i18n";
import { defaultPreferences, normalizePreferences, type Preferences } from "@/lib/preferences";
import { repos, type BackendMode, type Session, type WorkspaceSettings } from "@/lib/repos";
import * as Q from "@/lib/upload-queue";
import {
  archiveProject,
  changeWeddingDate,
  coupleName,
  duplicateProject,
  identityFromProfile,
  mediaKindOf,
  newEventProject,
  restoreProject,
  sampleProfile,
  type Activity,
  type ActivityKind,
  type MediaAsset,
  type MediaCategory,
  type Project,
  type StudioProfile,
} from "@/lib/workspace-model";

type Store = {
  /** "demo" until a real backend's repositories are plugged in (src/lib/repos/index.ts). */
  mode: BackendMode;
  session: Session | null;
  now: number;
  projects: Project[];
  activity: Activity[];
  profile: StudioProfile;
  media: MediaAsset[];
  extraFolders: string[];
  queue: Q.QueueItem[];
  online: boolean;
  bytesPerSecond: number;
  saving: boolean;
  savedAt: number;
  recentSearches: string[];
  notifyList: string[];
  uploadChime: boolean;
  setUploadChime: (on: boolean) => void;
  preferences: Preferences;
  updatePreferences: (patch: Partial<Preferences>) => void;
  resetDemo: () => Promise<void>;
  project: (id: string) => Project | undefined;
  createEvent: (input: { partner1: string; partner2: string; date: string }) => string;
  updateProject: (id: string, change: (project: Project) => Project) => void;
  setWeddingDate: (id: string, date: string) => void;
  duplicate: (id: string) => void;
  archive: (id: string) => void;
  restore: (id: string) => void;
  remove: (id: string) => void;
  saveAlbum: (id: string, draft: AlbumDraft) => void;
  invitations: Invitation[];
  saveInvitation: (invitation: Invitation) => void;
  removeInvitation: (id: string) => void;
  markPublished: (id: string, cover: string) => void;
  updateProfile: (patch: Partial<StudioProfile>) => void;
  addMedia: (files: File[], category: MediaCategory, folder: string) => MediaAsset[];
  renameAsset: (id: string, name: string) => void;
  replaceAsset: (id: string, file: File) => void;
  moveAsset: (id: string, folder: string) => void;
  deleteAsset: (id: string) => void;
  createFolder: (name: string) => void;
  enqueue: (projectId: string, event: string, files: File[]) => void;
  enqueueSamples: (projectId: string, event: string) => void;
  queueAction: (action: "pause" | "resume" | "cancel" | "retry" | "remove", id?: string) => void;
  moveUpload: (id: string, event: string) => void;
  rememberSearch: (query: string) => void;
  notifyMe: (feature: string) => void;
  log: (kind: ActivityKind, text: string, projectId?: string) => void;
};

const StoreContext = createContext<Store | null>(null);

let sequence = 0;
function uid(prefix: string): string {
  sequence += 1;
  return `${prefix}-${Date.now().toString(36)}-${sequence}`;
}

function verifyFile(item: Q.QueueItem): Promise<{ ok: true; width?: number; height?: number } | { ok: false; error: string }> {
  if (item.type.startsWith("image/")) {
    const img = new Image();
    img.src = item.url;
    return img.decode().then(
      () => ({ ok: true as const, width: img.naturalWidth, height: img.naturalHeight }),
      () => ({ ok: false as const, error: "This file couldn’t be opened as a photo." }),
    );
  }
  if (item.type.startsWith("video/")) {
    return new Promise((resolve) => {
      const video = document.createElement("video");
      const timer = window.setTimeout(() => resolve({ ok: false, error: "This video took too long to check." }), 8000);
      video.preload = "metadata";
      video.onloadedmetadata = () => {
        window.clearTimeout(timer);
        resolve({ ok: true, width: video.videoWidth, height: video.videoHeight });
      };
      video.onerror = () => {
        window.clearTimeout(timer);
        resolve({ ok: false, error: "This video couldn’t be opened." });
      };
      video.src = item.url;
    });
  }
  return Promise.resolve({ ok: false, error: "This file type isn’t supported." });
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [projects, setProjects] = useState<Project[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [profile, setProfile] = useState<StudioProfile>(sampleProfile);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [extraFolders, setExtraFolders] = useState<string[]>([]);
  const [queue, setQueue] = useState<Q.QueueItem[]>([]);
  const [online, setOnline] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(() => Date.now());
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [notifyList, setNotifyList] = useState<string[]>([]);
  const [uploadChime, setUploadChime] = useState(false);
  const [preferences, setPreferences] = useState<Preferences>(defaultPreferences);
  const prefsRef = useRef(preferences);
  prefsRef.current = preferences;
  const [bytesPerSecond, setBytesPerSecond] = useState(0);
  const pending = useRef(0);
  const verifying = useRef(new Set<string>());
  const finished = useRef(new Set<string>());
  const running = useRef(new Map<string, AbortController>());
  const pendingProgress = useRef(new Map<string, number>());
  const [retryTick, setRetryTick] = useState(0);
  const queueRef = useRef<Q.QueueItem[]>([]);
  queueRef.current = queue;

  /** Every repository write goes through here so "Saving… / Saved" reflects real writes. */
  const track = useCallback((write: Promise<void>) => {
    pending.current += 1;
    setSaving(true);
    void write.finally(() => {
      pending.current -= 1;
      if (pending.current > 0) return;
      setSaving(false);
      setSavedAt(Date.now());
      setNow(Date.now());
    });
  }, []);

  // Load everything once from the repositories.
  useEffect(() => {
    let alive = true;
    void Promise.all([
      repos.auth.getSession(),
      repos.projects.list(),
      repos.activity.list(),
      repos.profile.get(),
      repos.files.listMedia(),
      repos.settings.get(),
      repos.uploads.listQueue(),
      repos.invitations.list(),
    ]).then(([sessionValue, projectList, activityList, profileValue, mediaList, settings, savedQueue, invitationList]) => {
      if (!alive) return;
      const restored = Q.restoreAfterReload(savedQueue);
      for (const id of new Set(restored.map((item) => item.projectId))) {
        const s = Q.stats(restored.filter((item) => item.projectId === id));
        if (s.phase === "done" || s.phase === "partial") finished.current.add(`${id}:${s.complete}:${s.failed}`);
      }
      synced.current = { projects: new Map(projectList.map((p) => [p.id, p])), media: new Map(mediaList.map((m) => [m.id, m])), invitations: new Map(invitationList.map((i) => [i.id, i])), profile: profileValue, settings: JSON.stringify(settings) };
      setInvitations(invitationList);
      setSession(sessionValue);
      setProjects(projectList);
      setActivity(activityList);
      setProfile(profileValue);
      setMedia(mediaList);
      setRecentSearches(settings.recentSearches);
      setNotifyList(settings.notifyList);
      setExtraFolders(settings.extraFolders);
      setUploadChime(settings.uploadChime);
      setPreferences(normalizePreferences(settings.preferences, supportedCodes));
      setQueue(restored);
      setSavedAt(Date.now());
      setNow(Date.now());
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  // Save changes back through the repositories: only rows that actually changed are written.
  const synced = useRef<{ projects: Map<string, Project>; media: Map<string, MediaAsset>; invitations: Map<string, Invitation>; profile: StudioProfile | null; settings: string }>({ projects: new Map(), media: new Map(), invitations: new Map(), profile: null, settings: "" });
  useEffect(() => {
    if (!ready) return;
    const before = synced.current.projects;
    const after = new Map(projects.map((p) => [p.id, p]));
    for (const p of projects) if (before.get(p.id) !== p) track(repos.projects.save(p));
    for (const id of before.keys()) if (!after.has(id)) track(repos.projects.remove(id));
    synced.current.projects = after;
  }, [projects, ready, track]);
  useEffect(() => {
    if (!ready) return;
    const before = synced.current.media;
    const after = new Map(media.map((m) => [m.id, m]));
    for (const m of media) if (before.get(m.id) !== m) track(repos.files.saveMedia(m));
    for (const id of before.keys()) if (!after.has(id)) track(repos.files.removeMedia(id));
    synced.current.media = after;
  }, [media, ready, track]);
  useEffect(() => {
    if (!ready) return;
    const before = synced.current.invitations;
    const after = new Map(invitations.map((i) => [i.id, i]));
    for (const i of invitations) if (before.get(i.id) !== i) track(repos.invitations.save(i));
    for (const id of before.keys()) if (!after.has(id)) track(repos.invitations.remove(id));
    synced.current.invitations = after;
  }, [invitations, ready, track]);
  useEffect(() => {
    if (!ready || synced.current.profile === profile) return;
    synced.current.profile = profile;
    track(repos.profile.save(profile));
  }, [profile, ready, track]);
  useEffect(() => {
    if (!ready) return;
    const settings: WorkspaceSettings = { recentSearches, notifyList, extraFolders, uploadChime, preferences };
    const key = JSON.stringify(settings);
    if (synced.current.settings === key) return;
    synced.current.settings = key;
    track(repos.settings.save(settings));
  }, [recentSearches, notifyList, extraFolders, uploadChime, preferences, ready, track]);
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => void repos.uploads.saveQueue(queue), 800);
    return () => window.clearTimeout(timer);
  }, [queue, ready]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    setOnline(navigator.onLine);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);

  const log = useCallback((kind: ActivityKind, text: string, projectId?: string) => {
    const entry: Activity = { id: uid("a"), kind, text, at: Date.now() };
    if (projectId) entry.projectId = projectId;
    setActivity((list) => [entry, ...list].slice(0, 40));
    track(repos.activity.add(entry));
  }, [track]);

  const updateProject = useCallback(
    (id: string, change: (project: Project) => Project) => {
      setProjects((list) => list.map((project) => (project.id === id ? { ...change(project), updatedAt: Date.now() } : project)));
    },
    [],
  );

  // Upload engine: hands queued files to repos.uploads.send(), at most Q.PARALLEL at a time.
  // In demo mode that transport is a simulation (src/lib/repos/demo/uploads.ts).
  useEffect(() => {
    if (!ready) return;
    for (const [id, controller] of running.current) {
      const item = queue.find((entry) => entry.id === id);
      if (!online || !item || item.status !== "uploading") controller.abort();
    }
    const now = Date.now();
    const ids = Q.startable(queue, { online, now });
    const wake = Q.nextRetryAt(queue, now);
    const wakeTimer = wake ? window.setTimeout(() => setRetryTick((t) => t + 1), wake - now + 20) : 0;
    if (!ids.length) return () => window.clearTimeout(wakeTimer);
    setQueue((items) => Q.markUploading(items, ids));
    for (const id of ids) {
      const item = queue.find((entry) => entry.id === id);
      if (!item || running.current.has(id)) continue;
      const controller = new AbortController();
      running.current.set(id, controller);
      void repos.uploads
        .send(item, { offset: item.sent, signal: controller.signal, onProgress: (sent) => void pendingProgress.current.set(id, sent) })
        .then((result) => {
          running.current.delete(id);
          pendingProgress.current.delete(id);
          if (result.ok) setQueue((items) => Q.sent(items, id));
          else if (result.aborted) setQueue((items) => Q.interrupt(items, id));
          else setQueue((items) => Q.fail(items, id, result.error, result.retryable, Date.now()));
        });
    }
    return () => window.clearTimeout(wakeTimer);
  }, [queue, online, ready, retryTick]);

  useEffect(() => {
    const transfers = running.current;
    return () => {
      for (const controller of transfers.values()) controller.abort();
    };
  }, []);

  const moving = queue.some((item) => item.status === "queued" || item.status === "uploading");
  // Progress is buffered and painted about four times a second, so a 1,000-file upload never re-renders on every chunk.
  useEffect(() => {
    if (!moving) return;
    const timer = window.setInterval(() => {
      if (!pendingProgress.current.size) return;
      const batch = new Map(pendingProgress.current);
      pendingProgress.current.clear();
      setQueue((items) => Q.progressMany(items, batch));
    }, Q.PROGRESS_FLUSH_MS);
    return () => window.clearInterval(timer);
  }, [moving]);

  // Leaving the tab mid-upload asks first.
  useEffect(() => {
    if (!moving) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "Uploads are still running";
      return "Uploads are still running";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [moving]);

  // Measured speed: bytes that actually moved in the last half second, smoothed.
  useEffect(() => {
    if (!moving) {
      setBytesPerSecond(0);
      return;
    }
    const total = () => queueRef.current.reduce((sum, item) => sum + item.sent, 0);
    let last = total();
    const timer = window.setInterval(() => {
      const value = total();
      const delta = Math.max(0, value - last);
      last = value;
      const perSecond = delta * 2;
      setBytesPerSecond((prev) => (prev ? Math.round(prev * 0.6 + perSecond * 0.4) : perSecond));
    }, 500);
    return () => window.clearInterval(timer);
  }, [moving]);

  // Verification: only a file that opens correctly counts as uploaded.
  useEffect(() => {
    for (const item of queue) {
      if (item.status !== "verifying" || verifying.current.has(item.id)) continue;
      verifying.current.add(item.id);
      void verifyFile(item).then((result) => {
        verifying.current.delete(item.id);
        setQueue((items) => Q.markVerified(items, item.id, result));
      });
    }
  }, [queue]);

  // Project status follows its uploads; a finished batch logs one activity row.
  useEffect(() => {
    const ids = [...new Set(queue.map((item) => item.projectId))];
    for (const id of ids) {
      const s = Q.stats(queue.filter((item) => item.projectId === id));
      const status = s.phase === "active" || s.phase === "paused" ? "Uploading" : s.phase === "verifying" ? "Processing" : s.phase === "done" || s.phase === "partial" ? "Ready" : null;
      if (!status) continue;
      setProjects((list) =>
        list.map((project) => {
          if (project.id !== id || project.status === status || project.status === "Published" || project.status === "Archived") return project;
          return { ...project, status };
        }),
      );
      const key = `${id}:${s.complete}:${s.failed}`;
      if ((s.phase === "done" || s.phase === "partial") && !finished.current.has(key)) {
        finished.current.add(key);
        const project = projects.find((p) => p.id === id);
        const cover = queue.find((item) => item.projectId === id && item.status === "complete" && item.type.startsWith("image/"));
        if (project && cover && !project.cover) setProjects((list) => list.map((p) => (p.id === id ? { ...p, cover: cover.url } : p)));
        log("upload", `Upload completed · ${project ? coupleName(project) : "Event"} · ${s.complete} file${s.complete === 1 ? "" : "s"}`, id);
        if (prefsRef.current.notifications.uploadComplete) toast.success(`Upload complete · ${s.complete} file${s.complete === 1 ? "" : "s"}`);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queue]);

  const store = useMemo<Store>(() => {
    const addFiles = (files: File[], category: MediaCategory, folder: string): MediaAsset[] => {
      const t = Date.now();
      const added: MediaAsset[] = files.map((file) => ({
        id: uid("m"),
        name: file.name,
        category,
        folder,
        url: repos.files.localUrl(file, file.name),
        kind: mediaKindOf(file.type),
        size: file.size,
        createdAt: t,
        status: mediaKindOf(file.type) === "document" ? "ready" : "processing",
        isSample: false,
      }));
      setMedia((list) => [...added, ...list]);
      for (const asset of added) {
        if (asset.kind === "document") continue;
        const probe: Q.QueueItem = { id: asset.id, projectId: "", event: "", name: asset.name, size: asset.size, type: asset.kind === "image" ? "image/*" : "video/*", url: asset.url, isSample: false, status: "verifying", sent: 0, attempts: 0 };
        void verifyFile(probe).then((result) =>
          setMedia((list) =>
            list.map((a) => {
              if (a.id !== asset.id) return a;
              if (!result.ok) return { ...a, status: "failed" as const };
              const next: MediaAsset = { ...a, status: "ready" };
              if (result.width) next.width = result.width;
              if (result.height) next.height = result.height;
              return next;
            }),
          ),
        );
      }
      return added;
    };

    return {
      mode: repos.mode,
      session,
      now,
      projects,
      activity,
      profile,
      media,
      extraFolders,
      queue,
      online,
      bytesPerSecond,
      saving,
      savedAt,
      recentSearches,
      notifyList,
      uploadChime,
      setUploadChime,
      preferences,
      updatePreferences: (patch) => setPreferences((p) => ({ ...p, ...patch })),
      resetDemo: async () => {
        for (const controller of running.current.values()) controller.abort();
        await repos.resetDemo?.();
        window.location.reload();
      },
      project: (id) => projects.find((project) => project.id === id),
      createEvent: (input) => {
        const id = uid("ev");
        const logoUrl = media.find((asset) => asset.id === profile.logoId)?.url;
        // Prefill from My Studio Profile once; later profile edits reach drafts only via "Apply updated studio profile".
        const project = { ...newEventProject(input, id, Date.now()), studio: identityFromProfile(profile, logoUrl) };
        setProjects((list) => [project, ...list]);
        log("created", `Event created · ${coupleName(project)}`, id);
        return id;
      },
      updateProject,
      setWeddingDate: (id, date) => updateProject(id, (project) => changeWeddingDate(project, date, Date.now())),
      duplicate: (id) => {
        const source = projects.find((project) => project.id === id);
        if (!source) return;
        const copy = duplicateProject(source, uid("ev"), Date.now());
        setProjects((list) => [copy, ...list]);
        toast.success(`Duplicated ${coupleName(source)}`);
      },
      archive: (id) => {
        updateProject(id, (project) => archiveProject(project, Date.now()));
        toast("Moved to Archived", { action: { label: "Undo", onClick: () => updateProject(id, (project) => restoreProject(project, Date.now())) } });
      },
      restore: (id) => {
        updateProject(id, (project) => restoreProject(project, Date.now()));
        toast.success("Restored");
      },
      remove: (id) => {
        setProjects((list) => list.filter((project) => project.id !== id));
        setQueue((items) => items.filter((item) => item.projectId !== id));
        setInvitations((list) => list.filter((invitation) => invitation.projectId !== id));
        toast("Project deleted");
      },
      saveAlbum: (id, draft) => {
        setProjects((list) => list.map((project) => (project.id === id ? { ...project, album: draft, updatedAt: Date.now() } : project)));
      },
      invitations,
      saveInvitation: (invitation) => {
        setInvitations((list) => {
          const stamped = { ...invitation, updatedAt: Date.now() };
          return list.some((i) => i.id === invitation.id) ? list.map((i) => (i.id === invitation.id ? stamped : i)) : [stamped, ...list];
        });
      },
      removeInvitation: (id) => setInvitations((list) => list.filter((i) => i.id !== id)),
      markPublished: (id, cover) => {
        const project = projects.find((p) => p.id === id);
        updateProject(id, (p) => ({ ...p, status: "Published", cover: cover || p.cover }));
        log("published", `Album published · ${project ? coupleName(project) : "Event"}`, id);
      },
      updateProfile: (patch) => {
        setProfile((current) => ({ ...current, ...patch }));
      },
      addMedia: addFiles,
      renameAsset: (id, name) => {
        setMedia((list) => list.map((a) => (a.id === id ? { ...a, name } : a)));
      },
      replaceAsset: (id, file) => {
        const [fresh] = addFiles([file], "Other", "");
        if (!fresh) return;
        setMedia((list) => {
          const old = list.find((a) => a.id === id);
          return list.filter((a) => a.id !== fresh.id).map((a) => (a.id === id ? { ...fresh, id, category: old?.category ?? fresh.category, folder: old?.folder ?? "", name: file.name } : a));
        });
      },
      moveAsset: (id, folder) => {
        setMedia((list) => list.map((a) => (a.id === id ? { ...a, folder } : a)));
      },
      deleteAsset: (id) => {
        setMedia((list) => list.filter((a) => a.id !== id));
      },
      createFolder: (name) => setExtraFolders((list) => (list.includes(name) ? list : [...list, name])),
      enqueue: (projectId, event, files) => {
        const items: Q.QueueItem[] = files.map((file) => ({
          id: uid("q"),
          projectId,
          event,
          name: file.name,
          size: Math.max(1, file.size),
          type: file.type,
          url: repos.files.localUrl(file, file.name),
          isSample: false,
          status: "queued",
          sent: 0,
          attempts: 0,
        }));
        setQueue((list) => [...list, ...items]);
      },
      enqueueSamples: (projectId, event) => {
        const items: Q.QueueItem[] = samplePhotos.map((photo, index) => ({
          id: uid("q"),
          projectId,
          event,
          name: photo.name,
          // Sized like full-resolution camera JPEGs so the simulated transfer is visible.
          size: 14_000_000 + index * 2_600_000,
          type: "image/jpeg",
          url: photo.url,
          isSample: true,
          status: "queued",
          sent: 0,
          attempts: 0,
        }));
        setQueue((list) => [...list, ...items]);
      },
      queueAction: (action, id) => {
        setQueue((items) => {
          if (action === "pause") return Q.pause(items, id);
          if (action === "resume") return Q.resume(items, id);
          if (action === "cancel") return Q.cancel(items, id);
          if (action === "retry") return Q.retry(items, id);
          if (!id) return items.filter((item) => item.status !== "complete" && item.status !== "cancelled");
          return Q.remove(items, id);
        });
      },
      moveUpload: (id, event) => setQueue((items) => Q.moveToEvent(items, id, event)),
      rememberSearch: (query) => setRecentSearches((list) => [query, ...list.filter((q) => q !== query)].slice(0, 5)),
      notifyMe: (feature) => {
        setNotifyList((list) => (list.includes(feature) ? list : [...list, feature]));
        toast.success(`Noted. ${feature} will appear here first when it’s ready.`);
      },
      log,
    };
  }, [session, now, projects, activity, profile, media, invitations, extraFolders, queue, online, bytesPerSecond, saving, savedAt, recentSearches, notifyList, uploadChime, preferences, updateProject, log]);

  const logo = media.find((asset) => asset.id === profile.logoId);
  const identity = useMemo(() => identityFromProfile(profile, logo?.url), [profile, logo?.url]);

  return (
    <StoreContext.Provider value={store}>
      <StudioIdentityProvider value={identity}>{ready ? children : <WorkspaceLoading />}</StudioIdentityProvider>
    </StoreContext.Provider>
  );
}

/** Shown for a moment while saved data is read back in. */
function WorkspaceLoading() {
  return (
    <div className="ds-page grid min-h-screen place-items-center" role="status" aria-live="polite">
      <span className="flex items-center gap-2 text-sm text-text-secondary">
        <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-primary motion-reduce:animate-none" />
        Opening your workspace…
      </span>
    </div>
  );
}

export function useWorkspace(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return store;
}
