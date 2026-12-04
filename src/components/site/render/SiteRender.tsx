/**
 * Draws one photographer website from its template DNA and content.
 * Layout responds to its own width with container queries (@3xl = tablet, @5xl = desktop),
 * so the same render serves thumbnails, the library preview and, later, the published site.
 */
import { useEffect, useMemo, type CSSProperties, type ReactNode } from "react";

import type { SiteTemplate } from "@/lib/site/catalogue";
import { heroOnImage, sitePaletteById, siteTypeById, type SectionId } from "@/lib/site/dna";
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
  PhilosophySection,
  ReviewsSection,
  ServicesSection,
  TeamSection,
} from "./Sections";

const sectionParts: Partial<Record<SectionId, (p: { index: number }) => ReactNode>> = {
  about: AboutSection,
  services: ServicesSection,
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
  const palette = sitePaletteById(template.dna.palette);
  const type = siteTypeById(template.dna.type);
  useEffect(() => type.families.forEach(loadGoogleFont), [type]);

  const dark = useMemo(() => {
    const hex = palette.bg.replace("#", "");
    const n = parseInt(hex, 16);
    const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    return lum < 0.45;
  }, [palette.bg]);
  const ctx: SiteCtx = useMemo(() => ({ template, content, palette, dark }), [template, content, palette, dark]);

  const list = sections ?? template.sections;
  const rest = list.filter((s) => s !== "hero" && s !== "footer");
  const overlay = template.dna.nav === "overlay";
  const style = {
    "--s-bg": palette.bg,
    "--s-surface": palette.surface,
    "--s-ink": palette.ink,
    "--s-accent": palette.accent,
    "--s-soft": palette.soft,
    "--s-display": type.display,
    "--s-body": type.body,
    "--s-label": type.label,
    background: palette.bg,
    color: palette.ink,
    fontFamily: type.body,
  } as CSSProperties;

  const top = (
    <>
      {list.includes("hero") ? (
        overlay ? (
          <div className="relative">
            <SiteNav />
            {heroOnImage.has(template.dna.hero) ? null : <div className="h-24" style={{ background: "#1A1816" }} />}
            <SiteHero />
          </div>
        ) : (
          <>
            <SiteNav />
            <SiteHero />
          </>
        )
      ) : (
        <SiteNav />
      )}
    </>
  );
  const body = (
    <>
      {top}
      {rest.map((id, i) => {
        const Part = sectionParts[id];
        return Part ? <Part key={id} index={i + 1} /> : null;
      })}
      {footer ? <SiteFooter /> : null}
    </>
  );

  return (
    <SiteProvider value={ctx}>
      <div className="@container" style={style}>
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
