/**
 * The photographer-website catalogue: exactly 48 templates in four categories
 * (Business 14, Portfolio 14, One-Page 10, Personal Brand 10). Each is a DNA config
 * from dna.ts. `built` marks templates that render completely and can be chosen; unbuilt ones are hidden.
 */
import {
  galleryById,
  heroById,
  navById,
  paletteColour,
  sitePaletteById,
  type AboutStyle,
  type ColourTag,
  type ContactStyle,
  type FooterId,
  type GalleryId,
  type GalleryTag,
  type HeroId,
  type HeroTag,
  type NavId,
  type ReviewStyle,
  type RhythmId,
  type SectionId,
  type ServiceStyle,
  type TypeScaleId,
} from "./dna";

export const siteCategories = [
  { id: "business", name: "Business", long: "Business Website", prefix: "biz", structure: "Multi-page: Home, About, Services, Portfolio, Contact" },
  { id: "portfolio", name: "Portfolio", long: "Portfolio Website", prefix: "port", structure: "Gallery-led, with a page per wedding story" },
  { id: "one-page", name: "One-Page", long: "One-Page Website", prefix: "one", structure: "One scroll with anchor navigation" },
  { id: "brand", name: "Personal Brand", long: "Personal Brand Website", prefix: "brand", structure: "Portrait, biography, journey, philosophy, signature work, achievements" },
] as const;
export type SiteCategory = (typeof siteCategories)[number]["id"];

export const siteStyles = ["Luxury", "Classic", "Modern", "Editorial", "Cinematic", "Minimal", "Traditional", "Destination"] as const;
export type SiteStyle = (typeof siteStyles)[number];

export type TemplateDNA = {
  hero: HeroId;
  nav: NavId;
  gallery: GalleryId;
  rhythm: RhythmId;
  scale: TypeScaleId;
  type: string;
  footer: FooterId;
  palette: string;
  about: AboutStyle;
  services: ServiceStyle;
  reviews: ReviewStyle;
  contact: ContactStyle;
};

export type SiteTemplate = {
  id: string;
  name: string;
  category: SiteCategory;
  dna: TemplateDNA;
  /** Default section order on the home page (footer always closes the page). */
  sections: SectionId[];
  /** Sections this template can show; others keep their data with "Not displayed in this template." */
  supported: SectionId[];
  /** Navigation entries: pages for multi-page sites, anchors for one-page. */
  pages: string[];
  styles: SiteStyle[];
  colour: ColourTag;
  keywords: string[];
  /** Higher is newer. */
  added: number;
  /** Recommended order (lower first) until real usage data exists. */
  rank: number;
  /** Only built templates are listed and can be chosen. */
  built: boolean;
};

const base: Record<SiteCategory, { sections: SectionId[]; supported: SectionId[]; pages: string[] }> = {
  business: {
    sections: ["hero", "about", "services", "packages", "portfolio", "reviews", "contact"],
    supported: ["hero", "about", "services", "packages", "portfolio", "featured", "reviews", "contact", "enquiry", "social", "footer", "team", "awards", "location", "faq", "journal", "blog", "couples", "cta"],
    pages: ["Home", "About", "Services", "Portfolio", "Contact"],
  },
  portfolio: {
    sections: ["hero", "portfolio", "featured", "about", "reviews", "contact"],
    supported: ["hero", "about", "services", "portfolio", "featured", "reviews", "contact", "enquiry", "social", "footer", "awards", "journal", "couples", "cta"],
    pages: ["Work", "Stories", "About", "Contact"],
  },
  "one-page": {
    sections: ["hero", "about", "portfolio", "services", "reviews", "contact"],
    supported: ["hero", "about", "services", "packages", "portfolio", "reviews", "contact", "enquiry", "social", "footer", "faq", "cta", "location"],
    pages: ["About", "Work", "Services", "Kind words", "Contact"],
  },
  brand: {
    sections: ["hero", "about", "journey", "philosophy", "portfolio", "awards", "reviews", "contact"],
    supported: ["hero", "about", "journey", "philosophy", "portfolio", "featured", "awards", "reviews", "services", "contact", "enquiry", "social", "footer", "journal", "cta"],
    pages: ["About", "Journey", "Work", "Contact"],
  },
};

