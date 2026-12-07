import type { ExperienceTemplate } from "../template-types";
export default {
  id: "floral-grace",
  name: "Floral Grace",
  description: "Delicate botanical lines and soft dissolves.",
  tags: ["Light", "Floral"],
  built: true,
  palette: "floral",
  fontPairing: "romantic",
  intro: {
    designId: "floral",
  },
  slideshow: {
    styleId: "soft",
    transitionFamily: "blur",
    defaultSecondsPerPhoto: 3.5,
  },
  outro: {
    designId: "contact",
  },
  music: {
    mood: "Soft instrumental",
    defaultTrackId: null,
  },
  thumbnail: "floral",
} satisfies ExperienceTemplate;
