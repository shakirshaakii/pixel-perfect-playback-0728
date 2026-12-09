/**
 * Website template DNA: the reusable parts every photographer-website template is composed from.
 * A template is a choice of one variant per part, never a recolour. Pure data; renderers live in
 * src/components/site/render/. Palettes and type pairings are shared with the Invitation Studio.
 */
import { palettes as invitePalettes, typePairs as inviteTypePairs, type Palette, type TypePair } from "@/lib/invitation/parts";

export type HeroTag = "Full-bleed" | "Split" | "Slideshow" | "Video" | "Typographic";
export type GalleryTag = "Masonry" | "Horizontal" | "Fullscreen" | "Grid";
export type ColourTag = "Light" | "Dark" | "Warm" | "Neutral";

type Variant<T extends string = string> = { id: T; name: string; mobile: string };

export const heroVariants = [
  { id: "bleed-center", name: "Full-bleed photo, centred title", tag: "Full-bleed", mobile: "Photo fills the screen, title stays centred" },
  { id: "bleed-corner", name: "Full-bleed photo, title bottom-left", tag: "Full-bleed", mobile: "Title moves to the bottom of the photo" },
  { id: "framed", name: "Framed photo with title below", tag: "Full-bleed", mobile: "Frame narrows, title under the photo" },
  { id: "split-left", name: "Split: photo left, text right", tag: "Split", mobile: "Photo on top, text below" },
  { id: "split-right", name: "Split: text left, photo right with detail", tag: "Split", mobile: "Photo on top, detail photo hidden" },
  { id: "portrait", name: "Arched portrait with introduction", tag: "Split", mobile: "Portrait on top, introduction below" },
  { id: "slideshow", name: "Full-bleed slideshow", tag: "Slideshow", mobile: "Swipeable slides, counter at the bottom" },
  { id: "filmstrip", name: "Title over a filmstrip of photos", tag: "Slideshow", mobile: "Filmstrip scrolls sideways" },
  { id: "video", name: "Full-bleed wedding film", tag: "Video", mobile: "Film plays only after a tap" },
  { id: "letterbox", name: "Cinematic letterbox film", tag: "Video", mobile: "Letterbox opens to 4:3" },
  { id: "type-giant", name: "Giant studio name", tag: "Typographic", mobile: "Name wraps, photo below" },
  { id: "type-statement", name: "Statement sentence with photo strip", tag: "Typographic", mobile: "Statement shrinks, strip becomes 2 photos" },
] as const satisfies readonly (Variant & { tag: HeroTag })[];
export type HeroId = (typeof heroVariants)[number]["id"];

export const navVariants = [
  { id: "classic", name: "Logo left, links right", mobile: "Menu button" },
  { id: "centered", name: "Logo centred between links", mobile: "Logo centred, menu button" },
  { id: "stacked", name: "Logo above a row of links", mobile: "Logo and menu button" },
  { id: "burger", name: "Logo with a menu button only", mobile: "Same as desktop" },
  { id: "sidebar", name: "Side column with links", mobile: "Becomes a top bar with menu button" },
  { id: "overlay", name: "Transparent over the opening photo", mobile: "Menu button over the photo" },
  { id: "pill", name: "Floating rounded bar", mobile: "Compact pill with menu button" },
  { id: "anchor", name: "Numbered one-page anchors", mobile: "Menu button with section list" },
] as const satisfies readonly Variant[];
export type NavId = (typeof navVariants)[number]["id"];

export const galleryVariants = [
  { id: "masonry", name: "Masonry columns", tag: "Masonry", mobile: "2 columns" },
  { id: "mosaic", name: "Mosaic with one large feature", tag: "Masonry", mobile: "Feature on top, 2 columns below" },
  { id: "polaroid", name: "Polaroid wall with captions", tag: "Masonry", mobile: "2 polaroids per row" },
  { id: "horizontal", name: "Horizontal scrolling row", tag: "Horizontal", mobile: "Swipe row, 1.3 photos visible" },
  { id: "reel", name: "Film reel band", tag: "Horizontal", mobile: "Swipe reel" },
  { id: "stack", name: "Full-width stacked stories", tag: "Fullscreen", mobile: "Portrait crops, one per screen" },
  { id: "slider", name: "Large slider with thumbnails", tag: "Fullscreen", mobile: "Swipe slider, thumbnails hidden" },
  { id: "grid", name: "Even grid with titles", tag: "Grid", mobile: "1 column" },
  { id: "contact-sheet", name: "Contact sheet with frame numbers", tag: "Grid", mobile: "3 small columns" },
  { id: "pairs", name: "Alternating pairs", tag: "Grid", mobile: "Pairs stack" },
] as const satisfies readonly (Variant & { tag: GalleryTag })[];
export type GalleryId = (typeof galleryVariants)[number]["id"];

/** Spacing and background pattern between sections. */
export const rhythms = [
  { id: "airy", name: "Airy: generous space, alternating paper" },
  { id: "editorial", name: "Editorial: numbered sections, thin rules" },
  { id: "compact", name: "Compact: tighter space, one paper" },
  { id: "cinematic", name: "Cinematic: deep bands, full width" },
] as const;
export type RhythmId = (typeof rhythms)[number]["id"];

