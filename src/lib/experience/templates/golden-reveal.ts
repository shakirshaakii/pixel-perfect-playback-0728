import type { ExperienceTemplate } from "../template-types";
export default {
  id: "golden-reveal",
  name: "Golden Reveal",
  description: "Light, gold and a story slowly revealed.",
  tags: ["Light", "Gold", "Cinematic"],
  built: true,
  palette: "gold",
  fontPairing: "classic",
  intro: {
    designId: "golden",
  },
  slideshow: {
    styleId: "cinematic",
    transitionFamily: "zoom",
    defaultSecondsPerPhoto: 3.5,
  },
  outro: {
    designId: "signature",
  },
  music: {
    mood: "Cinematic",
    defaultTrackId: null,
  },
  thumbnail: "golden",
} satisfies ExperienceTemplate;
