/**
 * The photographer's saved websites: pure rules only (no storage).
 * Each website keeps its own copy of the template config, so later template changes never
 * overwrite what the photographer edited.
 */
import { siteTemplateById, type SiteCategory, type SiteTemplate } from "./catalogue";
import { templateConfig, type WebsiteConfig, type WebsiteSection } from "./config";
import { footerVariants, galleryVariants, heroVariants, type SectionId } from "./dna";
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
  { key: "philosophy", label: "Your philosophy", multiline: true, get: (c) => c.philosophy, set: (c, v) => ({ ...c, philosophy: v }) },
  { key: "instagram", label: "Instagram", get: (c) => c.instagram, set: (c, v) => ({ ...c, instagram: v }) },
];

export function withContent(config: WebsiteConfig, content: SiteContent): WebsiteConfig {
  return { ...config, content };
}

// ---------- Undo / redo ----------

export type History<T> = { past: T[]; present: T; future: T[] };
export const HISTORY_LIMIT = 100;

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

// ---------- Section editing (editor canvas, Sections panel, inspector) ----------

/** Sections the "Add section" picker offers: drawn by the renderer and filled only with labelled sample text, never invented reviews or awards. */
export const addableSections: SectionId[] = ["about", "services", "process", "packages", "portfolio", "featured", "philosophy", "contact"];

/** Layout choices the renderer really draws, per section type. */
export const sectionLayouts: Partial<Record<SectionId, { id: string; label: string }[]>> = {
  hero: heroVariants.map((v) => ({ id: v.id, label: v.name })),
  portfolio: galleryVariants.map((v) => ({ id: v.id, label: v.name })),
  footer: footerVariants.map((v) => ({ id: v.id, label: v.name })),
  about: [{ id: "split", label: "Photo beside text" }, { id: "centered", label: "Centred text" }, { id: "portrait", label: "Portrait with text" }],
  services: [{ id: "rows", label: "Rows" }, { id: "columns", label: "Columns" }, { id: "numbered", label: "Numbered" }],
  process: [{ id: "rows", label: "Rows" }, { id: "columns", label: "Columns" }, { id: "numbered", label: "Numbered" }],
  reviews: [{ id: "single", label: "One at a time" }, { id: "columns", label: "Side by side" }, { id: "stack", label: "Stacked" }],
  contact: [{ id: "split", label: "Two columns" }, { id: "centered", label: "Centred" }, { id: "minimal", label: "Minimal" }],
};

export function pageSectionsOf(config: WebsiteConfig, pageId: string): WebsiteSection[] {
  const page = config.pages.find((p) => p.id === pageId) ?? config.pages[0];
  return config.sections.filter((s) => page?.sections.includes(s.id));
}

/** The words a section shows: the site's words with this section's own overrides on top. */
export function sectionContent(config: WebsiteConfig, sectionId: string): SiteContent {
  const s = config.sections.find((x) => x.id === sectionId);
  return { ...config.content, ...s?.content };
}

/** Store words on one section only, so a duplicated section can say something different. */
export function setSectionContent(config: WebsiteConfig, sectionId: string, patch: Partial<SiteContent>): WebsiteConfig {
  return { ...config, sections: config.sections.map((s) => (s.id === sectionId ? { ...s, content: { ...s.content, ...patch } } : s)) };
}

export function setSectionVariant(config: WebsiteConfig, sectionId: string, variant: string): WebsiteConfig {
  const s = config.sections.find((x) => x.id === sectionId);
  if (!s || !sectionLayouts[s.type]?.some((l) => l.id === variant)) return config;
  return { ...config, sections: config.sections.map((x) => (x.id === sectionId ? { ...x, variant } : x)) };
}

