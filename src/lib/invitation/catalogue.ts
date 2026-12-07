/**
 * The invitation template catalogue: exactly 90 templates (Website 30, Card 40, Video 20).
 * Every filter and search reads this metadata, so it is the single source of truth.
 * Templates with a `recipe` are fully built; the rest show "Coming soon" and can't be picked.
 */
import type { Recipe } from "./parts";

export type InviteFormat = "website" | "card" | "video";

export const styleTags = ["Luxury", "Royal", "Minimal", "Modern", "Traditional", "Romantic", "Floral", "Editorial", "Islamic", "Indian Traditional", "Destination", "Creative"] as const;
export const openingTags = ["Cinematic", "Animated envelope", "Bismillah", "Photo reveal", "Video", "Text reveal", "Floral reveal", "None"] as const;
export const photoTags = ["Couple photo required", "Couple photo optional", "Works without photo", "Illustration", "Typography only"] as const;
export const animationTags = ["Cinematic", "Smooth", "Scroll", "Parallax", "Animated typography", "Minimal", "None"] as const;
export const colourTags = ["Gold", "Ivory", "White", "Black", "Burgundy", "Green", "Pastel", "Custom"] as const;
export const cultureTags = ["Muslim/Nikah", "Hindu", "Christian", "Interfaith", "General Indian", "International"] as const;

export type StyleTag = (typeof styleTags)[number];
export type OpeningTag = (typeof openingTags)[number];
export type PhotoTag = (typeof photoTags)[number];
export type AnimationTag = (typeof animationTags)[number];
export type ColourTag = (typeof colourTags)[number];
export type CultureTag = (typeof cultureTags)[number];

/** Editable text lines. Data slots (names, date, time, venue…) fill from the shared wedding details. */
export const slotIds = ["monogram", "blessing", "intro", "partner1", "surname1", "connector", "partner2", "surname2", "invite", "date", "time", "venue", "address", "closing", "rsvp", "parents", "message", "headline"] as const;
export type SlotId = (typeof slotIds)[number];

/** Website content blocks, in the brief's order. */
export const blockIds = ["opening", "intro", "names", "family", "message", "date", "countdown", "events", "venue", "story", "gallery", "music", "rsvp", "credit", "closing", "wishes"] as const;
export type BlockId = (typeof blockIds)[number];

/** Video scenes. */
export const sceneIds = ["opening", "names", "date", "events", "venue", "closing"] as const;
export type SceneId = (typeof sceneIds)[number];

export const toolIds = ["details", "events", "wording", "photos", "design", "extras", "rsvp"] as const;
export type ToolId = (typeof toolIds)[number];

export type PhotoSlot = { id: string; label: string; required: boolean };

export type TemplateMeta = {
  id: string;
  format: InviteFormat;
  name: string;
  category: string;
  styles: StyleTag[];
  opening: OpeningTag;
  photo: PhotoTag;
  animation: AnimationTag;
  colours: ColourTag[];
  cultures: CultureTag[];
  keywords: string[];
  /** Higher is more popular (stable demo ordering until real usage data exists). */
  popularity: number;
  /** Higher is newer. */
  added: number;
  /** Present only on fully built templates. */
  recipe?: Recipe;
  /** Palettes the template allows (custom accent is always allowed on top). */
  palettes: string[];
  typePairs: string[];
  tools: ToolId[];
  slots: SlotId[];
  blocks: BlockId[];
  scenes: SceneId[];
  photoSlots: PhotoSlot[];
  /** Template wording used until the couple writes their own. */
  wording: Partial<Record<SlotId, string>>;
  aspect: "9:16" | "16:9" | "1:1" | "5:7";
};

type Def = {
  name: string;
  styles: StyleTag[];
  opening: OpeningTag;
  photo: PhotoTag;
  animation: AnimationTag;
  colours: ColourTag[];
  cultures?: CultureTag[];
  keywords?: string[];
};

const ALL_CULTURES: CultureTag[] = ["International", "General Indian", "Interfaith"];

