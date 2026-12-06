/** Main workspace model: projects (one shared record per event), activity, studio profile, media and search. Pure functions only. */
import ceremonyCover from "@/assets/dreamshooter-cover-ceremony.jpg.asset.json";
import gardenCover from "@/assets/dreamshooter-cover-garden.jpg.asset.json";
import receptionCover from "@/assets/dreamshooter-cover-reception.jpg.asset.json";
import { emptyDraft, type AlbumDraft, type StudioIdentity, type Upload } from "@/lib/album-model";
import type { SharedInviteDetails } from "@/lib/invitation/model";

export const projectStatuses = ["Draft", "Uploading", "Processing", "Ready", "Published", "Archived"] as const;
export type ProjectStatus = (typeof projectStatuses)[number];

export const projectCategories = ["Wedding", "Engagement", "Pre-wedding", "Reception"] as const;
export type ProjectCategory = (typeof projectCategories)[number];

export type WeddingFunction = {
  id: string;
  name: string;
  date: string;
  time: string;
  venue: string;
  endTime?: string;
  mapLink?: string;
  description?: string;
  dressCode?: string;
  /** Hidden from invitations, still saved. */
  hidden?: boolean;
};

export type WeddingDetails = {
  familyA: string;
  familyB: string;
  venue: string;
  mapLink: string;
  contacts: string;
  functions: WeddingFunction[];
  couplePhotoIds: string[];
  /** Optional details only invitations ask for (surnames, times, address, parents…). */
  invite?: SharedInviteDetails;
};

export type UploadPlan = { mode: "single" | "multiple"; events: string[] };

export type Project = {
  id: string;
  partner1: string;
  partner2: string;
  date: string;
  cover: string;
  category: ProjectCategory;
  status: ProjectStatus;
  /** Status to return to when an archived project is restored. */
  archivedFrom?: ProjectStatus;
  tags: string[];
  createdAt: number;
  updatedAt: number;
  details: WeddingDetails;
  upload: UploadPlan;
  album: AlbumDraft | null;
  isSample: boolean;
  /** The Business client this event belongs to (one client, many projects). */
  clientId?: string;
  /** What was agreed at booking time. Money in integer minor units; not a payment record. */
  booking?: BookingTerms;
  /** Studio identity this project's drafts use, copied from My Studio Profile at creation. Never written back to the profile. */
  studio?: StudioIdentity;
};

export type BookingTerms = { packageName: string; agreedPriceMinor: number | null; advanceMinor: number | null };

export type ActivityKind = "upload" | "published" | "invitation" | "integration" | "created" | "edited";
export type Activity = { id: string; kind: ActivityKind; text: string; at: number; projectId?: string };

export type StudioProfile = {
  name: string;
  photographer: string;
  logoId: string | null;
  altLogoIds: string[];
  description: string;
  phone: string;
  email: string;
  address: string;
  website: string;
  instagram: string;
  otherSocials: string;
  portfolio: string;
  primaryColor: string;
  secondaryColor: string;
  fontPreset: FontPresetId;
  watermarkSize: number;
  watermarkPosition: WatermarkPosition;
  logoPlacement: "top" | "bottom" | "hidden";
  language: string;
  welcomeMessage: string;
  closingMessage: string;
  invitationSignature: string;
  photographerIntro: string;
  contactInfo: string;
  /** WhatsApp number saved as a contact only; not a WhatsApp Business connection. */
  whatsapp: string;
  /** Media Library watermark image. */
  watermarkId: string | null;
  /** IANA timezone; times are stored in UTC and shown in this zone. */
  timezone: string;
  /** ISO currency for every money amount (stored as integer minor units). */
  currency: string;
};