type Row = [
  name: string,
  hero: HeroId,
  nav: NavId,
  gallery: GalleryId,
  rhythm: RhythmId,
  scale: TypeScaleId,
  type: string,
  footer: FooterId,
  palette: string,
  /** about/services/reviews/contact */
  sections: `${AboutStyle}/${ServiceStyle}/${ReviewStyle}/${ContactStyle}`,
  styles: SiteStyle[],
  extra?: { add?: SectionId[]; keywords?: string[] },
];

const rows: Record<SiteCategory, Row[]> = {
  business: [
    ["Atelier", "bleed-center", "centered", "masonry", "airy", "grand", "cormorant", "columns", "ivory-gold", "split/rows/single/split", ["Luxury", "Classic"], { add: ["awards"], keywords: ["timeless", "fine art"] }],
    ["Maison Lumière", "framed", "stacked", "mosaic", "airy", "grand", "royal", "signature", "champagne", "centered/columns/single/centered", ["Luxury"], { add: ["team"], keywords: ["french", "couture"] }],
    ["The Studio House", "split-left", "classic", "grid", "compact", "caps", "jost", "columns", "stone", "split/columns/columns/split", ["Modern"], { add: ["faq"], keywords: ["team", "studio"] }],
    ["Gilded Frame", "framed", "classic", "pairs", "airy", "grand", "playfair", "band", "noir-gold", "centered/numbered/single/centered", ["Luxury"], { keywords: ["gold", "black"] }],
    ["Heritage Studio", "split-right", "stacked", "polaroid", "airy", "quiet", "marcellus", "signature", "kasavu", "portrait/rows/stack/split", ["Traditional", "Classic"], { add: ["location"], keywords: ["kerala", "heritage", "family"] }],
    ["Cinema House", "letterbox", "overlay", "slider", "cinematic", "caps", "italiana", "band", "charcoal", "split/columns/single/minimal", ["Cinematic"], { keywords: ["films", "videography"] }],
    ["Aperture & Vow", "slideshow", "pill", "masonry", "editorial", "editorial", "fraunces", "statement", "white-gold", "centered/numbered/columns/split", ["Modern", "Editorial"], { add: ["journal"] }],
    ["Classic Portrait Co.", "bleed-corner", "classic", "grid", "compact", "quiet", "cormorant", "minimal", "linen", "split/rows/columns/centered", ["Classic"], { keywords: ["portraits", "family"] }],
    ["Modern Collective", "type-statement", "burger", "horizontal", "compact", "caps", "jost", "statement", "mono", "centered/columns/stack/minimal", ["Modern", "Minimal"], { add: ["team"], keywords: ["collective", "team"] }],
    ["Editorial Studio", "type-giant", "classic", "mosaic", "editorial", "editorial", "bodoni", "columns", "linen", "split/numbered/single/split", ["Editorial"], { add: ["journal"], keywords: ["magazine", "vogue"] }],
    ["Destination Atelier", "video", "overlay", "horizontal", "cinematic", "grand", "italiana", "band", "ocean", "centered/rows/columns/centered", ["Destination", "Luxury"], { add: ["faq"], keywords: ["travel", "beach", "abroad"] }],
    ["Minimal Studio", "split-right", "pill", "grid", "compact", "quiet", "bodoni", "minimal", "mono", "centered/rows/stack/minimal", ["Minimal"], { keywords: ["clean", "white"] }],
    ["Royal Lens", "bleed-center", "stacked", "stack", "airy", "grand", "royal", "signature", "burgundy", "portrait/numbered/single/centered", ["Luxury", "Traditional"], { add: ["awards"], keywords: ["royal", "palace", "maroon"] }],
    ["Evergreen Studio", "filmstrip", "classic", "masonry", "airy", "quiet", "fraunces", "columns", "sage", "split/columns/columns/split", ["Classic", "Destination"], { add: ["cta"], keywords: ["garden", "outdoor", "green"] }],
  ],
  portfolio: [
    ["Gallery Noir", "bleed-center", "sidebar", "masonry", "cinematic", "caps", "italiana", "minimal", "noir-gold", "split/rows/single/minimal", ["Luxury", "Cinematic"], { keywords: ["dark", "black"] }],
    ["Fullscreen Story", "bleed-corner", "overlay", "stack", "cinematic", "editorial", "playfair", "minimal", "charcoal", "centered/rows/single/minimal", ["Cinematic", "Editorial"], { keywords: ["story", "immersive"] }],
    ["Masonry Light", "type-statement", "classic", "masonry", "airy", "quiet", "cormorant", "columns", "white-gold", "split/rows/columns/centered", ["Minimal", "Classic"], { keywords: ["bright", "airy"] }],
    ["Horizontal Reel", "filmstrip", "burger", "horizontal", "compact", "caps", "jost", "minimal", "linen", "centered/rows/stack/minimal", ["Modern"], { keywords: ["side scroll"] }],
    ["Editorial Grid", "type-giant", "classic", "grid", "editorial", "editorial", "bodoni", "statement", "stone", "split/numbered/single/split", ["Editorial"], { add: ["journal"], keywords: ["magazine"] }],
    ["Cinematic Frames", "letterbox", "burger", "reel", "cinematic", "caps", "italiana", "band", "charcoal", "split/rows/single/minimal", ["Cinematic"], { keywords: ["film", "movie"] }],
    ["Quiet Grid", "framed", "burger", "grid", "airy", "quiet", "cormorant", "minimal", "mono", "centered/rows/single/centered", ["Minimal"], { keywords: ["calm", "simple"] }],
    ["Wedding Journal", "split-left", "stacked", "pairs", "editorial", "editorial", "fraunces", "signature", "champagne", "split/rows/stack/split", ["Editorial", "Classic"], { add: ["journal"], keywords: ["blog", "diary"] }],
    ["Stacked Stories", "slideshow", "pill", "stack", "airy", "grand", "playfair", "columns", "blush", "centered/columns/columns/centered", ["Classic"], { keywords: ["romantic", "stories"] }],
    ["Contact Sheet", "type-statement", "sidebar", "contact-sheet", "compact", "caps", "jost", "minimal", "stone", "split/rows/columns/minimal", ["Editorial", "Modern"], { keywords: ["film", "analogue", "35mm"] }],
    ["Split Showcase", "split-right", "classic", "slider", "editorial", "editorial", "playfair", "columns", "white-gold", "split/columns/single/split", ["Modern"], { keywords: ["showcase"] }],
    ["Slow Scroll", "bleed-center", "burger", "pairs", "airy", "grand", "cormorant", "signature", "sage", "portrait/rows/single/centered", ["Minimal", "Destination"], { keywords: ["slow", "calm"] }],
    ["Polaroid Wall", "split-left", "pill", "polaroid", "compact", "quiet", "great-vibes", "columns", "pastel", "centered/columns/columns/centered", ["Classic"], { keywords: ["instant", "fun", "candid"] }],
    ["Panorama", "video", "overlay", "slider", "cinematic", "grand", "italiana", "band", "ocean", "centered/rows/single/minimal", ["Destination"], { keywords: ["wide", "landscape", "travel"] }],
  ],
  "one-page": [
    ["Single Frame", "bleed-center", "anchor", "grid", "airy", "grand", "cormorant", "minimal", "ivory-gold", "split/rows/single/split", ["Classic", "Minimal"]],
    ["The Scroll", "type-statement", "anchor", "stack", "editorial", "editorial", "fraunces", "statement", "linen", "split/numbered/single/split", ["Editorial"]],
    ["Pocket Studio", "split-left", "pill", "grid", "compact", "caps", "jost", "minimal", "white-gold", "centered/columns/columns/minimal", ["Modern"], { keywords: ["small", "simple"] }],
    ["Ivory One", "framed", "anchor", "masonry", "airy", "quiet", "cormorant", "signature", "champagne", "centered/rows/single/centered", ["Luxury", "Classic"], { add: ["packages"] }],
    ["Dark Reel", "letterbox", "anchor", "reel", "cinematic", "caps", "italiana", "band", "noir-gold", "split/rows/single/minimal", ["Cinematic"], { keywords: ["films", "dark"] }],
    ["Soft Focus", "slideshow", "burger", "masonry", "airy", "quiet", "great-vibes", "signature", "blush", "portrait/columns/single/centered", ["Classic"], { add: ["faq"], keywords: ["romantic", "soft"] }],
    ["Bold Type", "type-giant", "pill", "contact-sheet", "compact", "caps", "bodoni", "statement", "mono", "split/numbered/stack/minimal", ["Modern", "Editorial"], { keywords: ["bold", "typography"] }],
    ["Golden Hour", "video", "pill", "horizontal", "cinematic", "grand", "playfair", "columns", "terracotta", "centered/rows/columns/centered", ["Destination"], { keywords: ["sunset", "warm"] }],
    ["Snapshot", "split-right", "anchor", "polaroid", "compact", "quiet", "jost", "minimal", "pastel", "split/columns/columns/split", ["Modern"], { add: ["faq"], keywords: ["quick", "casual"] }],
    ["Clean Slate", "bleed-corner", "burger", "pairs", "airy", "quiet", "bodoni", "minimal", "mono", "centered/rows/single/minimal", ["Minimal"], { keywords: ["white", "clean"] }],
  ],
  brand: [
    ["The Photographer", "portrait", "classic", "grid", "airy", "grand", "cormorant", "signature", "ivory-gold", "portrait/rows/single/split", ["Classic"]],
    ["Behind the Lens", "video", "stacked", "reel", "cinematic", "caps", "italiana", "band", "charcoal", "split/rows/single/minimal", ["Cinematic"], { keywords: ["behind the scenes", "films"] }],
    ["Signature", "type-giant", "centered", "mosaic", "editorial", "editorial", "script", "signature", "champagne", "split/numbered/single/centered", ["Luxury"], { keywords: ["script", "name"] }],
    ["My Story", "split-left", "burger", "pairs", "editorial", "editorial", "fraunces", "statement", "linen", "split/rows/stack/split", ["Editorial"], { add: ["journal"], keywords: ["story", "blog"] }],
    ["Portrait of a Photographer", "framed", "stacked", "stack", "airy", "quiet", "playfair", "columns", "white-gold", "portrait/columns/columns/centered", ["Classic", "Editorial"]],
    ["Lens & Soul", "portrait", "burger", "masonry", "airy", "quiet", "great-vibes", "signature", "sage", "centered/rows/single/centered", ["Destination"], { keywords: ["soulful", "nature"] }],
    ["The Journey", "filmstrip", "pill", "horizontal", "compact", "caps", "jost", "minimal", "terracotta", "split/columns/columns/minimal", ["Destination", "Modern"], { keywords: ["travel", "road"] }],
    ["Crafted by Hand", "split-right", "centered", "polaroid", "airy", "quiet", "marcellus", "signature", "kasavu", "portrait/rows/stack/split", ["Traditional"], { keywords: ["craft", "heritage"] }],
    ["Light Chaser", "bleed-corner", "overlay", "slider", "cinematic", "grand", "italiana", "band", "noir-gold", "split/rows/single/minimal", ["Cinematic", "Luxury"], { keywords: ["light", "golden hour"] }],
    ["Quiet Eye", "type-statement", "burger", "grid", "compact", "quiet", "bodoni", "minimal", "mono", "centered/rows/single/minimal", ["Minimal"], { keywords: ["quiet", "observational"] }],
  ],
};

