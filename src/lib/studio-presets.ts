/** Experience Studio presets. Each list is plain data: add a row to add a template, style or track. */

export type OpeningTemplateId = "golden-reveal" | "editorial" | "curtain" | "film" | "monogram" | "petal";
export const openingTemplates: { id: OpeningTemplateId; name: string; mood: string }[] = [
  { id: "golden-reveal", name: "Golden Reveal", mood: "Luxurious" },
  { id: "editorial", name: "Editorial", mood: "Modern" },
  { id: "curtain", name: "Grand Curtain", mood: "Royal" },
  { id: "film", name: "Film Title", mood: "Cinematic" },
  { id: "monogram", name: "Monogram", mood: "Classic" },
  { id: "petal", name: "Petal Light", mood: "Romantic" },
];

export type TransitionId = "crossfade" | "dip" | "slide" | "zoom" | "wipe" | "blur";
export const transitionNames: Record<TransitionId, string> = {
  crossfade: "Crossfade",
  dip: "Dip to black",
  slide: "Slide",
  zoom: "Zoom through",
  wipe: "Soft wipe",
  blur: "Blur blend",
};
export const transitionCollections: { id: string; name: string; items: TransitionId[] }[] = [
  { id: "soft", name: "Soft collection", items: ["crossfade", "blur", "crossfade", "dip"] },
  { id: "dynamic", name: "Dynamic collection", items: ["slide", "zoom", "wipe", "slide"] },
];

export type StyleId = "cinematic" | "editorial" | "romantic" | "story" | "celebration" | "classic" | "royal";
export type SlideStyle = {
  id: StyleId;
  name: string;
  filter: string;
  letterbox: boolean;
  frame: "none" | "ivory" | "gold";
  transitions: TransitionId[];
};
export const slideStyles: SlideStyle[] = [
  { id: "cinematic", name: "Cinematic Film", filter: "contrast(1.06) saturate(0.92)", letterbox: true, frame: "none", transitions: ["crossfade", "dip", "crossfade", "zoom"] },
  { id: "editorial", name: "Luxury Editorial", filter: "saturate(0.9)", letterbox: false, frame: "ivory", transitions: ["slide", "crossfade", "wipe"] },
  { id: "romantic", name: "Romantic", filter: "sepia(0.12) saturate(1.05) brightness(1.03)", letterbox: false, frame: "none", transitions: ["blur", "crossfade"] },
  { id: "story", name: "Emotional Story", filter: "saturate(0.8) contrast(1.04)", letterbox: false, frame: "none", transitions: ["crossfade", "dip"] },
  { id: "celebration", name: "Celebration", filter: "saturate(1.15)", letterbox: false, frame: "none", transitions: ["zoom", "slide", "wipe"] },
  { id: "classic", name: "Classic Wedding", filter: "none", letterbox: false, frame: "none", transitions: ["crossfade"] },
  { id: "royal", name: "Royal Heritage", filter: "sepia(0.18) saturate(1.1)", letterbox: false, frame: "gold", transitions: ["crossfade", "zoom", "dip"] },
];

export type PaceId = "fast" | "balanced" | "cinematic" | "emotional";
export const paces: { id: PaceId; name: string; seconds: number }[] = [
  { id: "fast", name: "Fast", seconds: 2.5 },
  { id: "balanced", name: "Balanced", seconds: 3.5 },
  { id: "cinematic", name: "Cinematic", seconds: 4.5 },
  { id: "emotional", name: "Emotional", seconds: 5.5 },
];

export type MotionId = "gentle" | "medium" | "dynamic";
export const motions: { id: MotionId; name: string; scale: number; pan: number }[] = [
  { id: "gentle", name: "Gentle", scale: 1.06, pan: 1.5 },
  { id: "medium", name: "Medium", scale: 1.12, pan: 3 },
  { id: "dynamic", name: "Dynamic", scale: 1.2, pan: 5 },
];

export type SelectionMode = "all" | "top" | "couple" | "emotional" | "moments" | "event" | "custom" | "smart";
export const selectionModes: { id: SelectionMode; name: string }[] = [
  { id: "all", name: "Select All" },
  { id: "top", name: "Top Picks" },
  { id: "couple", name: "Best Couple" },
  { id: "emotional", name: "Emotional" },
  { id: "moments", name: "Best Moments" },
  { id: "event", name: "By Event" },
  { id: "custom", name: "Custom" },
  { id: "smart", name: "AI Smart Selection" },
];