export type FontPresetId = "classic" | "modern" | "editorial";
export const fontPresets: { id: FontPresetId; name: string; display: string; body: string }[] = [
  { id: "classic", name: "Classic", display: '"Cormorant Garamond", Georgia, serif', body: "Inter, sans-serif" },
  { id: "modern", name: "Modern", display: "Inter, sans-serif", body: "Inter, sans-serif" },
  { id: "editorial", name: "Editorial", display: 'Georgia, "Times New Roman", serif', body: "Inter, sans-serif" },
];
export type WatermarkPosition = "bottom-right" | "bottom-left" | "bottom-center" | "center";
export const watermarkPositions: { id: WatermarkPosition; name: string }[] = [
  { id: "bottom-right", name: "Bottom right" },
  { id: "bottom-left", name: "Bottom left" },
  { id: "bottom-center", name: "Bottom centre" },
  { id: "center", name: "Centre" },
];
export const languages = ["English", "Malayalam", "Hindi", "Tamil", "Arabic"];
export const studioTimezones = ["Asia/Kolkata", "Asia/Dubai", "Asia/Riyadh", "Asia/Qatar", "Asia/Kuwait", "Asia/Muscat", "Asia/Singapore", "Europe/London", "America/New_York", "Australia/Sydney"];
export const studioCurrencies = ["INR", "AED", "SAR", "QAR", "KWD", "OMR", "BHD", "SGD", "GBP", "USD", "EUR"];

export const mediaCategories = ["Studio Logos", "Watermarks", "Wedding Photos", "Videos", "Portfolio", "Invitation Assets", "Documents", "Other"] as const;
export type MediaCategory = (typeof mediaCategories)[number];
export type MediaKind = "image" | "video" | "document";
export type MediaAsset = {
  id: string;
  name: string;
  category: MediaCategory;
  folder: string;
  url: string;
  kind: MediaKind;
  size: number;
  width?: number;
  height?: number;
  createdAt: number;
  status: "processing" | "ready" | "failed";
  isSample: boolean;
};

export const emptyDetails: WeddingDetails = { familyA: "", familyB: "", venue: "", mapLink: "", contacts: "", functions: [], couplePhotoIds: [] };

export function coupleName(project: Pick<Project, "partner1" | "partner2">): string {
  const names = [project.partner1.trim(), project.partner2.trim()].filter(Boolean);
  return names.join(" & ") || "Untitled couple";
}

export function initialsOf(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word.charAt(0).toUpperCase()).join("") || "DS";
}

/** Profile → the identity albums and experiences render. */
export function identityFromProfile(profile: StudioProfile, logoUrl?: string): StudioIdentity {
  const identity: StudioIdentity = {
    name: profile.name.trim() || "Your studio",
    initials: initialsOf(profile.name),
    verified: true,
    instagram: profile.instagram,
    website: profile.website,
    phone: profile.phone,
    email: profile.email,
  };
  if (logoUrl) identity.logoUrl = logoUrl;
  return identity;
}

export function greeting(hour: number): string {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  return "Good evening";
}

export function relativeTime(at: number, now: number): string {
  const seconds = Math.max(0, Math.round((now - at) / 1000));
  if (seconds < 45) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  const months = Math.round(days / 30);
  if (months < 12) return `${months} month${months === 1 ? "" : "s"} ago`;
  const years = Math.round(months / 12);
  return `${years} year${years === 1 ? "" : "s"} ago`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value >= 100 ? Math.round(value) : value.toFixed(1)} ${units[unit] ?? "TB"}`;
}

export function formatShortDate(date: string): string {
  if (!date) return "Date to be set";
  const parsed = new Date(`${date}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return "Date to be set";
  return new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(parsed);
}

// ---------- Library: filter, sort, recent ----------

export type ProjectSort = "edited" | "created" | "az";
export type ProjectFilter = { q: string; category: string; status: string; tag: string };

export function filterProjects(projects: Project[], filter: ProjectFilter): Project[] {
  const q = filter.q.trim().toLocaleLowerCase();
  return projects.filter((project) => {
    if (filter.status) {
      if (project.status !== filter.status) return false;
    } else if (project.status === "Archived") {
      return false;
    }
    if (filter.category && project.category !== filter.category) return false;
    if (filter.tag && !project.tags.includes(filter.tag)) return false;
    if (!q) return true;
    const haystack = [coupleName(project), project.category, ...project.tags, project.details.venue, ...project.details.functions.map((f) => f.name)].join(" ").toLocaleLowerCase();
    return haystack.includes(q);
  });
}

