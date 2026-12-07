import type { ExperienceTemplate } from "../template-types";
export default {
  id: "ivory-elegance",
  name: "Ivory Elegance",
  description: "An ivory monogram and timeless gallery.",
  tags: ["Minimal", "Traditional"],
  built: true,
  palette: "ivory",
  fontPairing: "classic",
  intro: {
    designId: "monogram",
  },
  slideshow: {
    styleId: "minimal",
    transitionFamily: "crossfade",
    defaultSecondsPerPhoto: 3.5,
  },
  outro: {
    designId: "names",
  },
  music: {
    mood: "Piano",
    defaultTrackId: null,
  },
  thumbnail: "monogram",
} satisfies ExperienceTemplate;
