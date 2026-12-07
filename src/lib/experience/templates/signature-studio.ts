import type { ExperienceTemplate } from "../template-types";
export default {
  id: "signature-studio",
  name: "Signature Studio",
  description: "A bespoke presentation-box reveal.",
  tags: ["Dark", "Gold"],
  built: false,
  palette: "black-tie",
  fontPairing: "classic",
  intro: {
    designId: "frames",
  },
  slideshow: {
    styleId: "framed",
    transitionFamily: "slide",
    defaultSecondsPerPhoto: 3.5,
  },
  outro: {
    designId: "portfolio",
  },
  music: {
    mood: "Elegant",
    defaultTrackId: null,
  },
  thumbnail: "frames",
} satisfies ExperienceTemplate;