export function sortProjects(projects: Project[], sort: ProjectSort): Project[] {
  const list = [...projects];
  if (sort === "az") return list.sort((a, b) => coupleName(a).localeCompare(coupleName(b)));
  if (sort === "created") return list.sort((a, b) => b.createdAt - a.createdAt);
  return list.sort((a, b) => b.updatedAt - a.updatedAt);
}

export function recentWorks(projects: Project[], limit = 4): Project[] {
  return sortProjects(projects.filter((project) => project.status !== "Archived"), "edited").slice(0, limit);
}

export function allTags(projects: Project[]): string[] {
  return [...new Set(projects.flatMap((project) => project.tags))].sort((a, b) => a.localeCompare(b));
}

export function archiveProject(project: Project, now: number): Project {
  if (project.status === "Archived") return project;
  return { ...project, status: "Archived", archivedFrom: project.status, updatedAt: now };
}

export function restoreProject(project: Project, now: number): Project {
  if (project.status !== "Archived") return project;
  const { archivedFrom, ...rest } = project;
  return { ...rest, status: archivedFrom ?? "Draft", updatedAt: now };
}

/** A copy starts as a Draft: never published, no published versions. */
export function duplicateProject(project: Project, id: string, now: number): Project {
  const album = project.album ? { ...project.album, experienceVersions: [] } : null;
  const { archivedFrom, ...base } = project;
  void archivedFrom;
  return {
    ...base,
    id,
    partner2: `${project.partner2} (copy)`,
    tags: [...project.tags],
    details: { ...project.details, functions: project.details.functions.map((f) => ({ ...f })) },
    status: project.status === "Published" || project.status === "Archived" ? (album?.uploads.length ? "Ready" : "Draft") : project.status,
    createdAt: now,
    updatedAt: now,
    album,
    isSample: false,
  };
}

/** Changing the wedding date updates linked products' dates but never their designs. */
export function changeWeddingDate(project: Project, date: string, now: number): Project {
  const album = project.album ? { ...project.album, date } : null;
  return { ...project, date, album, updatedAt: now };
}

export function newEventProject(input: { partner1: string; partner2: string; date: string }, id: string, now: number): Project {
  return {
    id,
    partner1: input.partner1.trim(),
    partner2: input.partner2.trim(),
    date: input.date,
    cover: "",
    category: "Wedding",
    status: "Draft",
    tags: [],
    createdAt: now,
    updatedAt: now,
    details: { ...emptyDetails, functions: [] },
    upload: { mode: "single", events: ["Wedding"] },
    album: null,
    isSample: false,
  };
}

export function canCreateEvent(input: { partner1: string; partner2: string }): boolean {
  return input.partner1.trim().length > 0 && input.partner2.trim().length > 0;
}

// ---------- Global search ----------

export type SearchGroup = "Couples" | "Albums" | "Events" | "Files";
export type SearchHit = { id: string; group: SearchGroup; title: string; subtitle: string; projectId?: string; assetId?: string };

/** One matching rule for the ⌘K search and the Project Library: every word must appear. */
export function matchesQuery(query: string, fields: (string | null | undefined)[]): boolean {
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = fields.filter(Boolean).join(" ").toLocaleLowerCase();
  return words.every((w) => hay.includes(w));
}

/** What a project is found by: couple, album name, venue (when saved), event names and venues, tags. */
export function projectSearchFields(p: Project): string[] {
  return [coupleName(p), p.partner1, p.partner2, p.album?.title ?? "", p.details.venue, p.category, ...p.tags, ...p.details.functions.flatMap((f) => [f.name, f.venue])];
}

export type SearchFile = { id: string; name: string; projectId: string };

