import type {
  CoverLayout,
  FrameId,
  GridStyle,
  LanguageId,
  ReorderMode,
  ReviewStyle,
  WatermarkStyleId,
} from "@/lib/build-presets";

export type MomentTag = "first kiss" | "rings" | "vows" | "tears" | "laughter";
export type PeopleGroup = "couple" | "family" | "friends";

export type BuildPhoto = {
  id: string;
  name: string;
  url: string;
  event: string;
  trashed: boolean;
  quality: number;
  moment: MomentTag | null;
  group: PeopleGroup;
  takenAt: number;
  favourite: boolean;
};

export type Face = { id: string; photoId: string; x: number; y: number };
export type Person = {
  id: string;
  name: string;
  profileFaceId: string;
  faces: Face[];
  trashed: boolean;
};

export type VideoThumb = { kind: "gallery"; photoId: string } | { kind: "frame"; time: number };
export type AlbumVideo = {
  id: string;
  name: string;
  duration: number;
  thumb: VideoThumb;
  overlayLockupId: string | null;
  highlighted: boolean;
};

export type MyTemplate = { id: string; name: string; baseId: string; brandColor: string | null; fontFamily: string | null; spacing: number };

export type BuildState = {
  cover: { photoId: string; layout: CoverLayout; focalX: number; focalY: number; zoom: number; overlay: number };
  typography: {
    language: LanguageId;
    lockupId: string;
    fontFamily: string | null;
    color: string;
    size: number;
    letterSpacing: number | null;
    shadow: boolean;
    outline: boolean;
    align: "left" | "center" | "right";
    customFonts: string[];
  };
  templateId: string;
  gridStyle: GridStyle;
  description: { enabled: boolean; text: string };
  review: { enabled: boolean; style: ReviewStyle };
  customize: { brandColor: string | null; fontFamily: string | null; logoUrl: string | null; spacing: number; paletteId: string | null };
  myTemplates: MyTemplate[];
  watermark: {
    enabled: boolean;
    mode: "text" | "logo";
    text: string;
    logoUrl: string | null;
    styleId: WatermarkStyleId;
    position: number;
    size: number;
    opacity: number;
    applyTo: "all" | "selected" | "one";
    photoIds: string[];
  };
  people: Person[];
  videos: AlbumVideo[];
  frameId: FrameId;
  photos: BuildPhoto[];
  privacy: {
    allowDownloads: boolean;
    downloadSize: "web" | "high" | "original";
    downloadLimit: number;
    pinEnabled: boolean;
    pin: string;
    contacts: string[];
    allowFavourites: boolean;
  };
  settings: {
    faceSearch: boolean;
    comments: boolean;
    category: string;
    expiry: string;
    phone: string;
    whatsapp: string;
    instagram: string;
    email: string;
    language: string;
  };
  story: { enabled: boolean; text: string; photoId: string };
};

type SourcePhoto = { id: string; name: string; url: string };

const moments: (MomentTag | null)[] = ["vows", null, "laughter", "rings", null, "first kiss", null, "tears", null];
const groups: PeopleGroup[] = ["couple", "family", "couple", "friends", "family", "couple", "friends"];

/** Deterministic sample metadata so smart reorder has something to work with until real analysis exists. */
export function toBuildPhoto(source: SourcePhoto, index: number, event: string): BuildPhoto {
  return {
    ...source,
    event,
    trashed: false,
    quality: 55 + ((index * 37 + 11) % 45),
    moment: moments[index % moments.length] ?? null,
    group: groups[index % groups.length] ?? "couple",
    takenAt: index,
    favourite: index % 3 === 0,
  };
}

const samplePeople = ["Bride", "Groom", "Mother of the bride", "Father of the bride", "Mother of the groom", "Brother", "Anjali", "Rohan", "Sara"];

