import type { ExperienceTemplate } from "../template-types";
export default {
  id: "grand-celebration",
  name: "Grand Celebration",
  description: "A ring-exchange reveal for the occasion.",
  tags: ["Colourful", "Traditional"],
  built: false,
  palette: "gold",
  fontPairing: "classic",
  intro: {
    designId: "golden",
  },
  slideshow: {
    styleId: "cinematic",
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
