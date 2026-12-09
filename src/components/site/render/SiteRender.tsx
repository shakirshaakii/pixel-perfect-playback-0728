/**
 * Draws one photographer website from its template DNA and content.
 * Layout responds to its own width with container queries (@3xl = tablet, @5xl = desktop),
 * so the same render serves thumbnails, the library preview and, later, the published site.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { templateConfig, templateFromConfig, visibleSections, type WebsiteConfig } from "@/lib/site/config";
import type { SiteTemplate } from "@/lib/site/catalogue";
import { heroOnImage, type SectionId } from "@/lib/site/dna";
import type { SiteContent } from "@/lib/site/sample-content";
import { loadGoogleFont } from "@/lib/font-loader";

import { SiteProvider, type SiteCtx } from "./context";
import { SiteFooter } from "./Footer";
import { SiteGallery } from "./Gallery";
import { SiteHero } from "./Hero";
import { SidebarColumn, SiteNav } from "./Nav";
import {
  AboutSection,
  AwardsSection,
  ContactSection,
  CtaSection,
  FaqSection,
  FeaturedSection,
  JournalSection,
  JourneySection,
  LocationSection,
  PackagesSection,
  ProcessSection,
  PhilosophySection,
  ReviewsSection,
  ServicesSection,
  TeamSection,
} from "./Sections";

const sectionParts: Partial<Record<SectionId, (p: { index: number }) => ReactNode>> = {
  about: AboutSection,
  services: ServicesSection,
  process: ProcessSection,
  packages: PackagesSection,
  portfolio: ({ index }) => <SiteGallery index={index} />,
  featured: FeaturedSection,
  couples: FeaturedSection,
  reviews: ReviewsSection,
  contact: ContactSection,
  cta: CtaSection,
  faq: FaqSection,
  awards: AwardsSection,
  journey: JourneySection,
  philosophy: PhilosophySection,
  journal: JournalSection,
  blog: JournalSection,
  team: TeamSection,
  location: LocationSection,
};

export function SiteRender({ template, content, sections, footer = true }: {
  template: SiteTemplate;
  content: SiteContent;
  /** Draw only these sections (thumbnails use the first few). Defaults to the template order. */
  sections?: SectionId[];
  footer?: boolean;
}) {
  const config = useMemo(() => templateConfig(template, content), [template, content]);
  return <SiteRenderer config={config} {...(sections ? { sections } : {})} footer={footer} />;
}

/** Gallery, editor and publication share this configuration-driven renderer. */
export function SiteRenderer({ config, sections, footer = true }: { config: WebsiteConfig; sections?: SectionId[]; footer?: boolean }) {
  const template = useMemo(() => templateFromConfig(config), [config]);
  const content = config.content;
  const root = useRef<HTMLDivElement>(null);
  const [pageId, setPageId] = useState("home");
  useEffect(() => setPageId("home"), [config.id]);
  const palette = { id: "website", name: config.name, ...config.theme.colours };
  useEffect(() => config.theme.fontFamilies.forEach(loadGoogleFont), [config.theme.fontFamilies]);
  const dark = useMemo(() => {
    const n = parseInt(config.theme.colours.bg.replace("#", ""), 16);
    return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 < 0.45;
  }, [config.theme.colours.bg]);
  const navigate = (label: string) => {
    const target = config.navigation.find((n) => n.label === label || n.id === label);
    if (!target) return;
    setPageId(target.pageId);
    if (target.sectionId) {
      root.current?.querySelector(`[data-section="${target.sectionId}"]`)?.scrollIntoView({ block: "start", behavior: "instant" });
    } else {
      root.current?.scrollIntoView({ block: "start", behavior: "instant" });
    }
  };
  const ctx: SiteCtx = { template, content, palette, dark, navigate, navigation: config.navigation, pageId };
  const pageSections = visibleSections(config, pageId);
  const list = sections ?? pageSections.map((s) => s.type);
  const rest = list.filter((s) => s !== "hero" && s !== "footer");
  const overlay = template.dna.nav === "overlay" && list.includes("hero");
  const style = {
    "--s-bg": palette.bg, "--s-surface": palette.surface, "--s-ink": palette.ink,
    "--s-accent": palette.accent, "--s-soft": palette.soft,
    "--s-display": config.theme.headingFont, "--s-body": config.theme.bodyFont, "--s-label": config.theme.labelFont,
    "--s-radius": `${config.theme.radius}px`, "--s-button-radius": config.theme.buttonStyle === "pill" ? "999px" : config.theme.buttonStyle === "soft" ? "6px" : "0px",
    background: "var(--s-bg)", color: "var(--s-ink)", fontFamily: "var(--s-body)",
  } as CSSProperties;

  const top = (
    <>
      {list.includes("hero") ? (
        overlay ? (
          <div className="relative">
            <SiteNav />
            {heroOnImage.has(template.dna.hero) ? null : <div className="h-24" style={{ background: "var(--s-ink)" }} />}
            <SiteHero />
          </div>
        ) : (
          <>
            <SiteNav />
            <SiteHero />
          </>
        )
      ) : (
        <><SiteNav /><h1 className="site-display px-6 pt-12 text-[36px] @3xl:px-12">{config.pages.find((p) => p.id === pageId)?.name}</h1></>
      )}
    </>
  );
  const body = (
    <>
      <SiteProvider value={{ ...ctx, content: { ...content, ...pageSections.find((s) => s.type === "hero")?.content } }}>{top}</SiteProvider>
      {rest.map((id, i) => {
        const Part = sectionParts[id];
        const section = pageSections.find((s) => s.type === id);
        const variant = section?.variant;
        const dna = { ...template.dna };
        if (id === "about" && (variant === "split" || variant === "centered" || variant === "portrait")) dna.about = variant;
        if ((id === "services" || id === "process") && (variant === "rows" || variant === "columns" || variant === "numbered")) dna.services = variant;
        if (id === "reviews" && (variant === "single" || variant === "columns" || variant === "stack")) dna.reviews = variant;
        if (id === "contact" && (variant === "split" || variant === "centered" || variant === "minimal")) dna.contact = variant;
        return Part ? <SiteProvider key={id} value={{ ...ctx, template: { ...template, dna }, content: { ...content, ...section?.content } }}><Part index={i + 1} /></SiteProvider> : null;
      })}
      {footer && pageSections.some((s) => s.type === "footer") ? <SiteProvider value={{ ...ctx, content: { ...content, ...pageSections.find((s) => s.type === "footer")?.content } }}><SiteFooter /></SiteProvider> : null}
    </>
  );

  return (
    <SiteProvider value={ctx}>
      <div ref={root} className="@container" style={style}>
        {template.dna.nav === "sidebar" ? (
          <div className="@5xl:grid @5xl:grid-cols-[240px_minmax(0,1fr)]">
            <SidebarColumn />
            <div className="min-w-0">{body}</div>
          </div>
        ) : (
          body
        )}
      </div>
    </SiteProvider>
  );
}