function slug(name: string): string {
  return name.toLowerCase().replace(/&/g, "and").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function build(): SiteTemplate[] {
  const out: SiteTemplate[] = [];
  let added = 48;
  for (const cat of siteCategories) {
    rows[cat.id].forEach((row, index) => {
      const [name, hero, nav, gallery, rhythm, scale, type, footer, palette, secs, styles, extra] = row;
      const [about, services, reviews, contact] = secs.split("/") as [AboutStyle, ServiceStyle, ReviewStyle, ContactStyle];
      const b = base[cat.id];
      const add = (extra?.add ?? []).filter((s) => !b.sections.includes(s));
      const sections = [...b.sections.slice(0, -1), ...add, ...b.sections.slice(-1)];
      out.push({
        id: `${cat.prefix}-${slug(name)}`,
        name,
        category: cat.id,
        dna: { hero, nav, gallery, rhythm, scale, type, footer, palette, about, services, reviews, contact },
        sections,
        supported: [...new Set([...b.supported, ...add])],
        pages: b.pages,
        styles,
        colour: paletteColour[palette] ?? "Light",
        keywords: extra?.keywords ?? [],
        added: added--,
        rank: index,
        built: true,
      });
    });
  }
  return out;
}

export const siteTemplates: SiteTemplate[] = build();

/** What each website type promises, shown on the four type panels. */
export const siteCategoryCopy: Record<SiteCategory, { title: string; promise: string; forWho: string; explain: string }> = {
  business: {
    title: "Business Website", promise: "Your complete photography business online.",
    forWho: "For a multi-page site with services, portfolio, about and contact.",
    explain: "A full studio website with separate pages. You get a home page, services, portfolio, about and an enquiry-ready contact page.",
  },
  portfolio: {
    title: "Portfolio Website", promise: "Let your photography do the talking.",
    forWho: "For showcasing your best wedding work through beautiful galleries.",
    explain: "A gallery-first website. You get large galleries, featured wedding stories, a short about page and contact details.",
  },
  "one-page": {
    title: "One-Page Website", promise: "Everything important in one beautiful page.",
    forWho: "For a simple, modern site that scrolls from start to finish.",
    explain: "One complete page that scrolls. You get an introduction, selected work, services, kind words and contact, with links that glide to each part.",
  },
  brand: {
    title: "Personal Brand Website", promise: "Build a website around your name and identity.",
    forWho: "For individual photographers presenting their story, style and work.",
    explain: "A website about you as a photographer. You get your story, your philosophy, your journey, featured work and contact.",
  },
};

export function siteTemplateById(id: string | undefined): SiteTemplate | undefined {
  return id ? siteTemplates.find((t) => t.id === id) : undefined;
}

/** Templates a photographer can see and use in a category: built ones only. */
export function templatesInCategory(cat: SiteCategory): SiteTemplate[] {
  return siteTemplates.filter((t) => t.category === cat && t.built);
}

export function isSiteCategory(value: string | undefined): value is SiteCategory {
  return siteCategories.some((c) => c.id === value);
}

export function heroTag(t: SiteTemplate): HeroTag {
  return heroById(t.dna.hero).tag;
}

export function galleryTag(t: SiteTemplate): GalleryTag {
  return galleryById(t.dna.gallery).tag;
}

/** The structural identity of a template; colours and fonts are not part of it. */
export function structureKey(t: SiteTemplate): string {
  const d = t.dna;
  return [d.hero, d.nav, d.gallery, d.rhythm, d.scale, d.footer, d.about, d.services, d.reviews, d.contact].join("|");
}

/** The combination the brief forbids repeating within a category. */
export function comboKey(t: SiteTemplate): string {
  return `${t.dna.hero}+${t.dna.nav}+${t.dna.gallery}`;
}

/** Plain-language mobile rules, composed from the parts. */
export function responsiveRules(t: SiteTemplate): string {
  return [`Nav: ${navById(t.dna.nav).mobile}`, `Hero: ${heroById(t.dna.hero).mobile}`, `Gallery: ${galleryById(t.dna.gallery).mobile}`].join(" · ");
}

// ---------- Search, filters, sort ----------

export const heroTags: HeroTag[] = ["Full-bleed", "Split", "Slideshow", "Video", "Typographic"];
export const galleryTags: GalleryTag[] = ["Masonry", "Horizontal", "Fullscreen", "Grid"];
export const colourTags: ColourTag[] = ["Light", "Dark", "Warm", "Neutral"];

export type SiteFilterKey = "style" | "hero" | "gallery" | "colour";
export const siteFilterGroups: { key: SiteFilterKey; label: string; values: readonly string[] }[] = [
  { key: "style", label: "Style", values: siteStyles },
  { key: "hero", label: "Hero", values: heroTags },
  { key: "gallery", label: "Gallery", values: galleryTags },
  { key: "colour", label: "Colour", values: colourTags },
];

export type SiteSort = "recommended" | "newest" | "az";
export const siteSortOptions: { id: SiteSort; label: string }[] = [
  { id: "recommended", label: "Recommended" },
  { id: "newest", label: "Newest" },
  { id: "az", label: "A–Z" },
];

export type SiteFilters = { q: string; style: string[]; hero: string[]; gallery: string[]; colour: string[]; sort: SiteSort };
export const emptySiteFilters: SiteFilters = { q: "", style: [], hero: [], gallery: [], colour: [], sort: "recommended" };

export function activeSiteFilterCount(f: SiteFilters): number {
  return f.style.length + f.hero.length + f.gallery.length + f.colour.length;
}

function haystack(t: SiteTemplate): string {
  const pal = sitePaletteById(t.dna.palette);
  return [
    t.name, ...t.styles, heroTag(t), heroById(t.dna.hero).name, galleryTag(t), galleryById(t.dna.gallery).name,
    t.colour, pal.name, ...t.keywords,
  ].join(" ").toLowerCase();
}

/** Every word must appear in the name, style, hero, gallery, colour or keywords. */
export function matchesSiteQuery(t: SiteTemplate, q: string): boolean {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const text = haystack(t);
  return words.every((w) => text.includes(w));
}

const inGroup = (selected: string[], value: string | string[]) =>
  selected.length === 0 || (Array.isArray(value) ? selected.some((s) => value.includes(s)) : selected.includes(value));

export function filterSiteTemplates(list: SiteTemplate[], f: SiteFilters): SiteTemplate[] {
  return list.filter(
    (t) => matchesSiteQuery(t, f.q) && inGroup(f.style, t.styles) && inGroup(f.hero, heroTag(t)) && inGroup(f.gallery, galleryTag(t)) && inGroup(f.colour, t.colour),
  );
}

export function sortSiteTemplates(list: SiteTemplate[], sort: SiteSort): SiteTemplate[] {
  const copy = [...list];
  if (sort === "newest") return copy.sort((a, b) => b.added - a.added);
  if (sort === "az") return copy.sort((a, b) => a.name.localeCompare(b.name));
  return copy.sort((a, b) => Number(b.built) - Number(a.built) || a.rank - b.rank);
}

// ---------- URL search ----------

export type SiteLibrarySearch = Partial<{ view: string; cat: string; t: string; q: string; style: string; hero: string; gallery: string; colour: string; sort: string }>;

const listOf = (value: string | undefined, allowed: readonly string[]) => (value ? value.split(",").filter((v) => allowed.includes(v)) : []);

export function siteFiltersFromSearch(s: SiteLibrarySearch): SiteFilters {
  const sort = siteSortOptions.some((o) => o.id === s.sort) ? (s.sort as SiteSort) : "recommended";
  return {
    q: s.q ?? "",
    style: listOf(s.style, siteStyles),
    hero: listOf(s.hero, heroTags),
    gallery: listOf(s.gallery, galleryTags),
    colour: listOf(s.colour, colourTags),
    sort,
  };
}

export function siteFiltersToSearch(f: SiteFilters): SiteLibrarySearch {
  const out: SiteLibrarySearch = {};
  if (f.q) out.q = f.q;
  if (f.style.length) out.style = f.style.join(",");
  if (f.hero.length) out.hero = f.hero.join(",");
  if (f.gallery.length) out.gallery = f.gallery.join(",");
  if (f.colour.length) out.colour = f.colour.join(",");
  if (f.sort !== "recommended") out.sort = f.sort;
  return out;
}
