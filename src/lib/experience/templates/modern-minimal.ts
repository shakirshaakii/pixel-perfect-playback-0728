import type { ExperienceTemplate } from "../template-types";
export default {
  id: "modern-minimal",
  name: "Modern Minimal",
  description: "Beautifully simple, from first frame to last.",
  tags: ["Light", "Minimal"],
  built: true,
  palette: "paper",
  fontPairing: "modern",
  intro: {
    designId: "minimal",
  },
  slideshow: {
    styleId: "minimal",
    transitionFamily: "crossfade",
    defaultSecondsPerPhoto: 3.5,
  },
  outro: {
    designId: "logo",
  },
  music: {
    mood: "Soft instrumental",
    defaultTrackId: null,
  },
  thumbnail: "minimal",
} satisfies ExperienceTemplate;
