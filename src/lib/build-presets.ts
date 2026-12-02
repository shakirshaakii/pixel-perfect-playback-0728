/** Preset data for the Build workspace. Every tool is "pick a card first", so presets live here as data. */

export type LanguageId = "en" | "ar" | "ml" | "hi" | "ur" | "ta" | "in";

export const languages: { id: LanguageId; label: string; rtl: boolean }[] = [
  { id: "en", label: "English", rtl: false },
  { id: "ar", label: "العربية", rtl: true },
  { id: "ml", label: "മലയാളം", rtl: false },
  { id: "hi", label: "हिन्दी", rtl: false },
  { id: "ur", label: "اردو", rtl: true },
  { id: "ta", label: "தமிழ்", rtl: false },
  { id: "in", label: "Other Indian", rtl: false },
];

export type LockupLayout =
  | "ampersand"
  | "stacked"
  | "script-caps"
  | "inline"
  | "monogram"
  | "framed"
  | "date-stack"
  | "hairline"
  | "arch"
  | "badge";

export type Lockup = {
  id: string;
  name: string;
  language: LanguageId;
  font: string;
  accentFont: string;
  layout: LockupLayout;
  word: string;
  rtl: boolean;
  tracking: number;
  scale: number;
};

const layouts: { layout: LockupLayout; name: string; tracking: number; scale: number }[] = [
  { layout: "ampersand", name: "Gold ampersand", tracking: 0.02, scale: 1 },
  { layout: "script-caps", name: "Script over caps", tracking: 0.3, scale: 1 },
  { layout: "date-stack", name: "Stacked date", tracking: 0.18, scale: 0.95 },
  { layout: "stacked", name: "Stacked names", tracking: 0.04, scale: 1 },
  { layout: "monogram", name: "Monogram", tracking: 0.25, scale: 0.9 },
  { layout: "framed", name: "Framed", tracking: 0.12, scale: 0.9 },
  { layout: "hairline", name: "Hairline", tracking: 0.35, scale: 0.85 },
  { layout: "inline", name: "One line", tracking: 0.06, scale: 0.95 },
  { layout: "arch", name: "Ornament", tracking: 0.1, scale: 1 },
  { layout: "badge", name: "Badge", tracking: 0.28, scale: 0.85 },
];

