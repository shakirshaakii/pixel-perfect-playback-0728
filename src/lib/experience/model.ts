import type { ExperienceConfig, StudioContext, StudioPhoto } from "@/lib/experience-model";
import { experienceTemplate } from "./catalogue";
import { licensedTracks } from "./tracks.config";
import type { FontPair, IntroId, OutroId, SlideshowId, TransitionFamily } from "./template-types";

export type ShowField =
  "studio" | "logo" | "instagram" | "website" | "whatsapp" | "phone" | "message" | "portfolio";
export type IntroSettings = {
  designId: IntroId;
  fontPairing: FontPair;
  position: "top" | "middle" | "bottom";
  coverId: string;
  show: { names: boolean; date: boolean; message: boolean; logo: boolean; studio: boolean };
};
export type SlideshowSettings = {
  styleId: SlideshowId;
  transitionFamily: TransitionFamily;
  defaultSecondsPerPhoto: number;
  highlights: boolean;
};
export type OutroSettings = {
  designId: OutroId;
  fields: ShowField[];
  message: string;
  website: string;
  instagram: string;
  whatsapp: string;
  phone: string;
  portfolioUrl: string;
  portfolioSource: "dreamshooter" | "external";
  picks: string[];
};
export type ExperienceOverrides = {
  intro: Partial<IntroSettings>;
  slideshow: Partial<SlideshowSettings>;
  music: Partial<ExperienceConfig["sound"]>;
  outro: Partial<OutroSettings>;
};
export type DisplayText = {
  welcomeMessage: string | null;
  namesText: string | null;
  dateText: string | null;
};
export type ExperienceV2 = ExperienceConfig & {
  version: 2;
  templateId: string;
  overrides: ExperienceOverrides;
  displayText: DisplayText;
};
export const emptyOverrides = (): ExperienceOverrides => ({
  intro: {},
  slideshow: {},
  music: {},
  outro: {},
});
export function isV2(config: ExperienceConfig): config is ExperienceV2 {
  return (
    config.version === 2 && Boolean(config.overrides && config.displayText && config.templateId)
  );
}
export function effectiveExperience(config: ExperienceConfig) {
  const template = experienceTemplate(config.templateId);
  const overrides = config.overrides ?? emptyOverrides();
  const intro: IntroSettings = {
    designId: template.intro.designId,
    fontPairing: template.fontPairing,
    position: "middle",
    coverId: config.opening.coverId,
    show: { names: true, date: true, message: true, logo: true, studio: true },
    ...overrides.intro,
  };
  const slideshow: SlideshowSettings = {
    ...template.slideshow,
    highlights: false,
    ...overrides.slideshow,
  };
  const music = { ...config.sound, ...overrides.music };
  const track = licensedTracks.find((t) => t.id === music.trackId);
  // Legacy catalogue pads have no licensed file and cannot enter a redesigned draft.
  music.trackId = track?.id ?? "";
  const outro: OutroSettings = {
    designId: template.outro.designId,
    fields: template.outro.designId === "portfolio" ? ["logo", "studio", "message", "portfolio"] : template.outro.designId === "website" ? ["logo", "studio", "website"] : template.outro.designId === "contact" ? ["logo", "studio", "message", "instagram", "phone", "whatsapp"] : ["logo", "studio", "message"],
    message: config.outro.message,
    website: config.outro.website,
    instagram: config.outro.instagram,
    whatsapp: "",
    phone: "",
    portfolioUrl: "",
    portfolioSource: "dreamshooter",
    picks: config.outro.picks,
    ...overrides.outro,
  };
  return {
    template,
    intro,
    slideshow,
    music,
    outro,
    displayText: config.displayText ?? { welcomeMessage: null, namesText: null, dateText: null },
  };
}
/** Draft-only migration. The original fields and every published snapshot remain intact. */
export function migrateExperience(config: ExperienceConfig, ctx: StudioContext): ExperienceV2 {
  if (isV2(config)) return config;
  const ids: Record<string, string> = {
    "golden-reveal": "golden-reveal",
    editorial: "luxury-editorial",
    film: "film-memories",
    monogram: "ivory-elegance",
    petal: "floral-grace",
    curtain: "golden-reveal",
  };
  const styles: Record<string, SlideshowId> = {
    cinematic: "cinematic",
    editorial: "editorial",
    romantic: "soft",
    story: "film",
    celebration: "pairs",
    classic: "minimal",
    royal: "framed",
  };
  const transitions: Record<string, TransitionFamily> = {
    crossfade: "crossfade",
    zoom: "zoom",
    blur: "blur",
    slide: "slide",
    wipe: "light",
    dip: "crossfade",
  };
  return {
    ...config,
    version: 2,
    templateId: ids[config.opening.templateId] ?? "golden-reveal",
    displayText: {
      namesText: null,
      dateText: null,
      welcomeMessage:
        config.opening.message === `Welcome to the wedding of ${ctx.names}`
          ? null
          : config.opening.message,
    },
    overrides: {
      intro: {
        coverId: config.opening.coverId,
        position: config.opening.position,
        show: {
          names: config.opening.show.names,
          date: config.opening.show.date,
          message: config.opening.show.message,
          logo: config.opening.show.logo,
          studio: config.opening.show.studio,
        },
      },
      slideshow: {
        styleId: styles[config.slideshow.styleId] ?? "cinematic",
        ...(transitions[config.slideshow.transition]
          ? { transitionFamily: transitions[config.slideshow.transition] }
          : {}),
      },
      music: {
        ...config.sound,
        trackId: "",
        mode: config.sound.customUrl
          ? config.sound.voiceUrl
            ? "both"
            : "music"
          : config.sound.voiceUrl
            ? "voice"
            : "none",
      },
      outro: {
        ...(config.outro.enabled ? {} : { designId: "none" as const }),
        message: config.outro.message,
        website: config.outro.website,
        instagram: config.outro.instagram,
        picks: [...config.outro.picks],
        fields: [
          "logo",
          "studio",
          "message",
          ...(config.outro.show.instagram ? ["instagram" as const] : []),
          ...(config.outro.show.website ? ["website" as const] : []),
          ...(config.outro.show.phone ? ["phone" as const] : []),
        ],
      },
    },
  };
}
export function createRedesign(config: ExperienceConfig): ExperienceV2 {
  return {
    ...config,
    version: 2,
    templateId: "golden-reveal",
    displayText: { welcomeMessage: null, namesText: null, dateText: null },
    overrides: emptyOverrides(),
    sound: { ...config.sound, trackId: "", mode: "none" },
  };
}
export function setSection<K extends keyof ExperienceOverrides>(
  config: ExperienceV2,
  section: K,
  patch: ExperienceOverrides[K],
): ExperienceV2 {
  return {
    ...config,
    overrides: { ...config.overrides, [section]: { ...config.overrides[section], ...patch } },
  };
}
export function isCustomised(config: ExperienceV2): boolean {
  return (
    Object.values(config.overrides).some((v) => Object.keys(v).length > 0) ||
    Object.values(config.displayText).some((v) => v !== null)
  );
}
export function applyTemplate(config: ExperienceV2, id: string, keepWording = true): ExperienceV2 {
  if (!experienceTemplate(id).built || experienceTemplate(id).id !== id) return config;
  const old = effectiveExperience(config);
  const overrides = emptyOverrides();
  if (keepWording) {
    if (config.overrides.intro.coverId !== undefined) overrides.intro.coverId = config.overrides.intro.coverId;
    if (config.overrides.intro.show) overrides.intro.show = { ...config.overrides.intro.show };
    const { designId: _designId, ...wordingAndContact } = config.overrides.outro;
    overrides.outro = { ...wordingAndContact };
    // Voice is personal wording, not the template soundtrack.
    if (old.music.voiceUrl) overrides.music = {
      voiceUrl: old.music.voiceUrl,
      voiceName: old.music.voiceName,
      voiceSeconds: old.music.voiceSeconds,
      voicePeaks: old.music.voicePeaks,
      trimStart: old.music.trimStart,
      trimEnd: old.music.trimEnd,
      voiceVolume: old.music.voiceVolume,
    };
  }
  return {
    ...config,
    templateId: id,
    overrides,
    displayText: keepWording
      ? { ...config.displayText }
      : { welcomeMessage: null, namesText: null, dateText: null },
    sound: {
      ...config.sound,
      mode: keepWording && old.music.voiceUrl ? "voice" : "none",
      trackId: "",
      customUrl: "",
      customName: "",
      voiceUrl: keepWording ? old.music.voiceUrl : "",
      voiceName: keepWording ? old.music.voiceName : "",
      voiceSeconds: keepWording ? old.music.voiceSeconds : 0,
      voicePeaks: keepWording ? old.music.voicePeaks : [],
      trimStart: keepWording ? old.music.trimStart : 0,
      trimEnd: keepWording ? old.music.trimEnd : 0,
    },
    outro: keepWording
      ? config.outro
      : {
          ...config.outro,
          message: "Thank you for letting us tell your story.",
          website: "",
          instagram: "",
          picks: [],
        },
  };
}
export const eligiblePhotos = (photos: StudioPhoto[]) =>
  photos.filter((p) => !p.hidden && !p.private);
