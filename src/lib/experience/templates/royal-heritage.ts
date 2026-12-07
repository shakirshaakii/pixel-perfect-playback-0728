import type { ExperienceTemplate } from "../template-types";
export default {
  id: "royal-heritage",
  name: "Royal Heritage",
  description: "A ceremonial golden curtain.",
  tags: ["Traditional", "Colourful"],
  built: false,
  palette: "gold",
  fontPairing: "classic",
  intro: {
    designId: "golden",
  },
  slideshow: {
    styleId: "framed",
    transitionFamily: "light",
    defaultSecondsPerPhoto: 3.5,
  },
  outro: {
    designId: "signature",
  },
  music: {
    mood: "Orchestral",
    defaultTrackId: null,
  },
  thumbnail: "golden",
} satisfies ExperienceTemplate;