/** Ten font pairs per language: [main font, accent font, word]. */
const languageFonts: Record<LanguageId, [string, string, string][]> = {
  en: [
    ["Great Vibes", "Cormorant Garamond", "Together forever"],
    ["Pinyon Script", "Cinzel", "The wedding of"],
    ["Cormorant Garamond", "Cormorant Garamond", "Save the date"],
    ["Playfair Display", "Manrope", "Together with their families"],
    ["Cinzel", "Cormorant Garamond", "Est."],
    ["Italiana", "Manrope", "Our wedding"],
    ["Bodoni Moda", "Manrope", "Forever begins"],
    ["Parisienne", "Marcellus", "Two hearts"],
    ["Allura", "Cormorant Garamond", "A love story"],
    ["Marcellus", "Manrope", "Wedding day"],
  ],
  ar: [
    ["Amiri", "Amiri", "زفاف"],
    ["Aref Ruqaa", "Amiri", "عقد قران"],
    ["Reem Kufi", "Cairo", "ليلة العمر"],
    ["Scheherazade New", "Lateef", "زفاف سعيد"],
    ["Lateef", "Amiri", "معاً للأبد"],
    ["Cairo", "Cairo", "زفاف"],
    ["Marhey", "Tajawal", "فرحتنا"],
    ["Harmattan", "Amiri", "حفل الزفاف"],
    ["Tajawal", "Reem Kufi", "يوم العمر"],
    ["Mada", "Amiri", "زفاف"],
  ],
  ml: [
    ["Manjari", "Manjari", "വിവാഹം"],
    ["Chilanka", "Gayathri", "ശുഭ വിവാഹം"],
    ["Gayathri", "Manjari", "ഒന്നായി"],
    ["Noto Serif Malayalam", "Manjari", "മംഗല്യം"],
    ["Baloo Chettan 2", "Gayathri", "വിവാഹം"],
    ["Anek Malayalam", "Manjari", "കല്യാണം"],
    ["Noto Sans Malayalam", "Noto Serif Malayalam", "ശുഭ മുഹൂർത്തം"],
    ["Manjari", "Chilanka", "എന്നെന്നും"],
    ["Gayathri", "Noto Serif Malayalam", "വിവാഹം"],
    ["Chilanka", "Manjari", "പ്രണയം"],
  ],
  hi: [
    ["Tiro Devanagari Hindi", "Tiro Devanagari Hindi", "शुभ विवाह"],
    ["Yatra One", "Martel", "विवाह"],
    ["Rozha One", "Martel", "सात फेरे"],
    ["Kalam", "Tiro Devanagari Hindi", "शुभ विवाह"],
    ["Amita", "Martel", "मंगल परिणय"],
    ["Eczar", "Martel", "शादी"],
    ["Martel", "Tiro Devanagari Hindi", "विवाह"],
    ["Sura", "Yatra One", "हमेशा साथ"],
    ["Khand", "Martel", "शुभ विवाह"],
    ["Tiro Devanagari Hindi", "Kalam", "परिणय"],
  ],
  ur: [
    ["Noto Nastaliq Urdu", "Noto Nastaliq Urdu", "شادی"],
    ["Gulzar", "Noto Nastaliq Urdu", "نکاح"],
    ["Amiri", "Gulzar", "شادی مبارک"],
    ["Lateef", "Noto Nastaliq Urdu", "ہمیشہ ساتھ"],
    ["Mirza", "Amiri", "نکاح"],
    ["Aref Ruqaa", "Gulzar", "شادی"],
    ["Scheherazade New", "Noto Nastaliq Urdu", "ولیمہ"],
    ["Noto Nastaliq Urdu", "Amiri", "بارات"],
    ["Gulzar", "Lateef", "شادی"],
    ["Amiri", "Noto Nastaliq Urdu", "محبت"],
  ],
  ta: [
    ["Arima", "Mukta Malar", "திருமணம்"],
    ["Meera Inimai", "Catamaran", "கல்யாணம்"],
    ["Kavivanar", "Mukta Malar", "திருமண விழா"],
    ["Noto Serif Tamil", "Hind Madurai", "திருமணம்"],
    ["Catamaran", "Arima", "என்றென்றும்"],
    ["Mukta Malar", "Noto Serif Tamil", "மங்கலம்"],
    ["Baloo Thambi 2", "Mukta Malar", "திருமணம்"],
    ["Hind Madurai", "Arima", "இணைந்தோம்"],
    ["Pavanam", "Catamaran", "திருமணம்"],
    ["Anek Tamil", "Noto Serif Tamil", "காதல்"],
  ],
  in: [
    ["Ramaraja", "Mallanna", "వివాహం"],
    ["Baloo Tamma 2", "Noto Serif Kannada", "ಮದುವೆ"],
    ["Tiro Bangla", "Hind Siliguri", "শুভ বিবাহ"],
    ["Martel", "Tiro Devanagari Marathi", "शुभ विवाह"],
    ["Rasa", "Hind Vadodara", "શુભ લગ્ન"],
    ["Baloo Paaji 2", "Mukta Mahee", "ਵਿਆਹ"],
    ["Mallanna", "Ramaraja", "పెళ్లి"],
    ["Noto Serif Kannada", "Baloo Tamma 2", "ವಿವಾಹ"],
    ["Hind Siliguri", "Tiro Bangla", "বিয়ে"],
    ["Hind Vadodara", "Rasa", "લગ્ન"],
  ],
};

export const lockups: Lockup[] = languages.flatMap((language) =>
  (languageFonts[language.id] ?? []).map(([font, accentFont, word], index) => {
    const variant = layouts[index % layouts.length]!;
    return {
      id: `${language.id}-${index + 1}`,
      name: variant.name,
      language: language.id,
      font,
      accentFont,
      layout: variant.layout,
      word,
      rtl: language.rtl,
      tracking: language.rtl ? 0 : variant.tracking,
      scale: variant.scale,
    };
  }),
);

export function findLockup(id: string): Lockup {
  return lockups.find((lockup) => lockup.id === id) ?? lockups[0]!;
}

