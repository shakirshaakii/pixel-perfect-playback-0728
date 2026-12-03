import ceremonyCover from "@/assets/dreamshooter-cover-ceremony.jpg.asset.json";
import gardenCover from "@/assets/dreamshooter-cover-garden.jpg.asset.json";
import receptionCover from "@/assets/dreamshooter-cover-reception.jpg.asset.json";
import { findPhoto, isBuildReady, type BuildState } from "@/lib/build-model";
import type { ExperienceConfig, PublishedVersion } from "@/lib/experience-model";
import { repos } from "@/lib/repos";

export type AlbumStatus = "Draft" | "Live";

export type Album = {
  id: string;
  title: string;
  date: string;
  status: AlbumStatus;
  views: number;
  favourites: number;
  cover: string;
  events: string[];
};

export type UploadStatus = "uploading" | "complete";

export type Upload = {
  id: string;
  name: string;
  url: string;
  isSample: boolean;
  status: UploadStatus;
  progress: number;
};

export type LayoutId = "editorial" | "timeline" | "grid";

export type LayoutOption = {
  id: LayoutId;
  name: string;
  description: string;
  photosPerPage: number;
};

export type Visibility = "public" | "password" | "private";

export type EventMode = "Single event" | "Multiple events";

export type AlbumDraft = {
  title: string;
  date: string;
  eventMode: EventMode;
  events: string[];
  uploads: Upload[];
  layout: LayoutId;
  builtLayout: LayoutId | null;
  coverUploadId: string;
  visibility: Visibility;
  password: string;
  allowDownloads: boolean;
  allowFavourites: boolean;
  experience: ExperienceConfig | null;
  experienceVersions: PublishedVersion[];
  linkMonths: number;
  domainMode: DomainMode;
  subdomain: string;
  checkedSubdomain: string;
  customDomain: string;
  build: BuildState | null;
};

export type DomainMode = "subdomain" | "custom";

export type AlbumPageKind = "cover" | "event" | "closing";

export type AlbumPage = {
  id: string;
  kind: AlbumPageKind;
  label: string;
  photos: Upload[];
};

export type StepError = {
  field: "title" | "events" | "photos" | "build" | "password" | "domain";
  message: string;
};

export const creationSteps = [
  "Album details",
  "Upload",
  "Build",
  "Experience",
  "Publish",
] as const;

export const eventOptions = [
  "Engagement",
  "Mehendi",
  "Haldi",
  "Nikah / Wedding",
  "Reception",
];

export const layoutOptions: LayoutOption[] = [
  {
    id: "editorial",
    name: "Editorial",
    description: "Full-bleed images with room to breathe.",
    photosPerPage: 3,
  },
  {
    id: "timeline",
    name: "Timeline",
    description: "One moment per page, in order.",
    photosPerPage: 1,
  },
  {
    id: "grid",
    name: "Grid",
    description: "Contact sheets for the busiest days.",
    photosPerPage: 6,
  },
];

export const visibilityOptions: { id: Visibility; name: string; description: string }[] = [
  {
    id: "public",
    name: "Public link",
    description: "Anyone with the link can view the album.",
  },
  {
    id: "password",
    name: "Password",
    description: "Guests need a password before they see a single photo.",
  },
  {
    id: "private",
    name: "Private",
    description: "Only you can open it. Share it once you're ready.",
  },
];

export const samplePhotos = [
  { name: "Ceremony.jpg", url: ceremonyCover.url },
  { name: "Garden.jpg", url: gardenCover.url },
  { name: "Reception.jpg", url: receptionCover.url },
];

export const MAX_FILE_BYTES = 25 * 1024 * 1024;

export const emptyDraft: AlbumDraft = {
  title: "",
  date: "",
  eventMode: "Single event",
  events: [],
  uploads: [],
  layout: "editorial",
  builtLayout: null,
  coverUploadId: "",
  visibility: "public",
  password: "",
  allowDownloads: true,
  allowFavourites: true,
  experience: null,
  experienceVersions: [],
  linkMonths: 6,
  domainMode: "subdomain",
  subdomain: "",
  checkedSubdomain: "",
  customDomain: "",
  build: null,
};

let uploadSequence = 0;

function nextUploadId(prefix: string): string {
  uploadSequence += 1;
  return `${prefix}-${Date.now()}-${uploadSequence}`;
}

export function createUploadFromFile(file: File): Upload {
  return {
    id: nextUploadId("u"),
    name: file.name,
    url: repos.files.localUrl(file, file.name),
    isSample: false,
    status: "uploading",
    progress: 0,
  };
}

export function createSampleUploads(): Upload[] {
  return samplePhotos.map((photo) => ({
    id: nextUploadId("s"),
    name: photo.name,
    url: photo.url,
    isSample: true,
    status: "uploading" as const,
    progress: 0,
  }));
}

export function eventList(draft: AlbumDraft): string[] {
  return draft.eventMode === "Single event" ? ["Wedding"] : draft.events;
}

export function completeUploads(draft: AlbumDraft): Upload[] {
  return draft.uploads.filter((upload) => upload.status === "complete");
}

export function coverUpload(draft: AlbumDraft): Upload | undefined {
  const complete = completeUploads(draft);
  return complete.find((upload) => upload.id === draft.coverUploadId) ?? complete[0];
}

