import type { ExperienceTemplate } from "../template-types";
export default {
  id: "black-tie",
  name: "Black Tie",
  description: "A spotlight, an editorial story, your signature.",
  tags: ["Dark", "Minimal"],
  built: true,
  palette: "black-tie",
  fontPairing: "editorial",
  intro: {
    designId: "spotlight",
  },
  slideshow: {
    styleId: "editorial",
    transitionFamily: "light",
    defaultSecondsPerPhoto: 3.5,
  },
  outro: {
    designId: "website",
  },
  music: {
    mood: "Elegant",
    defaultTrackId: null,
  },
  thumbnail: "spotlight",
} satisfies ExperienceTemplate;