/** 100+ Google Fonts for the "All fonts" library. */
export const googleFonts: string[] = [
  "Abril Fatface", "Alex Brush", "Alegreya", "Alice", "Allura", "Amatic SC", "Amiri", "Antic Didone",
  "Arapey", "Aref Ruqaa", "Arima", "Arizonia", "Baloo 2", "Baskervville", "Bellefair", "Bodoni Moda",
  "Bona Nova", "Brygada 1918", "Buda", "Cairo", "Caveat", "Cardo", "Castoro", "Catamaran", "Charm",
  "Chilanka", "Cinzel", "Cinzel Decorative", "Comfortaa", "Cookie", "Cormorant", "Cormorant Garamond",
  "Cormorant Infant", "Cormorant SC", "Corinthia", "Crimson Pro", "Crimson Text", "DM Serif Display",
  "Dancing Script", "Della Respira", "EB Garamond", "Eczar", "Fanwood Text", "Fraunces", "Gayathri",
  "Gilda Display", "Gloock", "Great Vibes", "Gulzar", "Gwendolyn", "Hind Madurai", "Imperial Script",
  "Inter", "Italiana", "Josefin Sans", "Jost", "Julius Sans One", "Kalam", "Kaushan Script", "Lateef",
  "Libre Baskerville", "Libre Caslon Display", "Lora", "Lustria", "Manjari", "Manrope", "Marcellus",
  "Marcellus SC", "Martel", "Meddon", "Monsieur La Doulaise", "Montserrat", "Mrs Saint Delafield",
  "Mukta Malar", "Noto Nastaliq Urdu", "Noto Serif Display", "Noto Serif Malayalam", "Noto Serif Tamil",
  "Old Standard TT", "Oranienbaum", "Parisienne", "Petit Formal Script", "Pinyon Script", "Playfair Display",
  "Playfair Display SC", "Poiret One", "Pompiere", "Prata", "Quattrocento", "Raleway", "Reem Kufi",
  "Rochester", "Rosarivo", "Rouge Script", "Rozha One", "Sacramento", "Satisfy", "Scheherazade New",
  "Sorts Mill Goudy", "Spectral", "Tajawal", "Tangerine", "Tenor Sans", "Tiro Devanagari Hindi",
  "Trirong", "Unna", "Vidaloka", "WindSong", "Yatra One", "Yeseva One", "Zilla Slab",
];

export const textSwatches: { name: string; value: string }[] = [
  { name: "Ivory", value: "#FBF6EC" },
  { name: "White", value: "#FFFFFF" },
  { name: "Charcoal", value: "#2B2622" },
  { name: "Gold", value: "#C8A97E" },
  { name: "Antique gold", value: "#A5865A" },
  { name: "Blush", value: "#E8BFB5" },
  { name: "Rose", value: "#B76E79" },
  { name: "Sage", value: "#9CAF94" },
  { name: "Forest", value: "#3F5443" },
  { name: "Navy", value: "#22304A" },
  { name: "Burgundy", value: "#6E2533" },
  { name: "Champagne", value: "#E9DCC4" },
];

export const BRAND_COLOUR = "#B79A6B";

export type GridStyle = "masonry" | "clean" | "story" | "large";
export type TemplateTag = "Minimal" | "Dark" | "Traditional" | "Colourful";

export type Template = {
  id: string;
  name: string;
  tags: TemplateTag[];
  bg: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  displayFont: string;
  bodyFont: string;
  grid: GridStyle;
  radius: number;
  gap: number;
};

const t = (
  id: string, name: string, tags: TemplateTag[], bg: string, surface: string, text: string,
  muted: string, accent: string, displayFont: string, bodyFont: string, grid: GridStyle, radius: number, gap: number,
): Template => ({ id, name, tags, bg, surface, text, muted, accent, displayFont, bodyFont, grid, radius, gap });