export function searchWorkspace(query: string, projects: Project[], media: MediaAsset[], limit = 6, projectFileList: SearchFile[] = []): SearchHit[] {
  if (!query.trim()) return [];
  const has = (...fields: (string | undefined)[]) => matchesQuery(query, fields);
  const byId = new Map(projects.map((p) => [p.id, p]));
  const couples: SearchHit[] = projects
    .filter((p) => has(coupleName(p), p.details.venue, p.category, ...p.tags))
    .slice(0, limit)
    .map((p) => ({ id: `p-${p.id}`, group: "Couples", title: coupleName(p), subtitle: [p.category, p.status, p.details.venue].filter(Boolean).join(" · "), projectId: p.id }));
  const albums: SearchHit[] = projects
    .filter((p) => p.album?.title && has(p.album.title))
    .slice(0, limit)
    .map((p) => ({ id: `a-${p.id}`, group: "Albums", title: p.album?.title ?? "", subtitle: coupleName(p), projectId: p.id }));
  const events: SearchHit[] = projects
    .flatMap((p) => p.details.functions.filter((f) => has(f.name, f.venue, coupleName(p))).map((f) => ({ p, f })))
    .slice(0, limit)
    .map(({ p, f }) => ({ id: `e-${p.id}-${f.id}`, group: "Events", title: f.name, subtitle: [coupleName(p), f.venue].filter(Boolean).join(" · "), projectId: p.id }));
  const projectHits: SearchHit[] = projectFileList
    .filter((f) => has(f.name))
    .map((f) => ({ id: `pf-${f.id}`, group: "Files" as const, title: f.name, subtitle: byId.get(f.projectId) ? coupleName(byId.get(f.projectId) as Project) : "Project file", projectId: f.projectId }));
  const mediaHits: SearchHit[] = media
    .filter((a) => has(a.name, a.category, a.folder))
    .map((a) => ({ id: `f-${a.id}`, group: "Files", title: a.name, subtitle: a.category, assetId: a.id }));
  return [...couples, ...albums, ...events, ...[...mediaHits, ...projectHits].slice(0, limit)];
}

export function rememberSearch(recent: string[], query: string, max = 5): string[] {
  const q = query.trim();
  if (!q) return recent;
  return [q, ...recent.filter((entry) => entry.toLocaleLowerCase() !== q.toLocaleLowerCase())].slice(0, max);
}

// ---------- Media ----------

