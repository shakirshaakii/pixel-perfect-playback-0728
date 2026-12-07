/** Experience Studio model: config, the 10-second opening, slideshow selection, timeline, checklist and publishing. Pure functions only. */
import type { StudioIdentity } from "@/lib/album-model";
import { isV2, redesignedOrder, redesignedTimeline } from "@/lib/experience/model";
import type { ContentField, DisplayText, ExperienceOverrides, FocalPoints } from "@/lib/experience/model";
import type { AudioTimeline } from "@/lib/experience/audio";
import {
  findTrack,
  paces,
  slideStyles,
  transitionCollections,
  tracks,
  type MotionId,
  type MusicCategory,
  type OpeningTemplateId,
  type PaceId,
  type SelectionMode,
  type StyleId,
  type TransitionId,
} from "@/lib/studio-presets";

export const OPENING_SECONDS = 10;
export const OUTRO_SECONDS = 8;
export const TRANSITION_SECONDS = 0.9;
export const STUDIO_STEPS = ["Opening", "Slideshow", "Sound", "Outro", "Publish"] as const;

export type StudioPhoto = {
  id: string;
  url: string;
  event: string;
  quality: number;
  moment: string | null;
  group: "couple" | "family" | "friends";
  favourite: boolean;
  hidden?: boolean;
  private?: boolean;
  focalX?: number;
  focalY?: number;
};

export type StudioContext = { names: string; date: string; events: string[] };

export type SoundMode = "music" | "voice" | "both" | "none";
export type FinalTransition = "crossfade" | "zoom" | "dip" | "light";
export type Variation = "soft" | "classic" | "bold";

export type ExperienceConfig = {
  /** V2 is draft-migrated only; missing version means the immutable legacy player. */
  version?: 2;
  contactDefaults?: { whatsapp: string };
  templateId?: string;
  overrides?: ExperienceOverrides;
  displayText?: DisplayText;
  /** V2 only. false = guests open the gallery straight away; settings are kept. */
  enabled?: boolean;
  hidden?: ContentField[];
  /** V2 timeline audio; when absent the earlier single-track sound settings play. */
  audio?: AudioTimeline;
  focal?: FocalPoints;
  opening: {
    templateId: OpeningTemplateId;
    coverId: string;
    focalX: number;
    focalY: number;
    message: string;
    show: { names: boolean; date: boolean; message: boolean; logo: boolean; photographer: boolean; studio: boolean; social: boolean };
    bg: string;
    fontId: string;
    textColor: string;
    align: "left" | "center" | "right";
    position: "top" | "middle" | "bottom";
    variation: Variation;
    logoSize: number;
    finalTransition: FinalTransition;
  };
  slideshow: {
    mode: SelectionMode;
    events: string[];
    customIds: string[];
    styleId: StyleId;
    paceId: PaceId;
    motionId: MotionId;
    transition: string; // "auto" | TransitionId | "set:<collection id>"
    order: string[] | null; // null until the photographer creates the slideshow
  };
  sound: {
    mode: SoundMode;
    category: MusicCategory;
    trackId: string;
    customUrl: string;
    customName: string;
    customSeconds?: number;
    volume: number;
    startAt: number;
    fadeIn: boolean;
    fadeOut: boolean;
    loop: boolean;
    voiceUrl: string;
    voiceName: string;
    voiceSeconds: number;
    voicePeaks: number[];
    trimStart: number;
    trimEnd: number;
    voiceVolume: number;
    visited: boolean;
  };
  outro: {
    enabled: boolean;
    source: "dreamshooter" | "external" | "none";
    portfolioId: string;
    picks: string[];
    website: string;
    instagram: string;
    message: string;
    show: { instagram: boolean; website: boolean; phone: boolean; email: boolean };
    buttonLabel: string;
    visited: boolean;
  };
  guest: { autoOpenVisits: number; skipIntro: boolean; replay: boolean; soundControl: boolean; fullscreen: boolean; autoEnter: boolean; allowSkip: boolean; navigation?: boolean };
};

/** studio = the studio identity at publish time, so later profile edits never reach guests. */
export type PublishedVersion = { version: number; at: string; config: ExperienceConfig; studio?: StudioIdentity };

export function welcomeMessage(names: string): string {
  return names ? `Welcome to the wedding of ${names}` : "Welcome to our wedding story";
}

