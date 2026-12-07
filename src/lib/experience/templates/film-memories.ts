import type { ExperienceTemplate } from "../template-types";
export default {
  id: "film-memories",
  name: "Film Memories",
  description: "Title frames, subtle grain and cinematic memories.",
  tags: ["Dark", "Cinematic"],
  built: true,
  palette: "film",
  fontPairing: "editorial",
  intro: {
    designId: "film",
  },
  slideshow: {
    styleId: "film",
    transitionFamily: "crossfade",
    defaultSecondsPerPhoto: 3.5,
  },
  outro: {
    designId: "photo",
  },
  music: {
    mood: "Emotional",
    defaultTrackId: null,
  },
  thumbnail: "film",
} satisfies ExperienceTemplate;