function slug(name: string): string {
  return name.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

const prefix: Record<InviteFormat, string> = { website: "web", card: "card", video: "video" };

const defaults: Record<InviteFormat, Pick<TemplateMeta, "tools" | "slots" | "blocks" | "scenes" | "photoSlots" | "aspect">> = {
  website: {
    tools: ["details", "events", "wording", "photos", "design"],
    slots: ["monogram", "intro", "partner1", "connector", "partner2", "invite", "date", "time", "venue", "address", "message", "closing", "parents"],
    blocks: ["opening", "intro", "names", "family", "message", "date", "countdown", "events", "venue", "credit", "closing"],
    scenes: [],
    photoSlots: [{ id: "hero", label: "Cover photo", required: false }],
    aspect: "16:9",
  },
  card: {
    tools: ["details", "wording", "design"],
    slots: ["monogram", "intro", "partner1", "connector", "partner2", "invite", "date", "time", "venue", "address", "closing"],
    blocks: [],
    scenes: [],
    photoSlots: [],
    aspect: "5:7",
  },
  video: {
    tools: ["details", "events", "wording", "photos", "design"],
    slots: ["headline", "intro", "partner1", "connector", "partner2", "invite", "date", "time", "venue", "address", "closing"],
    blocks: [],
    scenes: ["opening", "names", "date", "events", "venue", "closing"],
    photoSlots: [{ id: "hero", label: "Couple photo", required: false }],
    aspect: "9:16",
  },
};

let order = 0;
function build(format: InviteFormat, category: string, defs: Def[]): TemplateMeta[] {
  return defs.map((d) => {
    order += 1;
    const base = defaults[format];
    return {
      id: `${prefix[format]}-${slug(d.name)}`,
      format,
      name: d.name,
      category,
      styles: d.styles,
      opening: d.opening,
      photo: d.photo,
      animation: d.animation,
      colours: d.colours,
      cultures: d.cultures ?? ALL_CULTURES,
      keywords: d.keywords ?? [],
      popularity: ((order * 37) % 97) + 1,
      added: order,
      palettes: [],
      typePairs: [],
      tools: [...base.tools],
      slots: [...base.slots],
      blocks: [...base.blocks],
      scenes: [...base.scenes],
      photoSlots: base.photoSlots.map((p) => ({ ...p })),
      wording: {},
      aspect: base.aspect,
    };
  });
}

const NIKAH: CultureTag[] = ["Muslim/Nikah"];
const INDIAN: CultureTag[] = ["Hindu", "General Indian"];

const website: TemplateMeta[] = [
  ...build("website", "Luxury & Editorial", [
    { name: "Ivory Elegance", styles: ["Luxury", "Editorial", "Minimal"], opening: "Text reveal", photo: "Couple photo optional", animation: "Smooth", colours: ["Ivory", "Gold"], keywords: ["classic", "elegant", "serif"] },
    { name: "Noir Luxe", styles: ["Luxury", "Modern"], opening: "Cinematic", photo: "Couple photo required", animation: "Cinematic", colours: ["Black", "Gold"], keywords: ["dark", "black tie"] },
    { name: "The Editorial", styles: ["Editorial", "Modern"], opening: "Photo reveal", photo: "Couple photo required", animation: "Parallax", colours: ["White"], keywords: ["magazine", "fashion"] },
  ]),
  ...build("website", "Royal & Heritage", [
    { name: "Royal Palace", styles: ["Royal", "Luxury"], opening: "Cinematic", photo: "Couple photo optional", animation: "Cinematic", colours: ["Gold", "Burgundy"], keywords: ["palace", "grand"] },
    { name: "Mughal Romance", styles: ["Royal", "Romantic", "Traditional"], opening: "Floral reveal", photo: "Couple photo optional", animation: "Parallax", colours: ["Gold", "Green"], cultures: ["Muslim/Nikah", "General Indian"], keywords: ["mughal", "jharokha", "arch"] },
    { name: "Heritage Gold", styles: ["Royal", "Traditional"], opening: "Text reveal", photo: "Works without photo", animation: "Smooth", colours: ["Gold", "Ivory"], keywords: ["heritage", "regal"] },
  ]),
  ...build("website", "Floral & Botanical", [
    { name: "Floral Romance", styles: ["Floral", "Romantic"], opening: "Floral reveal", photo: "Couple photo optional", animation: "Smooth", colours: ["Pastel", "White"], keywords: ["roses", "blush"] },
    { name: "Garden Story", styles: ["Floral", "Romantic"], opening: "Photo reveal", photo: "Couple photo required", animation: "Scroll", colours: ["Green", "White"], keywords: ["garden", "greenery", "botanical"] },
    { name: "Bloom", styles: ["Floral", "Modern"], opening: "Floral reveal", photo: "Works without photo", animation: "Animated typography", colours: ["Pastel"], keywords: ["spring", "petals"] },
  ]),
  ...build("website", "Modern & Minimal", [
    { name: "Pure Minimal", styles: ["Minimal", "Modern"], opening: "None", photo: "Typography only", animation: "Minimal", colours: ["White"], keywords: ["simple", "clean"] },
    { name: "Modern Muse", styles: ["Modern", "Editorial"], opening: "Text reveal", photo: "Couple photo optional", animation: "Animated typography", colours: ["White", "Black"], keywords: ["contemporary"] },
    { name: "Monochrome", styles: ["Minimal", "Modern"], opening: "None", photo: "Couple photo optional", animation: "Minimal", colours: ["Black", "White"], keywords: ["black and white"] },
  ]),
  ...build("website", "Islamic & Nikah", [
    { name: "Nikah Elegance", styles: ["Islamic", "Luxury"], opening: "Bismillah", photo: "Works without photo", animation: "Smooth", colours: ["Green", "Gold"], cultures: NIKAH, keywords: ["nikah", "bismillah", "arch", "walima"] },
    { name: "Noor", styles: ["Islamic", "Minimal"], opening: "Bismillah", photo: "Typography only", animation: "Minimal", colours: ["Ivory", "Gold"], cultures: NIKAH, keywords: ["light", "crescent"] },
    { name: "Sacred Union", styles: ["Islamic", "Royal"], opening: "Cinematic", photo: "Couple photo optional", animation: "Cinematic", colours: ["Green", "Gold"], cultures: NIKAH, keywords: ["nikah", "sacred"] },
  ]),
  ...build("website", "Indian Traditional", [
    { name: "Temple Tradition", styles: ["Indian Traditional", "Traditional"], opening: "Floral reveal", photo: "Works without photo", animation: "Smooth", colours: ["Burgundy", "Gold"], cultures: INDIAN, keywords: ["temple", "muhurtham", "bells"] },
    { name: "Kerala Heritage", styles: ["Indian Traditional", "Traditional"], opening: "Text reveal", photo: "Couple photo optional", animation: "Smooth", colours: ["Ivory", "Gold"], cultures: ["Hindu", "Christian", "Muslim/Nikah", "General Indian"], keywords: ["kerala", "kasavu", "thalikettu", "nilavilakku"] },
    { name: "Festive India", styles: ["Indian Traditional", "Creative"], opening: "Cinematic", photo: "Couple photo optional", animation: "Parallax", colours: ["Burgundy", "Gold"], cultures: INDIAN, keywords: ["sangeet", "haldi", "mehendi", "colourful"] },
  ]),
  ...build("website", "Romantic & Storytelling", [
    { name: "Our Story", styles: ["Romantic", "Editorial"], opening: "Photo reveal", photo: "Couple photo required", animation: "Scroll", colours: ["Ivory"], keywords: ["timeline", "story", "journey"] },
    { name: "Storybook", styles: ["Romantic", "Creative"], opening: "Text reveal", photo: "Illustration", animation: "Animated typography", colours: ["Pastel", "Ivory"], keywords: ["fairytale", "chapters"] },
    { name: "Forever Begins", styles: ["Romantic", "Luxury"], opening: "Cinematic", photo: "Couple photo optional", animation: "Cinematic", colours: ["Ivory", "Gold"], keywords: ["forever"] },
  ]),
  ...build("website", "Destination & Outdoor", [
    { name: "Ocean Vows", styles: ["Destination", "Modern"], opening: "Photo reveal", photo: "Couple photo required", animation: "Parallax", colours: ["White", "Custom"], keywords: ["beach", "sea", "goa"] },
    { name: "Countryside", styles: ["Destination", "Floral"], opening: "Floral reveal", photo: "Couple photo optional", animation: "Smooth", colours: ["Green", "Ivory"], keywords: ["rustic", "outdoor", "barn"] },
    { name: "Tropical Escape", styles: ["Destination", "Creative"], opening: "Video", photo: "Couple photo required", animation: "Parallax", colours: ["Green", "Custom"], keywords: ["tropical", "island", "palm"] },
  ]),
  ...build("website", "Contemporary & Creative", [
    { name: "Colour Theory", styles: ["Creative", "Modern"], opening: "Text reveal", photo: "Works without photo", animation: "Animated typography", colours: ["Custom"], keywords: ["bold", "colour block"] },
    { name: "Magazine", styles: ["Editorial", "Creative"], opening: "Photo reveal", photo: "Couple photo required", animation: "Scroll", colours: ["White", "Black"], keywords: ["cover story", "vogue"] },
    { name: "Abstract Love", styles: ["Creative", "Modern"], opening: "Text reveal", photo: "Illustration", animation: "Smooth", colours: ["Pastel", "Custom"], keywords: ["shapes", "art"] },
  ]),
  ...build("website", "Cinematic & Animation", [
    { name: "The Envelope", styles: ["Romantic", "Luxury"], opening: "Animated envelope", photo: "Works without photo", animation: "Cinematic", colours: ["Burgundy", "Gold"], keywords: ["envelope", "wax seal", "letter"] },
    { name: "Grand Reveal", styles: ["Luxury", "Royal"], opening: "Cinematic", photo: "Couple photo optional", animation: "Cinematic", colours: ["Black", "Gold"], keywords: ["curtain", "drama"] },
    { name: "The Gift", styles: ["Creative", "Romantic"], opening: "Animated envelope", photo: "Works without photo", animation: "Cinematic", colours: ["Ivory", "Gold"], keywords: ["gift box", "ribbon", "unwrap"] },
  ]),
];

const card: TemplateMeta[] = [
  ...build("card", "Luxury & Premium", [
    { name: "Royal Gold", styles: ["Luxury", "Royal"], opening: "None", photo: "Typography only", animation: "None", colours: ["Gold", "Ivory"], keywords: ["gold frame", "formal"] },
    { name: "Ivory Classic", styles: ["Luxury", "Minimal"], opening: "None", photo: "Typography only", animation: "None", colours: ["Ivory"], keywords: ["classic"] },
    { name: "Velvet", styles: ["Luxury", "Modern"], opening: "None", photo: "Typography only", animation: "None", colours: ["Burgundy", "Gold"], keywords: ["velvet", "deep"] },
    { name: "Golden Frame", styles: ["Luxury", "Traditional"], opening: "None", photo: "Couple photo optional", animation: "None", colours: ["Gold"], keywords: ["frame"] },
    { name: "Signature", styles: ["Luxury", "Editorial"], opening: "None", photo: "Typography only", animation: "None", colours: ["Black", "Gold"], keywords: ["monogram"] },
  ]),
  ...build("card", "Royal & Heritage", [
    { name: "Mughal Royal", styles: ["Royal", "Traditional"], opening: "None", photo: "Illustration", animation: "None", colours: ["Gold", "Green"], cultures: ["Muslim/Nikah", "General Indian"], keywords: ["mughal", "arch"] },
    { name: "Palace", styles: ["Royal"], opening: "None", photo: "Illustration", animation: "None", colours: ["Gold", "Ivory"], keywords: ["palace"] },
    { name: "Heritage", styles: ["Royal", "Traditional"], opening: "None", photo: "Typography only", animation: "None", colours: ["Burgundy", "Gold"], keywords: ["heritage"] },
    { name: "Regal Peacock", styles: ["Royal", "Indian Traditional"], opening: "None", photo: "Illustration", animation: "None", colours: ["Green", "Gold"], cultures: INDIAN, keywords: ["peacock"] },
    { name: "Traditional Gold", styles: ["Traditional", "Royal"], opening: "None", photo: "Typography only", animation: "None", colours: ["Gold"], keywords: ["traditional"] },
  ]),
  ...build("card", "Floral & Romantic", [
    { name: "Rose Garden", styles: ["Floral", "Romantic"], opening: "None", photo: "Illustration", animation: "None", colours: ["Pastel", "White"], keywords: ["roses", "arch", "blush"] },
    { name: "Floral Border", styles: ["Floral"], opening: "None", photo: "Illustration", animation: "None", colours: ["White", "Green"], keywords: ["border"] },
    { name: "Blossom", styles: ["Floral", "Romantic"], opening: "None", photo: "Illustration", animation: "None", colours: ["Pastel"], keywords: ["cherry blossom"] },
    { name: "Pastel Flowers", styles: ["Floral", "Modern"], opening: "None", photo: "Illustration", animation: "None", colours: ["Pastel"], keywords: ["pastel"] },
    { name: "Botanical", styles: ["Floral", "Minimal"], opening: "None", photo: "Illustration", animation: "None", colours: ["Green", "White"], keywords: ["leaves", "greenery"] },
  ]),
  ...build("card", "Islamic & Nikah", [
    { name: "Noor", styles: ["Islamic", "Luxury"], opening: "None", photo: "Typography only", animation: "None", colours: ["Green", "Gold"], cultures: NIKAH, keywords: ["nikah", "bismillah", "arch", "crescent"] },
    { name: "Bismillah", styles: ["Islamic", "Minimal"], opening: "None", photo: "Typography only", animation: "None", colours: ["Ivory", "Gold"], cultures: NIKAH, keywords: ["bismillah", "calligraphy"] },
    { name: "Nikah Gold", styles: ["Islamic", "Royal"], opening: "None", photo: "Typography only", animation: "None", colours: ["Gold"], cultures: NIKAH, keywords: ["nikah"] },
    { name: "Crescent", styles: ["Islamic", "Modern"], opening: "None", photo: "Typography only", animation: "None", colours: ["Black", "Gold"], cultures: NIKAH, keywords: ["moon", "crescent"] },
    { name: "Elegant Nikah", styles: ["Islamic", "Floral"], opening: "None", photo: "Illustration", animation: "None", colours: ["White", "Gold"], cultures: NIKAH, keywords: ["walima", "nikah"] },
  ]),
  ...build("card", "Indian Traditional", [
    { name: "Kerala Heritage", styles: ["Indian Traditional", "Traditional"], opening: "None", photo: "Typography only", animation: "None", colours: ["Ivory", "Gold"], cultures: ["Hindu", "Christian", "Muslim/Nikah", "General Indian"], keywords: ["kerala", "kasavu", "nilavilakku", "thalikettu"] },
    { name: "Temple Art", styles: ["Indian Traditional"], opening: "None", photo: "Illustration", animation: "None", colours: ["Burgundy", "Gold"], cultures: INDIAN, keywords: ["temple", "muhurtham"] },
    { name: "Mandala", styles: ["Indian Traditional", "Creative"], opening: "None", photo: "Illustration", animation: "None", colours: ["Gold", "Burgundy"], cultures: INDIAN, keywords: ["mandala", "rangoli"] },
    { name: "Peacock", styles: ["Indian Traditional", "Floral"], opening: "None", photo: "Illustration", animation: "None", colours: ["Green", "Gold"], cultures: INDIAN, keywords: ["peacock"] },
    { name: "Indian Classic", styles: ["Indian Traditional", "Royal"], opening: "None", photo: "Typography only", animation: "None", colours: ["Burgundy", "Gold"], cultures: INDIAN, keywords: ["ganesha", "classic"] },
  ]),
  ...build("card", "Modern & Minimal", [
    { name: "Clean White", styles: ["Minimal", "Modern"], opening: "None", photo: "Typography only", animation: "None", colours: ["White"], keywords: ["simple", "clean", "minimal"] },
    { name: "Minimal Gold", styles: ["Minimal", "Luxury"], opening: "None", photo: "Typography only", animation: "None", colours: ["White", "Gold"], keywords: ["foil"] },
    { name: "Modern Serif", styles: ["Modern", "Editorial"], opening: "None", photo: "Typography only", animation: "None", colours: ["Ivory", "Black"], keywords: ["serif"] },
    { name: "Monochrome", styles: ["Minimal", "Modern"], opening: "None", photo: "Couple photo optional", animation: "None", colours: ["Black", "White"], keywords: ["black and white"] },
    { name: "Soft Beige", styles: ["Minimal", "Romantic"], opening: "None", photo: "Typography only", animation: "None", colours: ["Ivory"], keywords: ["beige", "neutral"] },
  ]),
  ...build("card", "Destination", [
    { name: "Beach Vows", styles: ["Destination"], opening: "None", photo: "Couple photo optional", animation: "None", colours: ["White", "Custom"], keywords: ["beach", "goa"] },
    { name: "Tropical", styles: ["Destination", "Floral"], opening: "None", photo: "Illustration", animation: "None", colours: ["Green"], keywords: ["palm", "tropical"] },
    { name: "Mountain Wedding", styles: ["Destination", "Minimal"], opening: "None", photo: "Illustration", animation: "None", colours: ["Green", "White"], keywords: ["mountain", "hills"] },
    { name: "Sunset", styles: ["Destination", "Romantic"], opening: "None", photo: "Couple photo optional", animation: "None", colours: ["Pastel", "Custom"], keywords: ["sunset"] },
    { name: "Travel Story", styles: ["Destination", "Creative"], opening: "None", photo: "Illustration", animation: "None", colours: ["Ivory"], keywords: ["passport", "travel"] },
  ]),
  ...build("card", "Creative & Illustrated", [
    { name: "Watercolour", styles: ["Creative", "Floral"], opening: "None", photo: "Illustration", animation: "None", colours: ["Pastel"], keywords: ["watercolor", "painted"] },
    { name: "Hand-drawn", styles: ["Creative"], opening: "None", photo: "Illustration", animation: "None", colours: ["White"], keywords: ["sketch", "line art"] },
    { name: "Abstract Art", styles: ["Creative", "Modern"], opening: "None", photo: "Illustration", animation: "None", colours: ["Custom"], keywords: ["abstract"] },
    { name: "Couple Illustration", styles: ["Creative", "Romantic"], opening: "None", photo: "Illustration", animation: "None", colours: ["Pastel"], keywords: ["portrait", "caricature"] },
    { name: "Storybook", styles: ["Creative", "Romantic"], opening: "None", photo: "Illustration", animation: "None", colours: ["Ivory", "Pastel"], keywords: ["fairytale"] },
  ]),
];

const video: TemplateMeta[] = [
  ...build("video", "Cinematic Luxury", [
    { name: "The Grand Reveal", styles: ["Luxury", "Royal"], opening: "Cinematic", photo: "Couple photo optional", animation: "Cinematic", colours: ["Black", "Gold"], keywords: ["cinematic opening", "letterbox", "trailer"] },
    { name: "Golden Moments", styles: ["Luxury"], opening: "Cinematic", photo: "Couple photo required", animation: "Cinematic", colours: ["Gold"], keywords: ["gold"] },
    { name: "Eternal", styles: ["Luxury", "Minimal"], opening: "Text reveal", photo: "Couple photo optional", animation: "Smooth", colours: ["Ivory", "Gold"], keywords: ["timeless"] },
  ]),
  ...build("video", "Royal & Traditional", [
    { name: "Royal Entrance", styles: ["Royal"], opening: "Cinematic", photo: "Couple photo optional", animation: "Cinematic", colours: ["Gold", "Burgundy"], keywords: ["baraat", "entrance"] },
    { name: "Heritage Wedding", styles: ["Royal", "Traditional"], opening: "Text reveal", photo: "Couple photo optional", animation: "Smooth", colours: ["Gold"], keywords: ["heritage"] },
    { name: "Regal Celebration", styles: ["Royal", "Luxury"], opening: "Cinematic", photo: "Couple photo required", animation: "Cinematic", colours: ["Burgundy", "Gold"], keywords: ["celebration"] },
  ]),
  ...build("video", "Islamic & Nikah", [
    { name: "Noor", styles: ["Islamic", "Minimal"], opening: "Bismillah", photo: "Works without photo", animation: "Smooth", colours: ["Ivory", "Gold"], cultures: NIKAH, keywords: ["nikah", "bismillah"] },
    { name: "Nikah Blessings", styles: ["Islamic", "Luxury"], opening: "Bismillah", photo: "Couple photo optional", animation: "Cinematic", colours: ["Green", "Gold"], cultures: NIKAH, keywords: ["nikah", "blessings"] },
    { name: "Sacred Moments", styles: ["Islamic", "Romantic"], opening: "Bismillah", photo: "Couple photo optional", animation: "Smooth", colours: ["White", "Gold"], cultures: NIKAH, keywords: ["walima"] },
  ]),
  ...build("video", "Floral & Romantic", [
    { name: "Blooming Love", styles: ["Floral", "Romantic"], opening: "Floral reveal", photo: "Works without photo", animation: "Smooth", colours: ["Pastel"], keywords: ["petals", "roses", "spring"] },
    { name: "Garden Romance", styles: ["Floral", "Romantic"], opening: "Photo reveal", photo: "Couple photo required", animation: "Smooth", colours: ["Green", "White"], keywords: ["garden"] },
    { name: "Petals", styles: ["Floral", "Minimal"], opening: "Floral reveal", photo: "Works without photo", animation: "Smooth", colours: ["Pastel", "White"], keywords: ["petals"] },
  ]),
  ...build("video", "Modern & Minimal", [
    { name: "Modern Love", styles: ["Modern"], opening: "Text reveal", photo: "Couple photo optional", animation: "Animated typography", colours: ["White", "Black"], keywords: ["kinetic type"] },
    { name: "Minimal Motion", styles: ["Minimal"], opening: "Text reveal", photo: "Typography only", animation: "Minimal", colours: ["White"], keywords: ["minimal"] },
  ]),
  ...build("video", "Indian Wedding", [
    { name: "Traditional Celebration", styles: ["Indian Traditional", "Traditional"], opening: "Floral reveal", photo: "Couple photo optional", animation: "Smooth", colours: ["Burgundy", "Gold"], cultures: INDIAN, keywords: ["marigold", "mehendi", "sangeet"] },
    { name: "Kerala Wedding", styles: ["Indian Traditional", "Traditional"], opening: "Text reveal", photo: "Couple photo optional", animation: "Smooth", colours: ["Ivory", "Gold"], cultures: ["Hindu", "Christian", "Muslim/Nikah", "General Indian"], keywords: ["kerala", "kasavu"] },
  ]),
  ...build("video", "Save the Date", [
    { name: "Save Our Date", styles: ["Modern", "Romantic"], opening: "Text reveal", photo: "Couple photo optional", animation: "Animated typography", colours: ["Ivory"], keywords: ["save the date"] },
    { name: "We're Getting Married", styles: ["Modern", "Creative"], opening: "Photo reveal", photo: "Couple photo required", animation: "Smooth", colours: ["White"], keywords: ["save the date", "announcement"] },
  ]),
  ...build("video", "Illustrated & Creative", [
    { name: "Illustrated Love", styles: ["Creative"], opening: "Text reveal", photo: "Illustration", animation: "Animated typography", colours: ["Pastel"], keywords: ["illustration"] },
    { name: "Watercolour Story", styles: ["Creative", "Floral"], opening: "Floral reveal", photo: "Illustration", animation: "Smooth", colours: ["Pastel"], keywords: ["watercolor"] },
  ]),
];

/* ---------- First built batch: each a different layout, opening, ornament, type and motion ---------- */

type Built = Partial<TemplateMeta> & { recipe: Recipe; palettes: string[]; typePairs: string[] };

const builtBatch: Record<string, Built> = {
  // Cards
  "card-royal-gold": {
    recipe: { layout: "frame", opening: "none", ornament: "gold-frame", type: "royal", palette: "ivory-gold", motion: "Minimal" },
    palettes: ["ivory-gold", "noir-gold", "burgundy", "emerald"], typePairs: ["royal", "cormorant", "marcellus"],
    slots: ["monogram", "intro", "partner1", "surname1", "connector", "partner2", "surname2", "invite", "date", "time", "venue", "address", "closing"],
    wording: { intro: "Together with their families", invite: "request the honour of your presence at their wedding", closing: "Reception to follow" },
  },
  "card-rose-garden": {
    recipe: { layout: "botanical", opening: "none", ornament: "floral", type: "script", palette: "blush", motion: "Minimal" },
    palettes: ["blush", "pastel", "white-gold", "sage"], typePairs: ["script", "great-vibes", "cormorant"],
    wording: { intro: "With joy in our hearts", connector: "and", invite: "joyfully invite you to celebrate their wedding", closing: "Dinner, drinks and dancing to follow" },
  },
  "card-noor": {
    recipe: { layout: "arch", opening: "bismillah", ornament: "islamic-arch", type: "cormorant", palette: "emerald", motion: "Minimal" },
    palettes: ["emerald", "ivory-gold", "noir-gold", "white-gold"], typePairs: ["cormorant", "royal", "marcellus"],
    slots: ["blessing", "intro", "partner1", "connector", "partner2", "invite", "date", "time", "venue", "address", "closing", "parents"],
    wording: { blessing: "بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ", intro: "With the blessings of Allah", connector: "&", invite: "request the pleasure of your company at their Nikah", closing: "Walima to follow" },
  },
  "card-kerala-heritage": {
    recipe: { layout: "kasavu", opening: "none", ornament: "kasavu", type: "marcellus", palette: "kasavu", motion: "Minimal" },
    palettes: ["kasavu", "ivory-gold", "temple"], typePairs: ["marcellus", "cormorant", "royal"],
    slots: ["blessing", "intro", "partner1", "connector", "partner2", "invite", "date", "time", "venue", "address", "closing", "parents"],
    wording: { blessing: "Shubha Muhurtham", intro: "With the blessings of our parents", connector: "weds", invite: "solicit your gracious presence at the wedding", closing: "Sadya lunch to follow" },
  },
  "card-clean-white": {
    recipe: { layout: "minimal", opening: "none", ornament: "minimal-rule", type: "bodoni", palette: "white-gold", motion: "Minimal" },
    palettes: ["white-gold", "mono", "champagne", "ocean", "terracotta"], typePairs: ["bodoni", "italiana", "playfair"],
    slots: ["monogram", "partner1", "connector", "partner2", "invite", "date", "time", "venue", "address", "closing"],
    wording: { connector: "&", invite: "are getting married", closing: "Celebration to follow" },
  },
  // Websites
  "web-ivory-elegance": {
    recipe: { layout: "classic-site", opening: "typography", ornament: "minimal-rule", type: "cormorant", palette: "ivory-gold", motion: "Elegant" },
    palettes: ["ivory-gold", "champagne", "white-gold", "sage"], typePairs: ["cormorant", "playfair", "italiana"],
    wording: { intro: "Together with their families", invite: "invite you to celebrate their wedding", message: "We would be honoured to have you with us as we begin our forever.", closing: "With love and gratitude" },
  },
  "web-nikah-elegance": {
    recipe: { layout: "arch-site", opening: "bismillah", ornament: "islamic-arch", type: "royal", palette: "emerald", motion: "Elegant" },
    palettes: ["emerald", "noir-gold", "ivory-gold"], typePairs: ["royal", "cormorant", "marcellus"],
    slots: ["blessing", "intro", "partner1", "connector", "partner2", "invite", "date", "time", "venue", "address", "message", "closing", "parents"],
    wording: { blessing: "بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ", intro: "With the blessings of Allah", connector: "&", invite: "request the pleasure of your company at their Nikah", message: "And among His signs is that He created for you mates, that you may find tranquillity in them.", closing: "Jazakallah khair for celebrating with us" },
  },
  "web-the-envelope": {
    recipe: { layout: "envelope-site", opening: "envelope", ornament: "floral", type: "script", palette: "burgundy", motion: "Cinematic" },
    palettes: ["burgundy", "ivory-gold", "blush", "noir-gold"], typePairs: ["script", "great-vibes", "playfair"],
    wording: { intro: "You are invited", connector: "and", invite: "would love for you to join their wedding celebration", message: "Pour a cup of chai, open the letter, and save the date — we can't wait to celebrate with you.", closing: "See you there" },
  },
  // Videos
  "video-the-grand-reveal": {
    recipe: { layout: "cinematic-video", opening: "silk", ornament: "gold-frame", type: "royal", palette: "noir-gold", motion: "Cinematic" },
    palettes: ["noir-gold", "burgundy", "emerald"], typePairs: ["royal", "playfair", "cormorant"],
    wording: { headline: "A love story begins", intro: "Together with their families", connector: "&", invite: "invite you to their wedding", closing: "Your presence is our blessing" },
  },
  "video-blooming-love": {
    recipe: { layout: "floral-video", opening: "floral", ornament: "petals", type: "great-vibes", palette: "blush", motion: "Subtle" },
    palettes: ["blush", "pastel", "sage", "white-gold"], typePairs: ["great-vibes", "script", "cormorant"],
    wording: { headline: "Save the date", intro: "Two hearts, one love", connector: "and", invite: "are getting married", closing: "Can't wait to celebrate with you" },
  },
};

function applyBuilt(list: TemplateMeta[]): TemplateMeta[] {
  return list.map((t) => {
    const b = builtBatch[t.id];
    return b ? { ...t, ...b } : t;
  });
}

export const templates: TemplateMeta[] = [...applyBuilt(website), ...applyBuilt(card), ...applyBuilt(video)];

export const formatInfo: Record<InviteFormat, { label: string; noun: string; blurb: string }> = {
  website: { label: "Website", noun: "website", blurb: "A cinematic invitation page with events, map, RSVP and wishes." },
  card: { label: "Card", noun: "card", blurb: "A printable, shareable card with live, editable wording." },
  video: { label: "Video", noun: "video", blurb: "A short scene-by-scene invitation that plays from a link." },
};

export function templatesFor(format: InviteFormat): TemplateMeta[] {
  return templates.filter((t) => t.format === format);
}

export function templateById(id: string): TemplateMeta | undefined {
  return templates.find((t) => t.id === id);
}

export function isBuilt(t: TemplateMeta): t is TemplateMeta & { recipe: Recipe } {
  return Boolean(t.recipe);
}

/* ---------- Search, filters, sort ---------- */

export type TemplateSort = "recommended" | "popular" | "newest" | "az" | "cinematic" | "minimal";
export const sortOptions: { id: TemplateSort; label: string }[] = [
  { id: "recommended", label: "Recommended" },
  { id: "popular", label: "Popular" },
  { id: "newest", label: "Newest" },
  { id: "az", label: "A–Z" },
  { id: "cinematic", label: "Cinematic first" },
  { id: "minimal", label: "Minimal first" },
];

export type TemplateFilters = {
  q: string;
  style: string[];
  opening: string[];
  photo: string[];
  animation: string[];
  colour: string[];
  culture: string[];
  sort: TemplateSort;
};

export const filterGroups = [
  { key: "style", label: "Style", values: styleTags },
  { key: "opening", label: "Opening", values: openingTags },
  { key: "photo", label: "Photo need", values: photoTags },
  { key: "animation", label: "Animation", values: animationTags },
  { key: "colour", label: "Colour", values: colourTags },
  { key: "culture", label: "Cultural style", values: cultureTags },
] as const;
export type FilterKey = (typeof filterGroups)[number]["key"];

export const emptyFilters: TemplateFilters = { q: "", style: [], opening: [], photo: [], animation: [], colour: [], culture: [], sort: "recommended" };

export function activeFilterCount(f: TemplateFilters): number {
  return f.style.length + f.opening.length + f.photo.length + f.animation.length + f.colour.length + f.culture.length;
}

const photoSynonyms: Record<PhotoTag, string> = {
  "Couple photo required": "couple photo required with photo",
  "Couple photo optional": "couple photo optional with or without photo",
  "Works without photo": "works without couple photo no photo without photo",
  Illustration: "illustration illustrated artwork without couple photo",
  "Typography only": "typography only text only without couple photo no photo",
};

const cultureSynonyms: Partial<Record<CultureTag, string>> = {
  "Muslim/Nikah": "muslim nikah islamic walima",
  Hindu: "hindu muhurtham",
  Christian: "christian church",
  "General Indian": "indian desi",
};

/** Everything a guest of the catalogue might type: name, style, category, motion, opening, culture, keywords. */
export function searchText(t: TemplateMeta): string {
  return [
    t.name,
    t.category,
    formatInfo[t.format].label,
    ...t.styles,
    `${t.opening} opening`,
    t.opening === "Cinematic" ? "cinematic opening" : "",
    t.animation,
    `${t.animation} animation`,
    photoSynonyms[t.photo],
    ...t.colours,
    ...t.cultures.map((c) => `${c} ${cultureSynonyms[c] ?? ""}`),
    ...t.keywords,
    "wedding invitation",
  ]
    .join(" ")
    .toLocaleLowerCase();
}

export function matchesQuery(t: TemplateMeta, query: string): boolean {
  const q = query.trim().toLocaleLowerCase();
  if (!q) return true;
  const text = searchText(t);
  if (text.includes(q)) return true;
  return q.split(/\s+/).every((word) => text.includes(word));
}

function inGroup(selected: string[], values: readonly string[]): boolean {
  return selected.length === 0 || selected.some((s) => values.includes(s));
}

/** Filters combine: any value within a group, every group must match. */
export function filterTemplates(list: TemplateMeta[], f: TemplateFilters): TemplateMeta[] {
  return list.filter(
    (t) =>
      matchesQuery(t, f.q) &&
      inGroup(f.style, t.styles) &&
      inGroup(f.opening, [t.opening]) &&
      inGroup(f.photo, [t.photo]) &&
      inGroup(f.animation, [t.animation]) &&
      inGroup(f.colour, t.colours) &&
      inGroup(f.culture, t.cultures),
  );
}

const isCinematic = (t: TemplateMeta) => t.opening === "Cinematic" || t.animation === "Cinematic";
const isMinimal = (t: TemplateMeta) => t.styles.includes("Minimal") || t.animation === "Minimal";

/**
 * Recommended: built templates first, then those matching the wedding's own tags
 * (e.g. "Nikah", "Kerala"), then popularity. Tags only help discovery; nothing is hidden.
 */
export function sortTemplates(list: TemplateMeta[], sort: TemplateSort, weddingTags: string[] = []): TemplateMeta[] {
  const tags = weddingTags.map((t) => t.toLocaleLowerCase());
  const affinity = (t: TemplateMeta) => {
    const text = searchText(t);
    return tags.filter((tag) => text.includes(tag)).length;
  };
  const byPop = (a: TemplateMeta, b: TemplateMeta) => b.popularity - a.popularity;
  const flag = (fn: (t: TemplateMeta) => boolean) => (a: TemplateMeta, b: TemplateMeta) => Number(fn(b)) - Number(fn(a));
  const copy = [...list];
  switch (sort) {
    case "popular":
      return copy.sort(byPop);
    case "newest":
      return copy.sort((a, b) => b.added - a.added);
    case "az":
      return copy.sort((a, b) => a.name.localeCompare(b.name));
    case "cinematic":
      return copy.sort((a, b) => flag(isCinematic)(a, b) || byPop(a, b));
    case "minimal":
      return copy.sort((a, b) => flag(isMinimal)(a, b) || byPop(a, b));
    default:
      return copy.sort((a, b) => flag(isBuilt)(a, b) || affinity(b) - affinity(a) || byPop(a, b));
  }
}

/* ---------- URL state ---------- */

export type LibrarySearch = { format?: string; t?: string; q?: string; style?: string; opening?: string; photo?: string; animation?: string; colour?: string; culture?: string; sort?: string };

const listOf = (value: string | undefined, allowed: readonly string[]) => (value ? value.split(",").filter((v) => allowed.includes(v)) : []);

export function filtersFromSearch(s: LibrarySearch): TemplateFilters {
  const sort = sortOptions.some((o) => o.id === s.sort) ? (s.sort as TemplateSort) : "recommended";
  return {
    q: s.q ?? "",
    style: listOf(s.style, styleTags),
    opening: listOf(s.opening, openingTags),
    photo: listOf(s.photo, photoTags),
    animation: listOf(s.animation, animationTags),
    colour: listOf(s.colour, colourTags),
    culture: listOf(s.culture, cultureTags),
    sort,
  };
}

export function filtersToSearch(f: TemplateFilters): Omit<LibrarySearch, "format" | "t"> {
  const out: Omit<LibrarySearch, "format" | "t"> = {};
  if (f.q) out.q = f.q;
  if (f.style.length) out.style = f.style.join(",");
  if (f.opening.length) out.opening = f.opening.join(",");
  if (f.photo.length) out.photo = f.photo.join(",");
  if (f.animation.length) out.animation = f.animation.join(",");
  if (f.colour.length) out.colour = f.colour.join(",");
  if (f.culture.length) out.culture = f.culture.join(",");
  if (f.sort !== "recommended") out.sort = f.sort;
  return out;
}

export function isFormat(value: unknown): value is InviteFormat {
  return value === "website" || value === "card" || value === "video";
}
