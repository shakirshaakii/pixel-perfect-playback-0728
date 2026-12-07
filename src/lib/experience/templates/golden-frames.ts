import type { ExperienceTemplate } from "../template-types";
export default {
  id: "golden-frames",
  name: "Golden Frames",
  description: "Framed photographs and paired portraits.",
  tags: ["Gold", "Light"],
  built: true,
  palette: "gold",
  fontPairing: "classic",
  intro: {
    designId: "frames",
  },
  slideshow: {
    styleId: "pairs",
    transitionFamily: "slide",
    defaultSecondsPerPhoto: 3.5,
  },
  outro: {
    designId: "portfolio",
  },
  music: {
    mood: "Cinematic",
    defaultTrackId: null,
  },
  thumbnail: "frames",
} satisfies ExperienceTemplate;