/** Move a section to a new place among the page's movable sections; the opening stays first and the footer last. */
export function moveSectionTo(config: WebsiteConfig, pageId: string, sectionId: string, toIndex: number): WebsiteConfig {
  if (lockedSections.has(sectionId)) return config;
  const movable = pageSectionsOf(config, pageId).filter((s) => !lockedSections.has(s.id)).map((s) => s.id);
  const from = movable.indexOf(sectionId);
  if (from < 0) return config;
  const to = Math.max(0, Math.min(movable.length - 1, toIndex));
  if (to === from) return config;
  const order = [...movable];
  order.splice(from, 1);
  order.splice(to, 0, sectionId);
  // Rewrite the global order only in the slots this page's movable sections occupy.
  const slots = new Set(movable);
  const byId = new Map(config.sections.map((s) => [s.id, s]));
  let i = 0;
  const sections = config.sections.map((s) => (slots.has(s.id) ? byId.get(order[i++] ?? "") ?? s : s));
  return { ...config, sections };
}

export function moveSection(config: WebsiteConfig, pageId: string, sectionId: string, dir: -1 | 1): WebsiteConfig {
  const movable = pageSectionsOf(config, pageId).filter((s) => !lockedSections.has(s.id)).map((s) => s.id);
  return moveSectionTo(config, pageId, sectionId, movable.indexOf(sectionId) + dir);
}

function freshId(config: WebsiteConfig, type: string): string {
  const used = new Set(config.sections.map((s) => s.id));
  for (let n = 2; ; n++) if (!used.has(`${type}-${n}`)) return `${type}-${n}`;
}

/** Insert a section right after another, in the global order and on every page that shows the other. */
function insertAfter(config: WebsiteConfig, afterId: string, section: WebsiteSection, pageId?: string): WebsiteConfig {
  const at = config.sections.findIndex((s) => s.id === afterId);
  const sections = [...config.sections];
  sections.splice(at < 0 ? sections.length - 1 : at + 1, 0, section);
  const pages = config.pages.map((p) => {
    if (pageId ? p.id !== pageId : !p.sections.includes(afterId)) return p;
    const list = [...p.sections];
    const i = list.indexOf(afterId);
    list.splice(i < 0 ? Math.max(0, list.length - 1) : i + 1, 0, section.id);
    return { ...p, sections: list };
  });
  return { ...config, sections, pages };
}

export function duplicateSection(config: WebsiteConfig, sectionId: string): { config: WebsiteConfig; id: string | null } {
  const s = config.sections.find((x) => x.id === sectionId);
  if (!s || lockedSections.has(sectionId)) return { config, id: null };
  const copy: WebsiteSection = JSON.parse(JSON.stringify({ ...s, id: freshId(config, s.type) })) as WebsiteSection;
  return { config: insertAfter(config, sectionId, copy), id: copy.id };
}

export function deleteSection(config: WebsiteConfig, sectionId: string): WebsiteConfig {
  if (lockedSections.has(sectionId) || !config.sections.some((s) => s.id === sectionId)) return config;
  return {
    ...config,
    sections: config.sections.filter((s) => s.id !== sectionId),
    pages: config.pages.map((p) => ({ ...p, sections: p.sections.filter((id) => id !== sectionId) })),
    navigation: config.navigation.filter((n) => n.sectionId !== sectionId),
  };
}

/** Add a section of a type after another on one page; it starts with the site's words (shown as sample until edited). */
export function addSection(config: WebsiteConfig, pageId: string, type: SectionId, afterId: string): { config: WebsiteConfig; id: string | null } {
  if (!addableSections.includes(type)) return { config, id: null };
  const page = pageSectionsOf(config, pageId);
  const after = lockedSections.has(afterId) && afterId === "footer" ? page.filter((s) => s.id !== "footer").at(-1)?.id ?? "hero" : afterId;
  const id = config.sections.some((s) => s.id === type) ? freshId(config, type) : type;
  const variant = sectionLayouts[type]?.[0]?.id ?? (type === "featured" ? config.dna.gallery : "rows");
  return { config: insertAfter(config, after, { id, type, variant, visible: true, content: {} }, pageId), id };
}
