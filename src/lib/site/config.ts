/** Serializable website content and structure. Copies never reference catalogue objects. */
import type { SiteCategory, SiteTemplate, TemplateDNA } from "./catalogue";
import { footerVariants, galleryVariants, heroVariants, sitePaletteById, siteTypeById, type SectionId } from "./dna";
import { sampleSiteContent, type SiteContent } from "./sample-content";

export type WebsiteSection = {
  id: string;
  type: SectionId;
  variant: string;
  visible: boolean;
  content: Partial<SiteContent>;
};
export type WebsitePage = { id: string; name: string; sections: string[] };
export type WebsiteConfig = {
  version: 1;
  id: string;
  name: string;
  category: SiteCategory;
  description: string;
  dna: TemplateDNA;
  theme: {
    colours: { bg: string; surface: string; ink: string; accent: string; soft: string };
    headingFont: string;
    bodyFont: string;
    labelFont: string;
    fontFamilies: string[];
    buttonStyle: "square" | "soft" | "pill";
    radius: number;
    spacing: TemplateDNA["rhythm"];
    /** Chosen colour set: a websiteThemes id, "custom" (own accent) or absent for the template's own colours. */
    palette?: string;
    /** false only on new websites until the colour step is continued or skipped; absent on older sites. */
    colourStepDone?: boolean;
  };
  navigation: { id: string; label: string; pageId: string; sectionId: string | null }[];
  pages: WebsitePage[];
  sections: WebsiteSection[];
  content: SiteContent;
};

const core: SectionId[] = ["hero", "about", "services", "portfolio", "reviews", "process", "contact", "footer"];
/** Category-specific sections the renderer draws, kept so the four categories differ in structure. */
const extras: SectionId[] = ["featured", "packages", "journey", "philosophy", "awards"];
const renderable = new Set<SectionId>([...core, ...extras]);
const pageSection: Record<string, SectionId[]> = {
  About: ["about", "philosophy", "process"], Services: ["services", "process"],
  Portfolio: ["portfolio", "featured"], Work: ["portfolio", "featured"], Stories: ["featured", "portfolio", "reviews"],
  "Selected Work": ["portfolio"], "My Work": ["portfolio"], "About Me": ["about"],
  Testimonials: ["reviews"], Contact: ["contact"], Journey: ["journey", "awards", "process"],
};

export function templateConfig(template: SiteTemplate, content = sampleSiteContent()): WebsiteConfig {
  const palette = sitePaletteById(template.dna.palette);
  const type = siteTypeById(template.dna.type);
  const sections = [...template.sections.filter((s) => renderable.has(s)), "services" as const, "process" as const, "footer" as const];
  const order: SectionId[] = [...new Set(sections)].filter((s) => s !== "contact" && s !== "footer");
  order.push("contact", "footer");
  const variants: Partial<Record<SectionId, string>> = {
    hero: template.dna.hero, about: template.dna.about, services: template.dna.services,
    portfolio: template.dna.gallery, reviews: template.dna.reviews,
    process: template.dna.services, contact: template.dna.contact, footer: template.dna.footer,
    packages: template.dna.services, featured: template.dna.gallery,
  };
  const pages = template.category === "one-page" ? ["Home"] : [...new Set(["Home", ...template.pages])];
  const config: WebsiteConfig = {
    version: 1, id: template.id, name: template.name, category: template.category,
    description: `${template.name}: ${template.styles.join(" and ").toLowerCase()} wedding photography, with a ${template.dna.hero.replaceAll("-", " ")} opening and ${template.dna.gallery} portfolio.`,
    dna: { ...template.dna },
    theme: {
      colours: { bg: palette.bg, surface: palette.surface, ink: palette.ink, accent: palette.accent, soft: palette.soft },
      headingFont: type.display, bodyFont: type.body, labelFont: type.label, fontFamilies: [...type.families],
      buttonStyle: template.dna.nav === "pill" ? "pill" : "square", radius: 0, spacing: template.dna.rhythm,
    },
    pages: pages.map((name, i) => ({ id: i === 0 ? "home" : name.toLowerCase().replaceAll(" ", "-"), name,
      sections: order.filter((s) => s === "footer" || i === 0 || (pageSection[name] ?? core).includes(s)) })),
    navigation: [],
    sections: order.map((id) => ({ id, type: id, variant: variants[id] ?? "rows", visible: true, content: {} })),
    content,
  };
  config.navigation = template.category === "one-page"
    ? ["about", "services", "portfolio", "contact"].map((id) => ({ id, label: id === "portfolio" ? "Work" : id[0]?.toUpperCase() + id.slice(1), pageId: "home", sectionId: id }))
    : config.pages.map((page) => ({ id: page.id, label: page.name, pageId: page.id, sectionId: null }));
  return JSON.parse(JSON.stringify(config)) as WebsiteConfig;
}

export function visibleSections(config: WebsiteConfig, pageId: string): WebsiteSection[] {
  const page = config.pages.find((p) => p.id === pageId) ?? config.pages[0];
  return config.sections.filter((s) => s.visible && page?.sections.includes(s.id));
}

export function templateFromConfig(config: WebsiteConfig): SiteTemplate {
  const hero = heroVariants.find((v) => v.id === config.sections.find((s) => s.type === "hero")?.variant)?.id ?? config.dna.hero;
  const gallery = galleryVariants.find((v) => v.id === config.sections.find((s) => s.type === "portfolio")?.variant)?.id ?? config.dna.gallery;
  const footer = footerVariants.find((v) => v.id === config.sections.find((s) => s.type === "footer")?.variant)?.id ?? config.dna.footer;
  return {
    id: config.id, name: config.name, category: config.category,
    dna: { ...config.dna, hero, gallery, footer, rhythm: config.theme.spacing },
    sections: config.sections.filter((s) => s.visible).map((s) => s.type),
    supported: core, pages: config.navigation.map((n) => n.label),
    styles: [], colour: "Neutral", keywords: [], added: 0, rank: 0, built: false,
  };
}