export function samplePeopleFor(photos: BuildPhoto[]): Person[] {
  if (!photos.length) return [];
  return samplePeople.map((name, personIndex) => {
    const count = Math.max(2, 9 - personIndex);
    const faces: Face[] = Array.from({ length: count }, (_, faceIndex) => {
      const photo = photos[(personIndex + faceIndex) % photos.length]!;
      return {
        id: `face-${personIndex}-${faceIndex}`,
        photoId: photo.id,
        x: 20 + ((personIndex * 23 + faceIndex * 17) % 60),
        y: 20 + ((personIndex * 13 + faceIndex * 29) % 45),
      };
    });
    return { id: `person-${personIndex}`, name, profileFaceId: faces[0]!.id, faces, trashed: false };
  });
}

export function sampleVideos(photos: BuildPhoto[]): AlbumVideo[] {
  const first = photos[0]?.id ?? "";
  return [
    { id: "video-1", name: "Highlight film", duration: 222, thumb: { kind: "gallery", photoId: first }, overlayLockupId: null, highlighted: true },
    { id: "video-2", name: "Ceremony", duration: 730, thumb: { kind: "frame", time: 120 }, overlayLockupId: null, highlighted: true },
    { id: "video-3", name: "Sangeet dance", duration: 305, thumb: { kind: "frame", time: 40 }, overlayLockupId: null, highlighted: false },
  ];
}

export function createBuildState(input: { photos: SourcePhoto[]; events: string[]; title: string }): BuildState {
  const events = input.events.length ? input.events : ["Wedding"];
  const photos = input.photos.map((photo, index) => toBuildPhoto(photo, index, events[index % events.length]!));
  const firstId = photos[0]?.id ?? "";
  return {
    cover: { photoId: firstId, layout: "centered", focalX: 50, focalY: 30, zoom: 1, overlay: 35 },
    typography: { language: "en", lockupId: "en-1", fontFamily: null, color: "#FBF6EC", size: 1, letterSpacing: null, shadow: true, outline: false, align: "center", customFonts: [] },
    templateId: "ivory",
    gridStyle: "masonry",
    description: { enabled: false, text: "" },
    review: { enabled: true, style: "classic" },
    customize: { brandColor: null, fontFamily: null, logoUrl: null, spacing: 8, paletteId: null },
    myTemplates: [],
    watermark: { enabled: false, mode: "text", text: "Lumen Studio", logoUrl: null, styleId: "serif", position: 8, size: 18, opacity: 60, applyTo: "all", photoIds: [] },
    people: samplePeopleFor(photos),
    videos: sampleVideos(photos),
    frameId: "thin-gold",
    photos,
    privacy: { allowDownloads: true, downloadSize: "high", downloadLimit: 50, pinEnabled: false, pin: "", contacts: [], allowFavourites: true },
    settings: { faceSearch: true, comments: false, category: "Wedding", expiry: "", phone: "+91 98470 12345", whatsapp: "+91 98470 12345", instagram: "@lumen.studio", email: "hello@lumenstudio.in", language: "English" },
    story: { enabled: false, text: "", photoId: photos[1]?.id ?? firstId },
  };
}

/** Adds photos uploaded since the build started and drops ones removed in Upload, keeping all edits. */
export function syncPhotos(state: BuildState, sources: SourcePhoto[], events: string[]): BuildState {
  const ids = new Set(sources.map((source) => source.id));
  const known = new Set(state.photos.map((photo) => photo.id));
  const fallbackEvents = events.length ? events : ["Wedding"];
  const added = sources
    .filter((source) => !known.has(source.id))
    .map((source, index) => toBuildPhoto(source, state.photos.length + index, fallbackEvents[(state.photos.length + index) % fallbackEvents.length]!));
  const kept = state.photos.filter((photo) => ids.has(photo.id) || photo.id.startsWith("added-"));
  if (!added.length && kept.length === state.photos.length) return state;
  const photos = [...kept, ...added];
  const coverOk = photos.some((photo) => photo.id === state.cover.photoId && !photo.trashed);
  return { ...state, photos, cover: coverOk ? state.cover : { ...state.cover, photoId: photos[0]?.id ?? "" } };
}

export function livePhotos(state: BuildState, event?: string): BuildPhoto[] {
  return state.photos.filter((photo) => !photo.trashed && (!event || photo.event === event));
}

export function findPhoto(state: BuildState, id: string): BuildPhoto | undefined {
  return state.photos.find((photo) => photo.id === id);
}

