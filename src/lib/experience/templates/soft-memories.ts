import type { ExperienceTemplate } from "../template-types";
export default {
  id: "soft-memories",
  name: "Soft Memories",
  description: "Gentle camera movement through the day.",
  tags: ["Light", "Minimal"],
  built: false,
  palette: "ivory",
  fontPairing: "romantic",
  intro: {
    designId: "minimal",
  },
  slideshow: {
    styleId: "soft",
    transitionFamily: "parallax",
    defaultSecondsPerPhoto: 3.5,
  },
  outro: {
    designId: "names",
  },
  music: {
    mood: "Romantic",
    defaultTrackId: null,
  },
  thumbnail: "minimal",
} satisfies ExperienceTemplate;