export function createExperience(photos: StudioPhoto[], ctx: StudioContext, coverId?: string): ExperienceConfig {
  return {
    opening: {
      templateId: "golden-reveal",
      coverId: coverId ?? photos[0]?.id ?? "",
      focalX: 50,
      focalY: 35,
      message: welcomeMessage(ctx.names),
      show: { names: true, date: true, message: true, logo: true, photographer: false, studio: true, social: false },
      bg: "#121110",
      fontId: "cormorant",
      textColor: "#FBF6EC",
      align: "center",
      position: "middle",
      variation: "classic",
      logoSize: 44,
      finalTransition: "crossfade",
    },
    slideshow: { mode: "smart", events: [...ctx.events], customIds: [], styleId: "cinematic", paceId: "balanced", motionId: "gentle", transition: "auto", order: null },
    sound: {
      mode: "music", category: "Romantic", trackId: tracks[0]?.id ?? "", customUrl: "", customName: "", volume: 70, startAt: 0,
      fadeIn: true, fadeOut: true, loop: true, voiceUrl: "", voiceName: "", voiceSeconds: 0, voicePeaks: [], trimStart: 0, trimEnd: 0, voiceVolume: 90, visited: false,
    },
    outro: {
      enabled: true, source: "dreamshooter", portfolioId: "weddings", picks: [], website: "", instagram: "",
      message: "Thank you for letting us tell your story.", show: { instagram: true, website: true, phone: false, email: false },
      buttonLabel: "Explore Portfolio", visited: false,
    },
    guest: { autoOpenVisits: 3, skipIntro: true, replay: true, soundControl: true, fullscreen: true, autoEnter: true, allowSkip: true },
  };
}

/* ---------- Opening: a pure function of time that always ends fully revealed ---------- */

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const easings: Record<Variation, (p: number) => number> = {
  soft: (p) => 1 - Math.pow(1 - p, 2),
  classic: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
  bold: (p) => 1 - Math.pow(1 - p, 4),
};

export type OpeningFrame = {
  coverOpacity: number;
  coverScale: number;
  coverBlur: number;
  /** inset clip in percent: top, right, bottom, left */
  coverClip: [number, number, number, number];
  textOpacity: number;
  textY: number;
  accent: number;
  monogram: number;
  curtainOpen: number;
  light: number;
};

/** Every template converges on the fully revealed cover by 9.5s and holds it to 10s. */
export function openingFrame(templateId: OpeningTemplateId, time: number, variation: Variation = "classic"): OpeningFrame {
  const ease = easings[variation];
  const span = (from: number, to: number) => ease(clamp01((time - from) / (to - from)));
  const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
  const base: OpeningFrame = { coverOpacity: 1, coverScale: 1, coverBlur: 0, coverClip: [0, 0, 0, 0], textOpacity: 1, textY: 0, accent: 1, monogram: 0, curtainOpen: 1, light: 0 };
  switch (templateId) {
    case "golden-reveal": {
      const reveal = span(3.5, 9);
      const inset = lerp(42, 0, reveal);
      return { ...base, accent: span(0.3, 2.2), textOpacity: span(1.2, 3.4), textY: lerp(12, 0, span(1.2, 3.4)), coverOpacity: span(3.5, 7), coverScale: lerp(1.12, 1, span(3.5, 9.5)), coverClip: [inset, inset * 0.6, inset, inset * 0.6] };
    }
    case "editorial": {
      return { ...base, accent: span(0.2, 1.6), textOpacity: span(0.5, 2.5), textY: lerp(16, 0, span(0.5, 2.5)), coverOpacity: span(1, 3), coverScale: lerp(1.06, 1, span(1, 9.5)), coverClip: [0, 0, 0, lerp(55, 0, span(5.5, 9))] };
    }
    case "curtain": {
      return { ...base, accent: span(0.3, 2), textOpacity: span(0.5, 2.5), textY: lerp(10, 0, span(0.5, 2.5)), curtainOpen: span(2.6, 8.2), coverScale: lerp(1.08, 1, span(2, 9.5)) };
    }
    case "film": {
      return { ...base, accent: span(0.2, 2), coverOpacity: span(0.5, 4), coverBlur: lerp(14, 0, span(0.5, 6)), coverScale: lerp(1.3, 1, span(0.5, 9.5)), textOpacity: span(4, 6), textY: lerp(8, 0, span(4, 6)) };
    }
    case "monogram": {
      const fadeIn = span(0.3, 2);
      const fadeOut = span(4, 5.5);
      return { ...base, accent: span(5, 7), monogram: fadeIn * (1 - fadeOut), coverOpacity: span(4.5, 8), coverScale: lerp(1.1, 1, span(4.5, 9.5)), textOpacity: span(6, 8), textY: lerp(10, 0, span(6, 8)) };
    }
    case "petal": {
      return { ...base, accent: span(2, 4), light: 1 - span(1, 8), coverOpacity: lerp(0.2, 1, span(1, 7)), coverScale: lerp(1.05, 1, span(1, 9.5)), textOpacity: span(3, 5), textY: lerp(10, 0, span(3, 5)) };
    }
  }
}

