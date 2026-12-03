/**
 * Reusable design parts every invitation template is composed from:
 * layout family + opening scene + ornament set + type pairing + palette + motion preset.
 * Pure data; renderers in src/components/invitation/render/ turn them into pictures.
 */

export type Palette = {
  id: string;
  name: string;
  /** Page / paper colour. */
  bg: string;
  /** Second surface (bands, cards inside the design). */
  surface: string;
  /** Main text. */
  ink: string;
  /** Ornaments and highlights. */
  accent: string;
  /** Quiet lines, secondary text. */
  soft: string;
};

export const palettes: Palette[] = [
  { id: "ivory-gold", name: "Ivory & gold", bg: "#FBF7EF", surface: "#F3EADB", ink: "#2E2721", accent: "#B8924A", soft: "#8C7B66" },
  { id: "champagne", name: "Champagne", bg: "#F6EFE8", surface: "#EFE3D3", ink: "#3A2F27", accent: "#C9A063", soft: "#8F7E6B" },
  { id: "noir-gold", name: "Noir & gold", bg: "#121110", surface: "#1D1B18", ink: "#F4EBDD", accent: "#D9B26F", soft: "#A39A8C" },
  { id: "burgundy", name: "Burgundy", bg: "#5A1E28", surface: "#6D2833", ink: "#FBEFE6", accent: "#E0BC7E", soft: "#D8B8AE" },
  { id: "emerald", name: "Emerald & gold", bg: "#123A30", surface: "#184A3D", ink: "#F6EEDC", accent: "#D6B26E", soft: "#B8C7B8" },
  { id: "sage", name: "Sage", bg: "#F3F2EA", surface: "#E3E6D8", ink: "#2F3A2F", accent: "#7C8F6A", soft: "#7A8270" },
  { id: "blush", name: "Blush rose", bg: "#FBF1EE", surface: "#F5DFD9", ink: "#4A2E2E", accent: "#C27C7E", soft: "#9A7A76" },
  { id: "pastel", name: "Pastel", bg: "#F7F3F8", surface: "#ECE4F0", ink: "#3D3445", accent: "#A88BB8", soft: "#8D8296" },
  { id: "kasavu", name: "Kasavu", bg: "#FBF6EA", surface: "#F1E6CC", ink: "#3B2A12", accent: "#C79A3B", soft: "#7E6A45" },
  { id: "temple", name: "Temple red", bg: "#7A1F14", surface: "#8E2A1C", ink: "#FFF1DC", accent: "#F0C25E", soft: "#E8C9A8" },
  { id: "white-gold", name: "White & gold", bg: "#FFFFFF", surface: "#F7F3EC", ink: "#26221E", accent: "#C5A266", soft: "#8A8178" },
  { id: "mono", name: "Monochrome", bg: "#FFFFFF", surface: "#F2F2F0", ink: "#151515", accent: "#151515", soft: "#6B6B6B" },
  { id: "ocean", name: "Ocean", bg: "#EEF4F5", surface: "#DCE9EC", ink: "#1E3440", accent: "#4F8396", soft: "#6E8590" },
  { id: "terracotta", name: "Terracotta", bg: "#F7EEE6", surface: "#EED8C6", ink: "#3D261A", accent: "#B8633F", soft: "#8E6E5C" },
];

export type TypePair = {
  id: string;
  name: string;
  /** Couple names and big moments. */
  display: string;
  /** Wording lines. */
  body: string;
  /** Small caps labels. */
  label: string;
  /** Google Fonts families to load on demand. */
  families: string[];
};

export const typePairs: TypePair[] = [
  { id: "cormorant", name: "Cormorant · classic", display: '"Cormorant Garamond", Georgia, serif', body: '"Cormorant Garamond", Georgia, serif', label: "Inter, sans-serif", families: ["Cormorant Garamond:ital,wght@0,400;0,500;1,400"] },
  { id: "script", name: "Script · romantic", display: '"Pinyon Script", cursive', body: '"Cormorant Garamond", Georgia, serif', label: '"Cormorant Garamond", serif', families: ["Pinyon Script", "Cormorant Garamond:ital,wght@0,400;0,500;1,400"] },
  { id: "royal", name: "Cinzel · royal", display: "Cinzel, serif", body: '"Cormorant Garamond", Georgia, serif', label: "Cinzel, serif", families: ["Cinzel:wght@400;500", "Cormorant Garamond:ital,wght@0,400;0,500;1,400"] },
  { id: "playfair", name: "Playfair · editorial", display: '"Playfair Display", Georgia, serif', body: "Lora, Georgia, serif", label: "Montserrat, sans-serif", families: ["Playfair Display:ital,wght@0,400;0,500;1,400", "Lora:ital@0;1", "Montserrat:wght@400;500"] },
  { id: "italiana", name: "Italiana · modern", display: "Italiana, serif", body: '"Tenor Sans", sans-serif', label: '"Tenor Sans", sans-serif', families: ["Italiana", "Tenor Sans"] },
  { id: "marcellus", name: "Marcellus · heritage", display: "Marcellus, serif", body: '"Cormorant Garamond", Georgia, serif', label: "Marcellus, serif", families: ["Marcellus", "Cormorant Garamond:ital,wght@0,400;0,500;1,400"] },
  { id: "great-vibes", name: "Great Vibes · floral", display: '"Great Vibes", cursive', body: "Lora, Georgia, serif", label: "Lora, serif", families: ["Great Vibes", "Lora:ital@0;1"] },
  { id: "bodoni", name: "Bodoni · minimal", display: '"Bodoni Moda", serif', body: "Inter, sans-serif", label: "Inter, sans-serif", families: ["Bodoni Moda:ital,wght@0,400;0,500;1,400"] },
];

export const layoutFamilies = ["frame", "arch", "botanical", "minimal", "kasavu", "classic-site", "arch-site", "envelope-site", "cinematic-video", "floral-video"] as const;
export type LayoutFamily = (typeof layoutFamilies)[number];

export const openingScenes = ["none", "typography", "bismillah", "envelope", "floral", "silk", "photo"] as const;
export type OpeningScene = (typeof openingScenes)[number];

export const ornamentSets = ["gold-frame", "floral", "islamic-arch", "kasavu", "minimal-rule", "petals", "none"] as const;
export type OrnamentSet = (typeof ornamentSets)[number];

export type MotionPreset = "Subtle" | "Elegant" | "Cinematic" | "Dramatic" | "Minimal";
export const motionPresets: MotionPreset[] = ["Subtle", "Elegant", "Cinematic", "Dramatic", "Minimal"];

export type Recipe = {
  layout: LayoutFamily;
  opening: OpeningScene;
  ornament: OrnamentSet;
  type: string;
  palette: string;
  motion: MotionPreset;
};

export function paletteById(id: string): Palette {
  return palettes.find((p) => p.id === id) ?? palettes[0]!;
}

export function typePairById(id: string): TypePair {
  return typePairs.find((t) => t.id === id) ?? typePairs[0]!;
}

/** A custom accent replaces only the ornament colour; paper and ink stay readable. */
export function withCustomAccent(palette: Palette, accent: string | undefined): Palette {
  return accent && /^#[0-9a-f]{6}$/i.test(accent) ? { ...palette, id: `${palette.id}+custom`, accent } : palette;
}
