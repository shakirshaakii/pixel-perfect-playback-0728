import type { ExperienceTemplate } from "../template-types";
export default {
  id: "cinematic-romance",
  name: "Cinematic Romance",
  description: "A light-filled opening and an intimate final frame.",
  tags: ["Dark", "Cinematic"],
  built: true,
  palette: "black-tie",
  fontPairing: "romantic",
  intro: {
    designId: "cinematic",
  },
  slideshow: {
    styleId: "cinematic",
    transitionFamily: "blur",
    defaultSecondsPerPhoto: 3.5,
  },
  outro: {
    designId: "photo",
  },
  music: {
    mood: "Romantic",
    defaultTrackId: null,
  },
  thumbnail: "cinematic",
} satisfies ExperienceTemplate;
