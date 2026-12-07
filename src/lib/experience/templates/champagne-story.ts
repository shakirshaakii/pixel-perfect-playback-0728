import type { ExperienceTemplate } from "../template-types";
export default {
  id: "champagne-story",
  name: "Champagne Story",
  description: "A celebration revealed from a gift box.",
  tags: ["Light", "Gold"],
  built: false,
  palette: "ivory",
  fontPairing: "romantic",
  intro: {
    designId: "golden",
  },
  slideshow: {
    styleId: "editorial",
    transitionFamily: "light",
    defaultSecondsPerPhoto: 3.5,
  },
  outro: {
    designId: "signature",
  },
  music: {
    mood: "Celebration",
    defaultTrackId: null,
  },
  thumbnail: "golden",
} satisfies ExperienceTemplate;