/* ---------- Slideshow ---------- */

export function smartScore(photo: StudioPhoto): number {
  return photo.quality + (photo.moment ? 15 : 0) + (photo.favourite ? 10 : 0) + (photo.group === "couple" ? 5 : 0);
}

export function selectPhotos(photos: StudioPhoto[], slideshow: ExperienceConfig["slideshow"]): string[] {
  let picked: StudioPhoto[];
  switch (slideshow.mode) {
    case "all": picked = photos; break;
    case "top": picked = photos.filter((p) => p.quality >= 75 || p.favourite); break;
    case "couple": picked = photos.filter((p) => p.group === "couple"); break;
    case "emotional": picked = photos.filter((p) => p.moment !== null); break;
    case "moments": picked = photos.filter((p) => p.moment !== null || p.quality >= 70); break;
    case "event": picked = photos.filter((p) => slideshow.events.includes(p.event)); break;
    case "custom": picked = photos.filter((p) => slideshow.customIds.includes(p.id)); break;
    case "smart": {
      const keep = Math.max(Math.min(3, photos.length), Math.ceil(photos.length * 0.6));
      const best = new Set([...photos].sort((a, b) => smartScore(b) - smartScore(a)).slice(0, keep).map((p) => p.id));
      picked = photos.filter((p) => best.has(p.id));
      break;
    }
  }
  return picked.map((p) => p.id);
}

/** Story order: events keep their order; inside each event the strongest photo leads. */
export function arrangeStory(photos: StudioPhoto[], ids: string[]): string[] {
  const byId = new Map(photos.map((p) => [p.id, p]));
  const chosen = ids.map((id) => byId.get(id)).filter((p): p is StudioPhoto => Boolean(p));
  const events: string[] = [];
  chosen.forEach((p) => { if (!events.includes(p.event)) events.push(p.event); });
  return events.flatMap((event) => {
    const group = chosen.filter((p) => p.event === event);
    const lead = [...group].sort((a, b) => smartScore(b) - smartScore(a))[0];
    return lead ? [lead.id, ...group.filter((p) => p !== lead).map((p) => p.id)] : [];
  });
}

export function slideOrder(config: ExperienceConfig, photos: StudioPhoto[]): string[] {
  if (isV2(config)) return redesignedOrder(config, photos);
  const ids = new Set(photos.map((p) => p.id));
  const order = config.slideshow.order ?? arrangeStory(photos, selectPhotos(photos, config.slideshow));
  return order.filter((id) => ids.has(id));
}

export function paceSeconds(paceId: PaceId): number {
  return paces.find((p) => p.id === paceId)?.seconds ?? 3.5;
}

export function transitionAt(config: ExperienceConfig, index: number): TransitionId {
  const value = config.slideshow.transition;
  const pick = (list: TransitionId[]) => list[index % Math.max(1, list.length)] ?? "crossfade";
  if (value === "auto") return pick(slideStyles.find((s) => s.id === config.slideshow.styleId)?.transitions ?? ["crossfade"]);
  if (value.startsWith("set:")) return pick(transitionCollections.find((c) => `set:${c.id}` === value)?.items ?? ["crossfade"]);
  return value as TransitionId;
}

export type Timeline = { opening: number; slideshow: number; outro: number; total: number };
export function timeline(config: ExperienceConfig, slideCount: number): Timeline {
  if (isV2(config)) return redesignedTimeline(config, slideCount);
  const slideshow = slideCount * paceSeconds(config.slideshow.paceId);
  const outro = config.outro.enabled ? OUTRO_SECONDS : 0;
  return { opening: OPENING_SECONDS, slideshow, outro, total: OPENING_SECONDS + slideshow + outro };
}

/* ---------- Checklist, warnings, versions ---------- */

export type CheckItem = { step: number; label: string; ok: boolean; hint: string };
export function checklist(config: ExperienceConfig, photos: StudioPhoto[]): CheckItem[] {
  if (isV2(config)) return [{ step: 0, label: "Experience", ok: slideOrder(config, photos).length > 0, hint: "Album photos in Builder order" }];
  const coverOk = photos.some((p) => p.id === config.opening.coverId);
  const slides = slideOrder(config, photos).length;
  const s = config.sound;
  const soundOk = s.visited && (s.mode === "none" || ((s.mode !== "voice" ? Boolean(findTrack(s.trackId) || s.customUrl) : true) && (s.mode === "music" || Boolean(s.voiceUrl))));
  return [
    { step: 0, label: "Opening", ok: coverOk, hint: coverOk ? "Cover and title set" : "Choose a cover photo" },
    { step: 1, label: "Slideshow", ok: config.slideshow.order !== null && slides > 0, hint: slides ? `${slides} photos` : "Pick at least one photo" },
    { step: 2, label: "Sound", ok: soundOk, hint: s.mode === "none" ? "Silent" : s.mode === "voice" || s.mode === "both" ? (s.voiceUrl ? "Voice ready" : "Record or upload a voice note") : "Music chosen" },
    { step: 3, label: "Outro", ok: config.outro.visited, hint: config.outro.enabled ? "Studio card on" : "Ends on the last photo" },
  ];
}