export function redesignedOrder(config: ExperienceConfig, photos: StudioPhoto[]): string[] {
  const eligible = eligiblePhotos(photos);
  const e = effectiveExperience(config);
  if (!e.slideshow.highlights) return eligible.map((p) => p.id);
  const favourites = eligible.filter((p) => p.favourite);
  if (favourites.length) return favourites.map((p) => p.id);
  const max = Math.max(
    1,
    Math.floor(
      (300 - (e.intro.designId === "none" ? 0 : 10) - (e.outro.designId === "none" ? 0 : 8)) / 2.5,
    ),
  );
  if (eligible.length <= max) return eligible.map((p) => p.id);
  return Array.from(
    { length: max },
    (_, i) => eligible[Math.round((i * (eligible.length - 1)) / (max - 1))]?.id,
  ).filter((id): id is string => Boolean(id));
}
export function secondsPerPhoto(config: ExperienceConfig, count: number): number {
  const e = effectiveExperience(config);
  const fixed = (e.intro.designId === "none" ? 0 : 10) + (e.outro.designId === "none" ? 0 : 8);
  return Math.max(
    2.5,
    Math.min(e.slideshow.defaultSecondsPerPhoto, (300 - fixed) / Math.max(1, count)),
  );
}
export function redesignedTimeline(config: ExperienceConfig, count: number) {
  const e = effectiveExperience(config);
  const opening = e.intro.designId === "none" ? 0 : 10;
  const outro = e.outro.designId === "none" ? 0 : 8;
  const slideshow = count * secondsPerPhoto(config, count);
  return { opening, slideshow, outro, total: opening + slideshow + outro };
}
export function eventBoundaries(
  order: string[],
  photos: StudioPhoto[],
  opening: number,
  seconds: number,
) {
  const byId = new Map(photos.map((p) => [p.id, p]));
  return order.flatMap((id, i) => {
    const event = byId.get(id)?.event;
    return event && (i === 0 || event !== byId.get(order[i - 1] ?? "")?.event)
      ? [{ event, time: opening + i * seconds, index: i }]
      : [];
  });
}
export function safeContact(
  value: string,
  kind: "website" | "instagram" | "whatsapp" | "phone",
): string | null {
  if (!value.trim()) return null;
  if (kind === "phone" || kind === "whatsapp") {
    const digits = value.replace(/[^\d+]/g, "");
    if (!/^\+?\d{7,15}$/.test(digits)) return null;
    return kind === "phone" ? `tel:${digits}` : `https://wa.me/${digits.replace("+", "")}`;
  }
  const text =
    kind === "instagram" && /^@?[\w.]+$/.test(value)
      ? `https://www.instagram.com/${value.replace("@", "")}/`
      : value;
  try {
    const u = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    return (u.protocol === "https:" || u.protocol === "http:") &&
      u.hostname.includes(".") &&
      !u.username &&
      !u.password
      ? u.href
      : null;
  } catch {
    return null;
  }
}
export function audioEnvelope(
  time: number,
  total: number,
  fadeIn: boolean,
  fadeOut: boolean,
): number {
  return Math.max(0, Math.min(1, fadeIn ? time / 2 : 1, fadeOut ? (total - time) / 2 : 1));
}
