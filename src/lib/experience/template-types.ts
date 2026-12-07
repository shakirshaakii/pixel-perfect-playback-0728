export type IntroId =
  | "golden"
  | "editorial"
  | "minimal"
  | "cinematic"
  | "monogram"
  | "film"
  | "floral"
  | "spotlight"
  | "frames"
  | "none";
export type SlideshowId =
  "cinematic" | "editorial" | "framed" | "minimal" | "film" | "soft" | "pairs";
export type TransitionFamily = "crossfade" | "zoom" | "blur" | "slide" | "light" | "parallax";
export type OutroId =
  "signature" | "names" | "photo" | "logo" | "portfolio" | "contact" | "website" | "none";
/** Filter chips in the Templates panel: All, Minimal, Dark, Traditional, Colourful. */
export type TemplateTag = "Minimal" | "Dark" | "Traditional" | "Colourful";
export type PaletteId = "gold" | "paper" | "ivory" | "film" | "floral" | "black-tie";
export type FontPair = "classic" | "editorial" | "modern" | "romantic";
export type ExperienceTemplate = {
  id: string;
  name: string;
  description: string;
  tags: TemplateTag[];
  built: boolean;
  palette: PaletteId;
  fontPairing: FontPair;
  intro: { designId: IntroId };
  slideshow: {
    styleId: SlideshowId;
    transitionFamily: TransitionFamily;
    defaultSecondsPerPhoto: number;
  };
  outro: { designId: OutroId };
  music: { mood: string; defaultTrackId: string | null };
  thumbnail: IntroId;
};