export function filterMedia(assets: MediaAsset[], f: { category: string; q: string; kind: string; days: number; folder: string }, now: number): MediaAsset[] {
  const q = f.q.trim().toLocaleLowerCase();
  return assets
    .filter((a) => (!f.category || a.category === f.category) && (!f.kind || a.kind === f.kind) && (!f.folder || a.folder === f.folder))
    .filter((a) => !f.days || now - a.createdAt <= f.days * 86_400_000)
    .filter((a) => !q || a.name.toLocaleLowerCase().includes(q))
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function mediaKindOf(type: string): MediaKind {
  if (type.startsWith("image/")) return "image";
  if (type.startsWith("video/")) return "video";
  return "document";
}

// ---------- Demo data ----------

const HOUR = 3_600_000;

function monogramSvg(text: string, fg: string, bg: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="${bg}"/><circle cx="200" cy="200" r="150" fill="none" stroke="${fg}" stroke-width="3"/><text x="200" y="228" font-family="Georgia, serif" font-size="96" text-anchor="middle" fill="${fg}" letter-spacing="8">${text}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const sampleCovers = { ceremony: ceremonyCover.url, garden: gardenCover.url, reception: receptionCover.url };

export function sampleProfile(): StudioProfile {
  return {
    name: "Lumen Studio",
    photographer: "Arjun Menon",
    logoId: "m-logo",
    altLogoIds: [],
    description: "Quiet, honest wedding photography across Kerala and beyond.",
    phone: "+91 98470 12345",
    email: "hello@lumenstudio.in",
    address: "MG Road, Kochi, Kerala",
    website: "lumenstudio.in",
    instagram: "@lumen.studio",
    otherSocials: "",
    portfolio: "lumenstudio.in/work",
    primaryColor: "#D9B26F",
    secondaryColor: "#292722",
    fontPreset: "classic",
    watermarkSize: 24,
    watermarkPosition: "bottom-right",
    logoPlacement: "bottom",
    language: "English",
    welcomeMessage: "Welcome to our wedding memories.",
    closingMessage: "Thank you for being part of our story.",
    invitationSignature: "With love, the families",
    photographerIntro: "Photographed with care by Lumen Studio.",
    contactInfo: "hello@lumenstudio.in · +91 98470 12345",
    whatsapp: "",
    watermarkId: "m-wm",
    timezone: "Asia/Kolkata",
    currency: "INR",
  };
}

export function sampleMedia(now: number): MediaAsset[] {
  return [
    { id: "m-logo", name: "Lumen monogram.svg", category: "Studio Logos", folder: "", url: monogramSvg("LS", "#8A6D3B", "#FFFFFF"), kind: "image", size: 1_240, width: 400, height: 400, createdAt: now - 40 * 24 * HOUR, status: "ready", isSample: true },
    { id: "m-logo-dark", name: "Lumen monogram dark.svg", category: "Studio Logos", folder: "", url: monogramSvg("LS", "#F4EDDF", "#292722"), kind: "image", size: 1_250, width: 400, height: 400, createdAt: now - 40 * 24 * HOUR, status: "ready", isSample: true },
    { id: "m-wm", name: "Signature watermark.svg", category: "Watermarks", folder: "", url: monogramSvg("Lumen", "#FFFFFF", "#292722"), kind: "image", size: 1_300, width: 400, height: 400, createdAt: now - 30 * 24 * HOUR, status: "ready", isSample: true },
    { id: "m-ceremony", name: "Ceremony.jpg", category: "Wedding Photos", folder: "Aisha & Rahul", url: ceremonyCover.url, kind: "image", size: 2_480_000, width: 1600, height: 1067, createdAt: now - 20 * 24 * HOUR, status: "ready", isSample: true },
    { id: "m-garden", name: "Garden.jpg", category: "Portfolio", folder: "Best of 2026", url: gardenCover.url, kind: "image", size: 2_160_000, width: 1600, height: 1067, createdAt: now - 6 * 24 * HOUR, status: "ready", isSample: true },
    { id: "m-reception", name: "Reception.jpg", category: "Wedding Photos", folder: "Hana & Zain", url: receptionCover.url, kind: "image", size: 2_310_000, width: 1600, height: 1067, createdAt: now - 3 * HOUR, status: "ready", isSample: true },
  ];
}

/** A labelled sample album whose photos reuse the three bundled sample images. */
function sampleAlbum(title: string, date: string, events: string[], count: number): AlbumDraft {
  const pics = [ceremonyCover.url, gardenCover.url, receptionCover.url];
  return {
    ...emptyDraft, title, date,
    eventMode: events.length ? "Multiple events" : "Single event", events,
    uploads: Array.from({ length: count }, (_, i) => ({ id: `${title.slice(0, 4)}-s${i + 1}`.replace(/\W/g, ""), name: `DSC_${String(4100 + i)}.jpg`, url: pics[i % 3] ?? ceremonyCover.url, isSample: true, status: "complete" as const, progress: 100 })),
  };
}

function sampleProject(p: Partial<Project> & Pick<Project, "id" | "partner1" | "partner2" | "date" | "cover" | "status" | "updatedAt">): Project {
  return {
    category: "Wedding",
    tags: [],
    createdAt: p.updatedAt - 10 * 24 * HOUR,
    details: { ...emptyDetails, functions: [] },
    upload: { mode: "single", events: ["Wedding"] },
    album: null,
    isSample: true,
    ...p,
  };
}

export function sampleProjects(now: number): Project[] {
  return [
    sampleProject({
      id: "aisha-fahad", clientId: "client-aisha-fahad", partner1: "Aisha", partner2: "Fahad", date: "2026-12-20", cover: ceremonyCover.url, status: "Ready", updatedAt: now - 2 * HOUR, tags: ["Kerala", "Nikah"],
      upload: { mode: "multiple", events: ["Mehendi", "Nikah", "Reception"] },
      details: { ...emptyDetails, venue: "Le Méridien, Kochi", functions: [
        { id: "f1", name: "Mehendi", date: "2026-12-18", time: "17:00", venue: "Family home, Aluva" },
        { id: "f2", name: "Nikah", date: "2026-12-20", time: "11:00", venue: "Le Méridien, Kochi" },
        { id: "f3", name: "Reception", date: "2026-12-20", time: "19:00", venue: "Le Méridien, Kochi" },
      ] },
    }),
    sampleProject({ id: "meera-dev", partner1: "Meera", partner2: "Dev", date: "2026-10-24", cover: gardenCover.url, status: "Draft", updatedAt: now - 26 * HOUR, category: "Engagement", tags: ["Destination"] }),
    sampleProject({ id: "hana-zain", partner1: "Hana", partner2: "Zain", date: "2026-09-06", cover: receptionCover.url, status: "Published", updatedAt: now - 4 * 24 * HOUR, tags: ["Kerala"] }),
    sampleProject({
      id: "riya-karthik", partner1: "Riya", partner2: "Karthik", date: "2025-11-14", cover: receptionCover.url, status: "Published", updatedAt: now - 300 * 24 * HOUR, tags: ["Kerala"],
      upload: { mode: "multiple", events: ["Haldi", "Wedding", "Reception"] },
      details: { ...emptyDetails, venue: "Kumarakom Lake Resort", functions: [
        { id: "rk1", name: "Haldi", date: "2025-11-13", time: "10:00", venue: "Family home, Kottayam" },
        { id: "rk2", name: "Wedding", date: "2025-11-14", time: "09:30", venue: "Kumarakom Lake Resort" },
        { id: "rk3", name: "Reception", date: "2025-11-14", time: "19:00", venue: "Kumarakom Lake Resort" },
      ] },
      album: sampleAlbum("Riya & Karthik — Kumarakom", "2025-11-14", ["Haldi", "Wedding", "Reception"], 50),
    }),
    sampleProject({ id: "sara-imran", partner1: "Sara", partner2: "Imran", date: "2024-02-10", cover: ceremonyCover.url, status: "Published", updatedAt: now - 640 * 24 * HOUR, details: { ...emptyDetails, venue: "Taj Malabar, Kochi", functions: [] },
      album: sampleAlbum("Sara & Imran", "2024-02-10", [], 12) }),
    sampleProject({ id: "nila-arun", partner1: "Nila", partner2: "Arun", date: "2026-08-15", cover: gardenCover.url, status: "Archived", archivedFrom: "Published", updatedAt: now - 60 * 24 * HOUR, category: "Pre-wedding" }),
  ];
}

export function sampleActivity(now: number): Activity[] {
  return [
    { id: "a1", kind: "upload", text: "Upload completed · Aisha & Fahad · 3 photos", at: now - 2 * HOUR, projectId: "aisha-fahad" },
    { id: "a2", kind: "published", text: "Album published · Hana & Zain", at: now - 4 * 24 * HOUR, projectId: "hana-zain" },
    { id: "a3", kind: "edited", text: "Wedding details updated · Meera & Dev", at: now - 26 * HOUR, projectId: "meera-dev" },
  ];
}

/** The Gallery Builder draft for a project: shared names and date, plus every verified file not already in the album. */
export function albumDraftFromProject(project: Project, files: { id: string; name: string; url: string; isSample: boolean }[]): AlbumDraft {
  const base: AlbumDraft = project.album ?? { ...emptyDraft };
  const existing = new Set(base.uploads.map((upload) => upload.id));
  const added: Upload[] = files
    .filter((file) => !existing.has(file.id))
    .map((file) => ({ id: file.id, name: file.name, url: file.url, isSample: file.isSample, status: "complete", progress: 100 }));
  const multiple = project.upload.mode === "multiple" && project.upload.events.length > 0;
  return {
    ...base,
    title: base.title || coupleName(project),
    date: project.date,
    eventMode: multiple ? "Multiple events" : "Single event",
    events: multiple ? [...project.upload.events] : [],
    uploads: [...base.uploads, ...added],
  };
}