export const templates: Template[] = [
  t("ivory", "Ivory", ["Minimal"], "#FBF8F3", "#FFFFFF", "#2B2622", "#6F665F", "#B79A6B", "Cormorant Garamond", "Manrope", "masonry", 12, 8),
  t("heritage-gold", "Heritage Gold", ["Traditional"], "#F6EEDC", "#FFF9EC", "#3B2A17", "#7A6446", "#B08A3E", "Cinzel", "Cormorant Garamond", "clean", 4, 8),
  t("noir", "Noir", ["Dark", "Minimal"], "#0F0E0D", "#1A1816", "#F3EDE4", "#A39A90", "#C8A97E", "Bodoni Moda", "Manrope", "large", 0, 4),
  t("blush", "Blush", ["Colourful"], "#FBF0EE", "#FFFFFF", "#4A2E2E", "#8E6B68", "#C9897F", "Playfair Display", "Manrope", "masonry", 16, 10),
  t("sage", "Sage", ["Colourful", "Minimal"], "#F1F3EC", "#FFFFFF", "#2F3A2E", "#66735F", "#7E9373", "Cormorant Garamond", "Jost", "clean", 12, 8),
  t("editorial", "Editorial", ["Minimal"], "#FFFFFF", "#F5F3F0", "#111111", "#666666", "#111111", "Playfair Display", "Inter", "story", 0, 16),
  t("monogram", "Monogram", ["Traditional", "Minimal"], "#F7F4EF", "#FFFFFF", "#22304A", "#5E6880", "#22304A", "Cinzel", "Manrope", "clean", 8, 8),
  t("mehendi", "Mehendi", ["Traditional", "Colourful"], "#F4F0D9", "#FFFBEA", "#3E4A1F", "#6E7444", "#C27A1B", "Yeseva One", "Manrope", "masonry", 12, 8),
  t("sunset", "Sunset", ["Colourful"], "#FCEEE4", "#FFF8F2", "#4A2A1E", "#8C6151", "#D9784E", "DM Serif Display", "Manrope", "large", 16, 10),
  t("pearl", "Pearl", ["Minimal"], "#F4F4F2", "#FFFFFF", "#2E2E33", "#73737C", "#A9A39A", "Italiana", "Manrope", "masonry", 20, 10),
  t("linen", "Linen", ["Minimal"], "#EFE9DF", "#F8F4ED", "#3A332B", "#776C5F", "#9C8466", "Cormorant", "Jost", "clean", 6, 8),
  t("midnight", "Midnight", ["Dark"], "#0E1424", "#161E33", "#E9ECF5", "#9AA3BA", "#C8A97E", "Cormorant Garamond", "Manrope", "masonry", 12, 8),
  t("rosewood", "Rosewood", ["Dark", "Traditional"], "#2A1518", "#381E22", "#F6E8E4", "#C3A39E", "#D9A88E", "Playfair Display", "Manrope", "large", 8, 8),
  t("minimal-white", "Minimal White", ["Minimal"], "#FFFFFF", "#FFFFFF", "#1C1C1C", "#7A7A7A", "#1C1C1C", "Jost", "Jost", "clean", 0, 4),
  t("magazine", "Magazine", ["Colourful"], "#F2EFE8", "#FFFFFF", "#141414", "#5C5C5C", "#B5452E", "Abril Fatface", "Inter", "story", 0, 12),
  t("film", "Film", ["Dark"], "#1B1A17", "#24221E", "#EDE6D8", "#A79E8C", "#E2B85C", "Courier Prime", "Courier Prime", "clean", 2, 6),
  t("royal", "Royal", ["Traditional", "Dark"], "#1C1530", "#271E40", "#F4EBD8", "#BBA98A", "#D4AF37", "Cinzel Decorative", "Cormorant Garamond", "masonry", 8, 8),
  t("garden", "Garden", ["Colourful"], "#EEF3EA", "#FFFFFF", "#24361F", "#5F7356", "#6C8E4E", "Parisienne", "Manrope", "masonry", 18, 10),
  t("coastal", "Coastal", ["Colourful", "Minimal"], "#EEF4F6", "#FFFFFF", "#1F3440", "#5A7280", "#5D8AA0", "Marcellus", "Manrope", "large", 14, 10),
  t("classic", "Classic", ["Traditional"], "#F8F5F0", "#FFFFFF", "#2B2622", "#6F665F", "#8C7248", "EB Garamond", "EB Garamond", "clean", 4, 8),
];

export function findTemplate(id: string): Template {
  return templates.find((template) => template.id === id) ?? templates[0]!;
}

export const gridStyles: { id: GridStyle; name: string }[] = [
  { id: "masonry", name: "Masonry" },
  { id: "clean", name: "Clean grid" },
  { id: "story", name: "Story" },
  { id: "large", name: "Large" },
];

export type ReviewStyle = "classic" | "minimal" | "card";
export const reviewStyles: { id: ReviewStyle; name: string }[] = [
  { id: "classic", name: "Classic" },
  { id: "minimal", name: "Minimal" },
  { id: "card", name: "Card" },
];

export type CoverLayout = "centered" | "left" | "split" | "full" | "frame" | "stripe" | "divider" | "minimal";
export const coverLayouts: { id: CoverLayout; name: string }[] = [
  { id: "centered", name: "Centered" },
  { id: "left", name: "Left" },
  { id: "split", name: "Split" },
  { id: "full", name: "Full bleed" },
  { id: "frame", name: "Frame" },
  { id: "stripe", name: "Stripe" },
  { id: "divider", name: "Divider" },
  { id: "minimal", name: "Minimal" },
];

