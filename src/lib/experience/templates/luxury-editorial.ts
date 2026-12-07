import type { ExperienceTemplate } from "../template-types";
export default {
  id: "luxury-editorial",
  name: "Luxury Editorial",
  description: "Bold typography. Quiet, considered movement.",
  tags: ["Light", "Minimal"],
  built: true,
  palette: "paper",
  fontPairing: "editorial",
  intro: {
    designId: "editorial",
  },
  slideshow: {
    styleId: "editorial",
    transitionFamily: "slide",
    defaultSecondsPerPhoto: 3.5,
  },
  outro: {
    designId: "logo",
  },
  music: {
    mood: "Elegant",
    defaultTrackId: null,
  },
  thumbnail: "editorial",
} satisfies ExperienceTemplate;