/** Type hierarchy: sizes, alignment and case of headings. */
export const typeScales = [
  { id: "grand", name: "Grand: large, centred", align: "center" },
  { id: "editorial", name: "Editorial: oversized, left", align: "left" },
  { id: "quiet", name: "Quiet: refined, centred", align: "center" },
  { id: "caps", name: "Capitals: tracked, left", align: "left" },
] as const;
export type TypeScaleId = (typeof typeScales)[number]["id"];

export const footerVariants = [
  { id: "columns", name: "Columns: logo, pages, contact, social" },
  { id: "minimal", name: "One quiet line" },
  { id: "statement", name: "Large “Let’s talk” with email" },
  { id: "band", name: "Inverted band, logo centred" },
  { id: "signature", name: "Photographer’s signature" },
] as const;
export type FooterId = (typeof footerVariants)[number]["id"];

export const aboutStyles = ["split", "centered", "portrait"] as const;
export const serviceStyles = ["rows", "columns", "numbered"] as const;
export const reviewStyles = ["single", "columns", "stack"] as const;
export const contactStyles = ["split", "centered", "minimal"] as const;
export type AboutStyle = (typeof aboutStyles)[number];
export type ServiceStyle = (typeof serviceStyles)[number];
export type ReviewStyle = (typeof reviewStyles)[number];
export type ContactStyle = (typeof contactStyles)[number];

/** Every section the builder knows. Essential first, then optional, as in the brief. */
export const sectionIds = [
  "hero", "about", "services", "process", "packages", "portfolio", "featured", "reviews", "contact", "enquiry", "social", "footer",
  "team", "awards", "location", "faq", "journal", "blog", "couples", "cta", "journey", "philosophy",
] as const;
export type SectionId = (typeof sectionIds)[number];

export const sectionNames: Record<SectionId, string> = {
  hero: "Hero", about: "About", services: "Services", process: "Process", packages: "Service packages", portfolio: "Portfolio",
  featured: "Featured projects", reviews: "Approved reviews", contact: "Contact info", enquiry: "Enquiry form",
  social: "Social", footer: "Footer", team: "Team", awards: "Awards", location: "Studio location", faq: "FAQ",
  journal: "Journal / wedding stories", blog: "Blog", couples: "Featured couples", cta: "Call to action",
  journey: "Journey", philosophy: "Philosophy",
};

/** Site palettes: the Invitation Studio's, plus three neutrals photographers asked for most. */
export const sitePalettes: Palette[] = [
  ...invitePalettes,
  { id: "stone", name: "Stone", bg: "#F4F2EE", surface: "#E9E5DE", ink: "#26241F", accent: "#8A7A62", soft: "#77716A" },
  { id: "charcoal", name: "Charcoal", bg: "#1A1A19", surface: "#242422", ink: "#EEEBE5", accent: "#C9B48A", soft: "#A19D95" },
  { id: "linen", name: "Linen", bg: "#FAF8F4", surface: "#F0ECE4", ink: "#2A2723", accent: "#A88A5C", soft: "#7C756C" },
];

export const paletteColour: Record<string, ColourTag> = {
  "ivory-gold": "Warm", champagne: "Warm", "noir-gold": "Dark", burgundy: "Dark", emerald: "Dark", sage: "Neutral",
  blush: "Warm", pastel: "Light", kasavu: "Warm", temple: "Dark", "white-gold": "Light", mono: "Neutral",
  ocean: "Light", terracotta: "Warm", stone: "Neutral", charcoal: "Dark", linen: "Light",
};

/** Type pairings: the Invitation Studio's, plus two for modern studio sites. */
export const siteTypePairs: TypePair[] = [
  ...inviteTypePairs,
  { id: "jost", name: "Jost · modern", display: "Jost, sans-serif", body: "Inter, sans-serif", label: "Jost, sans-serif", families: ["Jost:wght@300;400;500"] },
  { id: "fraunces", name: "Fraunces · editorial", display: "Fraunces, Georgia, serif", body: "Inter, sans-serif", label: "Inter, sans-serif", families: ["Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,400;1,9..144,300"] },
];

export function sitePaletteById(id: string): Palette {
  return sitePalettes.find((p) => p.id === id) ?? sitePalettes[0]!;
}

export function siteTypeById(id: string): TypePair {
  return siteTypePairs.find((t) => t.id === id) ?? siteTypePairs[0]!;
}

export function heroById(id: HeroId) {
  return heroVariants.find((h) => h.id === id)!;
}
export function navById(id: NavId) {
  return navVariants.find((n) => n.id === id)!;
}
export function galleryById(id: GalleryId) {
  return galleryVariants.find((g) => g.id === id)!;
}
export function scaleById(id: TypeScaleId) {
  return typeScales.find((s) => s.id === id)!;
}

/** Heroes that sit on a photo, so overlay navigation and text turn light. */
export const heroOnImage: ReadonlySet<HeroId> = new Set<HeroId>(["bleed-center", "bleed-corner", "slideshow", "video", "letterbox"]);
