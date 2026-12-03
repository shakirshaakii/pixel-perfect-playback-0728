import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { StudioIdentityProvider } from "@/components/StudioIdentity";
import { samplePhotos, type AlbumDraft } from "@/lib/album-model";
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
  sampleActivity,
  sampleMedia,
  sampleProfile,
  sampleProjects,
  type Activity,
  type ActivityKind,
  type MediaAsset,
  type MediaCategory,
  type Project,
  type StudioProfile,
} from "@/lib/workspace-model";

/** Simulated transfer speed for the on-device demo upload. */
const DEMO_BYTES_PER_SECOND = 9 * 1024 * 1024;

type Store = {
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
  project: (id: string) => Project | undefined;
  createEvent: (input: { partner1: string; partner2: string; date: string }) => string;
  updateProject: (id: string, change: (project: Project) => Project) => void;
  setWeddingDate: (id: string, date: string) => void;
  duplicate: (id: string) => void;
  archive: (id: string) => void;
  restore: (id: string) => void;
  remove: (id: string) => void;
  saveAlbum: (id: string, draft: AlbumDraft) => void;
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
  const [now, setNow] = useState(() => Date.now());
  const [projects, setProjects] = useState<Project[]>(() => sampleProjects(Date.now()));
  const [activity, setActivity] = useState<Activity[]>(() => sampleActivity(Date.now()));
  const [profile, setProfile] = useState<StudioProfile>(sampleProfile);
  const [media, setMedia] = useState<MediaAsset[]>(() => sampleMedia(Date.now()));
  const [extraFolders, setExtraFolders] = useState<string[]>([]);
  const [queue, setQueue] = useState<Q.QueueItem[]>([]);
  const [online, setOnline] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(() => Date.now());
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [notifyList, setNotifyList] = useState<string[]>([]);
  const saveTimer = useRef<number | undefined>(undefined);
  const verifying = useRef(new Set<string>());
  const finished = useRef(new Set<string>());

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

  const touch = useCallback(() => {
    setSaving(true);
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      setSaving(false);
      setSavedAt(Date.now());
      setNow(Date.now());
    }, 500);
  }, []);

  const log = useCallback((kind: ActivityKind, text: string, projectId?: string) => {
    const entry: Activity = { id: uid("a"), kind, text, at: Date.now() };
    if (projectId) entry.projectId = projectId;
    setActivity((list) => [entry, ...list].slice(0, 40));
  }, []);

  const updateProject = useCallback(
    (id: string, change: (project: Project) => Project) => {
      setProjects((list) => list.map((project) => (project.id === id ? { ...change(project), updatedAt: Date.now() } : project)));
      touch();
    },
    [touch],
  );

  // Upload engine: move bytes while anything is queued or uploading.
  const moving = queue.some((item) => item.status === "queued" || item.status === "uploading");
  useEffect(() => {
    if (!moving || !online) return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const t = performance.now();
      const dt = t - last;
      last = t;
      setQueue((items) => Q.tick(items, dt, { online: true, bytesPerSecond: DEMO_BYTES_PER_SECOND }));
    }, 200);
    return () => window.clearInterval(timer);
  }, [moving, online]);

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
        url: URL.createObjectURL(file),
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
      touch();
      return added;
    };

    return {
      now,
      projects,
      activity,
      profile,
      media,
      extraFolders,
      queue,
      online,
      bytesPerSecond: DEMO_BYTES_PER_SECOND,
      saving,
      savedAt,
      recentSearches,
      notifyList,
      project: (id) => projects.find((project) => project.id === id),
      createEvent: (input) => {
        const id = uid("ev");
        const project = newEventProject(input, id, Date.now());
        setProjects((list) => [project, ...list]);
        log("created", `Event created · ${coupleName(project)}`, id);
        touch();
        return id;
      },
      updateProject,
      setWeddingDate: (id, date) => updateProject(id, (project) => changeWeddingDate(project, date, Date.now())),
      duplicate: (id) => {
        const source = projects.find((project) => project.id === id);
        if (!source) return;
        const copy = duplicateProject(source, uid("ev"), Date.now());
        setProjects((list) => [copy, ...list]);
        touch();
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
        touch();
        toast("Project deleted");
      },
      saveAlbum: (id, draft) => {
        setProjects((list) => list.map((project) => (project.id === id ? { ...project, album: draft, updatedAt: Date.now() } : project)));
        touch();
      },
      markPublished: (id, cover) => {
        const project = projects.find((p) => p.id === id);
        updateProject(id, (p) => ({ ...p, status: "Published", cover: cover || p.cover }));
        log("published", `Album published · ${project ? coupleName(project) : "Event"}`, id);
      },
      updateProfile: (patch) => {
        setProfile((current) => ({ ...current, ...patch }));
        touch();
      },
      addMedia: addFiles,
      renameAsset: (id, name) => {
        setMedia((list) => list.map((a) => (a.id === id ? { ...a, name } : a)));
        touch();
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
        touch();
      },
      deleteAsset: (id) => {
        setMedia((list) => list.filter((a) => a.id !== id));
        touch();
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
          url: URL.createObjectURL(file),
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
          size: 2_200_000 + index * 180_000,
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
  }, [now, projects, activity, profile, media, extraFolders, queue, online, saving, savedAt, recentSearches, notifyList, updateProject, touch, log]);

  const logo = media.find((asset) => asset.id === profile.logoId);
  const identity = useMemo(() => identityFromProfile(profile, logo?.url), [profile, logo?.url]);

  return (
    <StoreContext.Provider value={store}>
      <StudioIdentityProvider value={identity}>{children}</StudioIdentityProvider>
    </StoreContext.Provider>
  );
}

export function useWorkspace(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return store;
}