export function progress(config: ExperienceConfig, photos: StudioPhoto[], published: boolean): number {
  const done = checklist(config, photos).filter((i) => i.ok).length + (published ? 1 : 0);
  return Math.round((done / 5) * 100);
}

export function layoutWarnings(config: ExperienceConfig, ctx: StudioContext, portrait: boolean): string[] {
  const out: string[] = [];
  if (!portrait) return out;
  if (config.opening.show.names && ctx.names.length > 26) out.push("Long names may wrap onto two lines on phones.");
  if (config.opening.show.message && config.opening.message.length > 90) out.push("Shorten the message so it fits on phones.");
  if (config.opening.focalX < 25 || config.opening.focalX > 75) out.push("The focal point sits near the edge and may crop faces on phones.");
  return out;
}

export function publishVersion(versions: PublishedVersion[], config: ExperienceConfig, at: Date, studio?: StudioIdentity): PublishedVersion[] {
  const snapshot = JSON.parse(JSON.stringify(config)) as ExperienceConfig;
  const entry: PublishedVersion = { version: versions.length + 1, at: at.toISOString(), config: snapshot };
  if (studio) entry.studio = { ...studio };
  return [...versions, entry];
}

export function liveVersion(versions: PublishedVersion[]): PublishedVersion | undefined {
  return versions[versions.length - 1];
}

export function hasUnpublishedChanges(versions: PublishedVersion[], config: ExperienceConfig): boolean {
  const live = liveVersion(versions);
  return !live || JSON.stringify(live.config) !== JSON.stringify(config);
}

/** Guests see the opening on their first visits, then go straight to the gallery. */
export function shouldAutoOpen(previousVisits: number, autoOpenVisits: number): boolean {
  return previousVisits < autoOpenVisits;
}

/* ---------- Build it for me ---------- */

const traditional = ["Mehendi", "Haldi", "Nikah / Wedding"];
export function buildItForMe(config: ExperienceConfig, photos: StudioPhoto[], ctx: StudioContext): ExperienceConfig {
  const royal = ctx.events.some((e) => traditional.includes(e));
  const ranked = [...photos].sort((a, b) => smartScore(b) - smartScore(a));
  const category: MusicCategory = royal ? "Royal" : "Cinematic";
  const slideshow = { ...config.slideshow, mode: "smart" as const, styleId: (royal ? "royal" : "cinematic") as StyleId, paceId: "cinematic" as const, motionId: "gentle" as const, transition: "auto" };
  return {
    ...config,
    opening: { ...config.opening, templateId: royal ? "curtain" : "film", coverId: ranked[0]?.id ?? config.opening.coverId, focalX: 50, focalY: 35, message: welcomeMessage(ctx.names), show: { ...config.opening.show, names: true, date: true, message: true, logo: true } },
    slideshow: { ...slideshow, order: arrangeStory(photos, selectPhotos(photos, slideshow)) },
    sound: { ...config.sound, mode: config.sound.voiceUrl ? "both" : "music", category, trackId: tracks.find((t) => t.category === category)?.id ?? config.sound.trackId, visited: true },
    outro: { ...config.outro, enabled: true, source: "dreamshooter", picks: ranked.slice(0, 4).map((p) => p.id), visited: true },
  };
}

/* ---------- Built-in writing help (no AI call) ---------- */

export type Tone = "Romantic" | "Elegant" | "Warm" | "Short";
export function rewriteMessage(names: string, tone: Tone): string[] {
  const who = names || "the couple";
  const lines: Record<Tone, string[]> = {
    Romantic: [`Two hearts, one story — welcome to the wedding of ${who}`, `Where forever begins: ${who}`, `A love written in light — ${who}`],
    Elegant: [`You are warmly invited into the wedding of ${who}`, `${who} · A celebration of love`, `The wedding of ${who}, remembered beautifully`],
    Warm: [`Thank you for being part of our day — love, ${who}`, `Come relive every smile with ${who}`, `Welcome, family and friends of ${who}`],
    Short: [`${who}`, `Forever, ${who}`, `Our day · ${who}`],
  };
  return lines[tone];
}