export type CoverCrop = { id: string; name: string; x: number; y: number; zoom: number };
export const suggestedCrops: CoverCrop[] = [
  { id: "faces", name: "Faces centred", x: 50, y: 32, zoom: 1.15 },
  { id: "wide", name: "Wide scene", x: 50, y: 50, zoom: 1 },
  { id: "detail", name: "Close detail", x: 46, y: 40, zoom: 1.45 },
];

export type FrameId = "heritage" | "thin-gold" | "floral" | "polaroid" | "mat" | "white" | "none";
export const frames: { id: FrameId; name: string }[] = [
  { id: "none", name: "None" },
  { id: "heritage", name: "Golden Heritage" },
  { id: "thin-gold", name: "Thin Gold" },
  { id: "floral", name: "Floral Corner" },
  { id: "polaroid", name: "Polaroid" },
  { id: "mat", name: "Album Mat" },
  { id: "white", name: "Minimal White" },
];

/** Colour palettes override a template's colours without changing its fonts or grid. */
export type Palette = { id: string; name: string; bg: string; surface: string; text: string; muted: string; accent: string };
export const palettes: Palette[] = [
  { id: "ivory", name: "Ivory", bg: "#FBF8F3", surface: "#FFFFFF", text: "#2B2622", muted: "#6F665F", accent: "#B79A6B" },
  { id: "champagne", name: "Champagne", bg: "#F6EEDC", surface: "#FFF9EC", text: "#3B2A17", muted: "#7A6446", accent: "#B08A3E" },
  { id: "blush", name: "Blush", bg: "#FBF0EE", surface: "#FFFFFF", text: "#4A2E2E", muted: "#8E6B68", accent: "#C9897F" },
  { id: "sage", name: "Sage", bg: "#F1F3EC", surface: "#FFFFFF", text: "#2F3A2E", muted: "#66735F", accent: "#7E9373" },
  { id: "coastal", name: "Coastal", bg: "#EEF4F6", surface: "#FFFFFF", text: "#1F3440", muted: "#5A7280", accent: "#5D8AA0" },
  { id: "terracotta", name: "Terracotta", bg: "#FCEEE4", surface: "#FFF8F2", text: "#4A2A1E", muted: "#8C6151", accent: "#D9784E" },
  { id: "midnight", name: "Midnight", bg: "#0E1424", surface: "#161E33", text: "#E9ECF5", muted: "#9AA3BA", accent: "#C8A97E" },
  { id: "noir", name: "Noir", bg: "#0F0E0D", surface: "#1A1816", text: "#F3EDE4", muted: "#A39A90", accent: "#C8A97E" },
];

export function findPalette(id: string | null): Palette | undefined {
  return id ? palettes.find((palette) => palette.id === id) : undefined;
}

export type WatermarkStyleId = "serif" | "caps" | "script" | "boxed" | "circle" | "line";
export const watermarkStyles: { id: WatermarkStyleId; name: string }[] = [
  { id: "serif", name: "Classic serif" },
  { id: "caps", name: "Spaced caps" },
  { id: "script", name: "Signature" },
  { id: "boxed", name: "Boxed" },
  { id: "circle", name: "Monogram seal" },
  { id: "line", name: "Hairline" },
];

export type ReorderMode = "emotional" | "people" | "quality" | "time";
export const reorderModes: { id: ReorderMode; name: string; description: string }[] = [
  { id: "emotional", name: "Emotional moments first", description: "First kiss, rings, vows, tears, laughter, then best quality." },
  { id: "people", name: "By people", description: "Couple, then family, then friends." },
  { id: "quality", name: "Best quality first", description: "Sharpest, best-lit photos lead." },
  { id: "time", name: "By time", description: "In the order they were taken." },
];

export const albumCategories = ["Wedding", "Engagement", "Reception", "Nikah", "Mehendi", "Haldi", "Pre-wedding", "Birthday"];
export const albumLanguages = ["English", "Malayalam", "Hindi", "Tamil", "Arabic", "Urdu"];

export const storySuggestions = [
  "It started with a hello neither of us expected. Years later, here we are — saying forever in front of everyone we love.",
  "Two families, one celebration. Thank you for walking with us from the first chai to the last dance.",
  "We met as friends, laughed our way into love, and promised to keep laughing for the rest of our lives.",
];