export type MusicCategory = "Romantic" | "Emotional" | "Cinematic" | "Royal" | "Classical" | "Traditional" | "Instrumental" | "Celebration";
export const musicCategories: MusicCategory[] = ["Romantic", "Emotional", "Cinematic", "Royal", "Classical", "Traditional", "Instrumental", "Celebration"];

export type Track = { id: string; title: string; category: MusicCategory; mood: string; bpm: number; seconds: number; root: number };
const trackTitles: Record<MusicCategory, string[]> = {
  Romantic: ["Golden Vows", "Rose Petals", "Forever Yours", "Two Hearts", "Moonlit Promise", "Slow Dance", "Love Letters", "Ever Yours"],
  Emotional: ["First Look", "Tears of Joy", "Quiet Moments", "Mother's Blessing", "Hold My Hand", "Farewell Song", "Little Things", "Home"],
  Cinematic: ["Ever After", "Endless Love", "The Journey", "Horizon", "Grand Arrival", "Starlight", "Wide Open", "Final Scene"],
  Royal: ["Palace Gates", "Crown of Jasmine", "Royal Procession", "Durbar", "Velvet Hall", "Heritage", "Golden Throne", "Maharani"],
  Classical: ["Silk & Strings", "Nocturne for Two", "Adagio", "Chamber Vows", "Sonata in Ivory", "Minuet", "Prelude", "Andante"],
  Traditional: ["Kerala Monsoon", "Barakah", "Mehendi Night", "Haldi Sunshine", "Temple Bells", "Backwaters", "Nikah", "Lantern Night"],
  Instrumental: ["Piano Morning", "Acoustic Vows", "Gentle Guitar", "Cello Light", "Harp Garden", "Warm Keys", "Open Fields", "Breeze"],
  Celebration: ["Starlit Reception", "Dholak Beat", "Sangeet Night", "Celebration", "Confetti", "Dance Floor", "Baraat", "Cheers"],
};
const moodFor: Record<MusicCategory, string> = { Romantic: "Tender", Emotional: "Heartfelt", Cinematic: "Epic", Royal: "Majestic", Classical: "Elegant", Traditional: "Cultural", Instrumental: "Calm", Celebration: "Upbeat" };

export const tracks: Track[] = musicCategories.flatMap((category, c) =>
  (trackTitles[category] ?? []).map((title, i) => ({
    id: `${category.toLowerCase()}-${i + 1}`,
    title,
    category,
    mood: moodFor[category] ?? "Calm",
    bpm: category === "Celebration" ? 112 + i * 3 : 64 + ((c * 11 + i * 7) % 36),
    seconds: 150 + ((c * 37 + i * 23) % 110),
    root: (c * 5 + i * 2) % 12,
  })),
);

export function findTrack(id: string): Track | undefined {
  return tracks.find((track) => track.id === id);
}

export const fontPresets: { id: string; name: string; family: string; weight: number; italic: boolean }[] = [
  { id: "cormorant", name: "Cormorant", family: "Cormorant Garamond", weight: 500, italic: false },
  { id: "playfair", name: "Playfair", family: "Playfair Display", weight: 500, italic: true },
  { id: "script", name: "Script", family: "Great Vibes", weight: 400, italic: false },
  { id: "modern", name: "Modern", family: "Manrope", weight: 300, italic: false },
];

export const backgroundSwatches = ["#121110", "#1F2A24", "#2B2622", "#F7F2EA", "#3A2A2E", "#14202E"];
export const textSwatches = ["#FBF6EC", "#E3C58F", "#FFFFFF", "#2B2622"];

export type Portfolio = { id: string; name: string };
export const portfolios: Portfolio[] = [
  { id: "weddings", name: "Weddings 2026" },
  { id: "kerala", name: "Kerala Weddings" },
  { id: "destination", name: "Destination" },
];

export const buttonLabels = ["Explore Portfolio", "View my work", "Book a session"];
