import type { ExperienceTemplate } from "./template-types";
const files = import.meta.glob<ExperienceTemplate>("./templates/*.ts", {
  eager: true,
  import: "default",
});
const order = [
  "golden-reveal",
  "royal-heritage",
  "luxury-editorial",
  "cinematic-romance",
  "ivory-elegance",
  "grand-celebration",
  "modern-minimal",
  "eternal-moments",
  "champagne-story",
  "film-memories",
  "floral-grace",
  "black-tie",
  "golden-frames",
  "soft-memories",
  "signature-studio",
];
export const experienceTemplates: ExperienceTemplate[] = Object.values(files).sort(
  (a, b) => order.indexOf(a.id) - order.indexOf(b.id),
);
export function experienceTemplate(id: string | undefined): ExperienceTemplate {
  const template =
    experienceTemplates.find((t) => t.id === id) ??
    experienceTemplates.find((t) => t.id === "golden-reveal");
  if (!template) throw new Error("Experience catalogue is missing its default template");
  return template;
}
export const introDesigns = [
  ["golden", "Golden light"],
  ["editorial", "Editorial reveal"],
  ["minimal", "Minimal title"],
  ["cinematic", "Cinematic light"],
  ["monogram", "Monogram"],
  ["film", "Film title"],
  ["floral", "Floral lines"],
  ["spotlight", "Spotlight"],
  ["frames", "Photo frame"],
  ["none", "None"],
] as const;
export const slideshowDesigns = [
  ["cinematic", "Cinematic full-screen"],
  ["editorial", "Luxury editorial"],
  ["framed", "Elegant framed"],
  ["minimal", "Minimal gallery"],
  ["film", "Film-inspired"],
  ["soft", "Soft transitions"],
  ["pairs", "Premium collage pairs"],
] as const;
export const transitionDesigns = [
  ["crossfade", "Crossfade"],
  ["zoom", "Slow zoom"],
  ["blur", "Soft blur dissolve"],
  ["slide", "Slide / push"],
  ["light", "Light sweep"],
  ["parallax", "Parallax"],
] as const;
export const outroDesigns = [
  ["signature", "Studio signature"],
  ["names", "Names & message"],
  ["photo", "Final photograph"],
  ["logo", "Minimal logo"],
  ["portfolio", "Portfolio showcase"],
  ["contact", "Contact card"],
  ["website", "Studio website"],
  ["none", "None"],
] as const;
