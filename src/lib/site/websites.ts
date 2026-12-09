/**
 * The photographer's saved websites: pure rules only (no storage).
 * Each website keeps its own copy of the template config, so later template changes never
 * overwrite what the photographer edited.
 */
import { siteTemplateById, type SiteCategory, type SiteTemplate } from "./catalogue";
import { templateConfig, type WebsiteConfig } from "./config";
import type { SiteContent } from "./sample-content";

export type WebsiteStatus = "draft" | "published";

export type Website = {
  id: string;
  name: string;
  templateId: string;
  category: SiteCategory;
  /** The website's own editable copy (content, pages, sections, theme). */
  config: WebsiteConfig;
  customAccent: string | null;
  status: WebsiteStatus;
  slug: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export const WEBSITE_NAME_MAX = 80;
/** A draft made from the same template this recently, and never edited, is reused instead of duplicated. */
export const REUSE_DRAFT_MS = 60_000;

export function tidyWebsiteName(name: string): string {
  return name.replace(/\s+/g, " ").trim().slice(0, WEBSITE_NAME_MAX);
}

/** The name step's starting value: the studio's name when the profile has one, else the template's. */
export function suggestedWebsiteName(studioName: string, template: SiteTemplate): string {
  return tidyWebsiteName(studioName) || `${template.name} website`;
}

/**
 * The automatic name for a new website (no naming step): "{studio} website" when the Studio
 * Profile has a name, else "{template} website"; " 2", " 3"… when that name is already used.
 */
export function autoWebsiteName(studioName: string, template: SiteTemplate, taken: string[]): string {
  const studio = tidyWebsiteName(studioName);
  const base = tidyWebsiteName(`${studio || template.name} website`);
  const used = new Set(taken.map((n) => n.trim().toLowerCase()));
  if (!used.has(base.toLowerCase())) return base;
  for (let n = 2; ; n++) {
    const next = `${base.slice(0, WEBSITE_NAME_MAX - String(n).length - 1)} ${n}`;
    if (!used.has(next.toLowerCase())) return next;
  }
}

/** A new website's starting copy: the template config with the given content, never shared with the catalogue. */
export function websiteConfig(template: SiteTemplate, content: SiteContent): WebsiteConfig {
  const config = templateConfig(template, content);
  // New websites open with the one-time "Choose your colours" step.
  config.theme.colourStepDone = false;
  return config;
}

export function isUntouched(w: Website): boolean {
  return w.status === "draft" && w.updatedAt === w.createdAt;
}

/** The untouched draft from this template made within the last minute, if any. */
export function reusableDraft(list: Website[], templateId: string, now: number): Website | null {
  return list.find((w) => w.templateId === templateId && isUntouched(w) && now - Date.parse(w.createdAt) >= 0 && now - Date.parse(w.createdAt) < REUSE_DRAFT_MS) ?? null;
}

/** "Name (copy)", then "Name (copy 2)", … never clashing with an existing name. */
export function copyName(name: string, taken: string[]): string {
  const base = `${name} (copy)`;
  if (!taken.includes(base)) return base.slice(0, WEBSITE_NAME_MAX);
  for (let n = 2; ; n++) {
    const next = `${name} (copy ${n})`;
    if (!taken.includes(next)) return next.slice(0, WEBSITE_NAME_MAX);
  }
}

export function templateNameOf(w: Website): string {
  return siteTemplateById(w.templateId)?.name ?? w.config.name;
}

/** Content has changed from what was saved: compares the editable parts only. */
export function sameConfig(a: WebsiteConfig, b: WebsiteConfig): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

// ---------- Simple editor fields ----------

export type ContentField = { key: string; label: string; multiline?: boolean; get: (c: SiteContent) => string; set: (c: SiteContent, v: string) => SiteContent };

export const contentFields: ContentField[] = [
  { key: "studio", label: "Studio name", get: (c) => c.studio, set: (c, v) => ({ ...c, studio: v }) },
  { key: "photographer", label: "Photographer name", get: (c) => c.photographer, set: (c, v) => ({ ...c, photographer: v }) },
  { key: "location", label: "Where you work", get: (c) => c.location, set: (c, v) => ({ ...c, location: v }) },
  { key: "hero.heading", label: "Main heading", get: (c) => c.hero.heading, set: (c, v) => ({ ...c, hero: { ...c.hero, heading: v } }) },
  { key: "hero.subtitle", label: "Supporting text", multiline: true, get: (c) => c.hero.subtitle, set: (c, v) => ({ ...c, hero: { ...c.hero, subtitle: v } }) },
  { key: "hero.button", label: "Button label", get: (c) => c.hero.button, set: (c, v) => ({ ...c, hero: { ...c.hero, button: v } }) },
  { key: "intro", label: "Introduction", multiline: true, get: (c) => c.intro, set: (c, v) => ({ ...c, intro: v }) },
  { key: "bio", label: "About you", multiline: true, get: (c) => c.bio, set: (c, v) => ({ ...c, bio: v }) },
  { key: "email", label: "Email", get: (c) => c.email, set: (c, v) => ({ ...c, email: v }) },
  { key: "phone", label: "Phone", get: (c) => c.phone, set: (c, v) => ({ ...c, phone: v }) },
  { key: "whatsapp", label: "WhatsApp number", get: (c) => c.whatsapp, set: (c, v) => ({ ...c, whatsapp: v }) },
  { key: "address", label: "Studio address", multiline: true, get: (c) => c.address, set: (c, v) => ({ ...c, address: v }) },
  { key: "instagram", label: "Instagram", get: (c) => c.instagram, set: (c, v) => ({ ...c, instagram: v }) },
];

export function withContent(config: WebsiteConfig, content: SiteContent): WebsiteConfig {
  return { ...config, content };
}

// ---------- Undo / redo ----------

export type History<T> = { past: T[]; present: T; future: T[] };
export const HISTORY_LIMIT = 50;

export function historyOf<T>(present: T): History<T> {
  return { past: [], present, future: [] };
}
export function commit<T>(h: History<T>, next: T): History<T> {
  return { past: [...h.past, h.present].slice(-HISTORY_LIMIT), present: next, future: [] };
}
/** Replace the present without a new undo step (typing in the same field). */
export function amend<T>(h: History<T>, next: T): History<T> {
  return { ...h, present: next };
}
export function undo<T>(h: History<T>): History<T> {
  const prev = h.past.at(-1);
  return prev === undefined ? h : { past: h.past.slice(0, -1), present: prev, future: [h.present, ...h.future] };
}
export function redo<T>(h: History<T>): History<T> {
  const next = h.future[0];
  return next === undefined ? h : { past: [...h.past, h.present], present: next, future: h.future.slice(1) };
}

// ---------- Sections list ----------

/** Plain-language names for the Sections list (no technical terms). */
export const sectionLabel: Record<string, string> = {
  hero: "Opening", about: "About", services: "Services", portfolio: "Portfolio", reviews: "Kind words",
  process: "How it works", contact: "Contact", featured: "Featured stories", packages: "Packages",
  journey: "Journey", philosophy: "Philosophy", awards: "Recognition", footer: "Footer",
};
/** Always shown: a website needs its opening and footer. */
export const lockedSections = new Set(["hero", "footer"]);

export function toggleSection(config: WebsiteConfig, sectionId: string, visible: boolean): WebsiteConfig {
  if (lockedSections.has(sectionId)) return config;
  return { ...config, sections: config.sections.map((s) => (s.id === sectionId ? { ...s, visible } : s)) };
}
