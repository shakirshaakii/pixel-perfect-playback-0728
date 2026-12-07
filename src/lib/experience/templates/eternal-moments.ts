import type { ExperienceTemplate } from "../template-types";
export default {
  id: "eternal-moments",
  name: "Eternal Moments",
  description: "A storybook of memories opening.",
  tags: ["Traditional", "Light"],
  built: false,
  palette: "ivory",
  fontPairing: "classic",
  intro: {
    designId: "monogram",
  },
  slideshow: {
    styleId: "framed",
    transitionFamily: "slide",
    defaultSecondsPerPhoto: 3.5,
  },
  outro: {
    designId: "names",
  },
  music: {
    mood: "Emotional",
    defaultTrackId: null,
  },
  thumbnail: "monogram",
} satisfies ExperienceTemplate;