export function buildPages(draft: AlbumDraft): AlbumPage[] {
  const complete = completeUploads(draft);
  const cover = coverUpload(draft);
  const pages: AlbumPage[] = [];

  if (cover) {
    pages.push({ id: "page-cover", kind: "cover", label: "Cover", photos: [cover] });
  }

  const perPage =
    layoutOptions.find((option) => option.id === draft.layout)?.photosPerPage ?? 3;
  const events = eventList(draft);
  const rest = complete.filter((upload) => upload.id !== cover?.id);

  const buckets: Upload[][] = events.map(() => []);
  rest.forEach((upload, index) => {
    const bucket = buckets[index % buckets.length];
    if (bucket) bucket.push(upload);
  });

  buckets.forEach((bucket, index) => {
    const eventName = events[index];
    if (!eventName) return;
    for (let start = 0; start < bucket.length; start += perPage) {
      const photos = bucket.slice(start, start + perPage);
      if (!photos.length) return;
      pages.push({
        id: `page-${index}-${start}`,
        kind: "event",
        label: eventName,
        photos,
      });
    }
  });

  pages.push({ id: "page-closing", kind: "closing", label: "A note", photos: [] });

  return pages;
}

export function albumSlug(title: string): string {
  const slug = title
    .toLocaleLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "new-album";
}

export function albumLink(title: string): string {
  return `https://dreamshooter.app/${albumSlug(title)}`;
}

export function albumFromDraft(draft: AlbumDraft, id: string): Album {
  const built = draft.build ? findPhoto(draft.build, draft.build.cover.photoId) : undefined;
  const cover = built ?? coverUpload(draft);
  return {
    id,
    title: draft.title.trim(),
    date: draft.date,
    status: "Live",
    views: 0,
    favourites: 0,
    cover: cover?.url ?? gardenCover.url,
    events: eventList(draft),
  };
}

export function validateStep(step: number, draft: AlbumDraft): StepError | null {
  if (step === 0) {
    if (!draft.title.trim()) {
      return { field: "title", message: "Add a couple’s name to continue." };
    }
    if (draft.eventMode === "Multiple events" && draft.events.length === 0) {
      return {
        field: "events",
        message: "Choose at least one event, or switch to a single event.",
      };
    }
    return null;
  }

  if (step === 1) {
    if (draft.uploads.some((upload) => upload.status === "uploading")) {
      return { field: "photos", message: "Wait for your uploads to finish." };
    }
    if (completeUploads(draft).length === 0) {
      return { field: "photos", message: "Add at least one photo to continue." };
    }
    return null;
  }

  if (step === 2) {
    if (!isBuildReady(draft.build)) {
      return { field: "build", message: "Pick a cover and a template to continue." };
    }
    return null;
  }

  if (step === 4) {
    if (draft.domainMode === "custom") {
      if (!isValidDomain(draft.customDomain)) {
        return { field: "domain", message: "Enter a domain like photos.yourstudio.com." };
      }
      return null;
    }
    const name = normalizeSubdomain(draft.subdomain);
    const status = subdomainStatus(name);
    if (status === "invalid") {
      return { field: "domain", message: "Use 3–30 letters, numbers or hyphens." };
    }
    if (status === "taken") {
      return { field: "domain", message: `${name}.${SUBDOMAIN_ROOT} is taken. Try another name.` };
    }
    if (draft.checkedSubdomain !== name) {
      return { field: "domain", message: "Check availability before publishing." };
    }
    return null;
  }

  return null;
}

export function formatAlbumDate(date: string): string {
  if (!date) return "Date to be confirmed";
  const parsed = new Date(`${date}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return "Date to be confirmed";
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parsed);
}

export const SUBDOMAIN_ROOT = "grooci.com";
export const MIN_LINK_MONTHS = 1;
export const MAX_LINK_MONTHS = 12;

/** Sample names already claimed on grooci.com, until real storage exists. */
export const takenSubdomains = [
  "aisha-rahul",
  "hana-zain",
  "meera-dev",
  "wedding",
  "weddings",
  "admin",
  "www",
  "grooci",
  "studio",
  "album",
];

export type SubdomainStatus = "available" | "taken" | "invalid";

export function normalizeSubdomain(value: string): string {
  return value.trim().toLocaleLowerCase();
}

export function subdomainStatus(value: string): SubdomainStatus {
  const name = normalizeSubdomain(value);
  if (!/^[a-z0-9](?:[a-z0-9-]{1,28})[a-z0-9]$/.test(name) || name.includes("--")) {
    return "invalid";
  }
  return takenSubdomains.includes(name) ? "taken" : "available";
}

export function isValidDomain(value: string): boolean {
  return /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(
    value.trim().toLocaleLowerCase(),
  );
}

export function clampLinkMonths(months: number): number {
  if (!Number.isFinite(months)) return MIN_LINK_MONTHS;
  return Math.min(MAX_LINK_MONTHS, Math.max(MIN_LINK_MONTHS, Math.round(months)));
}

export function linkExpiry(from: Date, months: number): Date {
  const expiry = new Date(from.getTime());
  expiry.setMonth(expiry.getMonth() + clampLinkMonths(months));
  return expiry;
}

export function formatDuration(months: number): string {
  const value = clampLinkMonths(months);
  if (value === 12) return "1 year";
  return `${value} month${value === 1 ? "" : "s"}`;
}

export function publishedUrl(draft: AlbumDraft): string {
  if (draft.domainMode === "custom" && draft.customDomain.trim()) {
    return `https://${draft.customDomain.trim().toLocaleLowerCase()}`;
  }
  const name = normalizeSubdomain(draft.subdomain) || albumSlug(draft.title);
  return `https://${name}.${SUBDOMAIN_ROOT}`;
}

export type StudioIdentity = {
  name: string;
  initials: string;
  verified: boolean;
  instagram: string;
  website: string;
  phone: string;
  email: string;
  logoUrl?: string;
};

export const studioProfile: StudioIdentity = {
  name: "Lumen Studio",
  initials: "LS",
  verified: true,
  instagram: "@lumen.studio",
  website: "lumenstudio.in",
  phone: "+91 98470 12345",
  email: "hello@lumenstudio.in",
};