/** The only Build requirements: a cover and a template. */
export function isBuildReady(state: BuildState | null): boolean {
  if (!state) return false;
  const cover = findPhoto(state, state.cover.photoId);
  return Boolean(cover && !cover.trashed && state.templateId);
}

const momentRank: Record<MomentTag, number> = { "first kiss": 0, rings: 1, vows: 2, tears: 3, laughter: 4 };
const groupRank: Record<PeopleGroup, number> = { couple: 0, family: 1, friends: 2 };

function compare(mode: ReorderMode) {
  return (a: BuildPhoto, b: BuildPhoto): number => {
    if (mode === "emotional") {
      const ra = a.moment ? momentRank[a.moment] : 99;
      const rb = b.moment ? momentRank[b.moment] : 99;
      return ra - rb || b.quality - a.quality;
    }
    if (mode === "people") return groupRank[a.group] - groupRank[b.group] || b.quality - a.quality;
    if (mode === "quality") return b.quality - a.quality;
    return a.takenAt - b.takenAt;
  };
}

/** Reorders photos; with an event, only that event's photos move and others keep their slots. */
export function reorderPhotos(photos: BuildPhoto[], mode: ReorderMode, event: string | null): BuildPhoto[] {
  const inScope = (photo: BuildPhoto) => !event || photo.event === event;
  const sorted = photos.filter(inScope).sort(compare(mode));
  let cursor = 0;
  return photos.map((photo) => (inScope(photo) ? sorted[cursor++]! : photo));
}

export function movePhotosToEvent(photos: BuildPhoto[], ids: string[], event: string): BuildPhoto[] {
  const set = new Set(ids);
  return photos.map((photo) => (set.has(photo.id) ? { ...photo, event } : photo));
}

/** Moves the dragged photos so they sit just before the target photo. */
export function movePhotosBefore(photos: BuildPhoto[], ids: string[], targetId: string): BuildPhoto[] {
  const set = new Set(ids);
  if (set.has(targetId)) return photos;
  const moving = photos.filter((photo) => set.has(photo.id));
  const rest = photos.filter((photo) => !set.has(photo.id));
  const at = rest.findIndex((photo) => photo.id === targetId);
  if (at === -1) return photos;
  const target = rest[at]!;
  return [...rest.slice(0, at), ...moving.map((photo) => ({ ...photo, event: target.event })), ...rest.slice(at)];
}

/** Merges people into the first one; their faces join, the others disappear. */
export function mergePeople(people: Person[], ids: string[]): Person[] {
  const [keepId, ...others] = ids;
  if (!keepId || !others.length) return people;
  const absorbed = people.filter((person) => others.includes(person.id)).flatMap((person) => person.faces);
  return people
    .filter((person) => !others.includes(person.id))
    .map((person) => (person.id === keepId ? { ...person, faces: [...person.faces, ...absorbed] } : person));
}

export function coupleNames(title: string): [string, string] {
  const parts = title.split(/\s*(?:&|\band\b|\+|\/)\s*/i).map((part) => part.trim()).filter(Boolean);
  return [parts[0] ?? "Aisha", parts[1] ?? (parts[0] ? "" : "Rahul")];
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export const HISTORY_LIMIT = 50;

export type History<T> = { past: T[]; future: T[] };

export function pushHistory<T>(history: History<T>, previous: T, coalesce: boolean): History<T> {
  if (coalesce) return { past: history.past, future: [] };
  return { past: [...history.past, previous].slice(-HISTORY_LIMIT), future: [] };
}

export function undoHistory<T>(history: History<T>, present: T): { history: History<T>; value: T } | null {
  const value = history.past[history.past.length - 1];
  if (value === undefined) return null;
  return { history: { past: history.past.slice(0, -1), future: [present, ...history.future] }, value };
}

export function redoHistory<T>(history: History<T>, present: T): { history: History<T>; value: T } | null {
  const [value, ...future] = history.future;
  if (value === undefined) return null;
  return { history: { past: [...history.past, present].slice(-HISTORY_LIMIT), future }, value };
}
