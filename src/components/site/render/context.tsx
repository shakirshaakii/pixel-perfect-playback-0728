/** Shared pieces for every website render: context, sample photos, headings and section frames. */
import { createContext, useContext, type CSSProperties, type ReactNode } from "react";
import { Camera, Film } from "lucide-react";

import type { SiteTemplate } from "@/lib/site/catalogue";
import { scaleById, type TypeScaleId } from "@/lib/site/dna";
import { photoKindLabel, samplePhotoUrl, type PhotoKind, type SiteContent } from "@/lib/site/sample-content";
import type { Palette } from "@/lib/invitation/parts";
import { cn } from "@/lib/utils";

export type SiteCtx = { template: SiteTemplate; content: SiteContent; palette: Palette; dark: boolean };

const Ctx = createContext<SiteCtx | null>(null);
export const SiteProvider = Ctx.Provider;

export function useSite(): SiteCtx {
  const value = useContext(Ctx);
  if (!value) throw new Error("useSite must be used inside SiteProvider");
  return value;
}

/** A photo slot. Shows the self-hosted sample pack when present, otherwise a labelled placeholder. */
export function SamplePhoto({ kind, index = 0, dark, className, style, label = true, video, alt }: {
  kind: PhotoKind;
  index?: number;
  dark?: boolean;
  className?: string;
  style?: CSSProperties;
  label?: boolean;
  video?: boolean;
  alt?: string;
}) {
  const url = video ? null : samplePhotoUrl(kind, index);
  const name = photoKindLabel[kind];
  if (url) return <img src={url} alt={alt ?? `${name} sample photo`} loading="lazy" decoding="async" className={cn("block size-full object-cover", className)} style={style} />;
  const pct = 14 + ((index * 7) % 18);
  const background = dark
    ? `color-mix(in oklab, var(--s-accent) ${pct}%, #26221e)`
    : `color-mix(in oklab, var(--s-soft) ${pct + 8}%, var(--s-surface))`;
  const Icon = video ? Film : Camera;
  return (
    <div role="img" aria-label={`${video ? "Sample video" : "Sample photo"} placeholder: ${name}`} className={cn("relative size-full overflow-hidden", className)} style={{ background, ...style }}>
      <span aria-hidden="true" className="absolute inset-[6%] border" style={{ borderColor: dark ? "rgba(255,255,255,.12)" : "color-mix(in oklab, var(--s-ink) 10%, transparent)" }} />
      {label ? (
        <span className="absolute bottom-3 left-3 inline-flex max-w-[calc(100%-24px)] items-center gap-1.5 truncate rounded-full px-2.5 py-1 font-sans text-[11px] leading-none tracking-wide" style={{ background: dark ? "rgba(0,0,0,.4)" : "rgba(255,255,255,.75)", color: dark ? "#F4EDE4" : "#3A332C" }}>
          <Icon aria-hidden="true" className="size-3 shrink-0" strokeWidth={1.6} />
          {video ? "Sample video" : "Sample photo"} · {name}
        </span>
      ) : null}
    </div>
  );
}

type Scale = { h1: string; h2: string; align: "center" | "left" };

const scales: Record<TypeScaleId, Omit<Scale, "align">> = {
  grand: { h1: "text-[44px] leading-[1.04] @3xl:text-[68px] @5xl:text-[88px]", h2: "text-[34px] leading-[1.1] @3xl:text-[46px]" },
  editorial: { h1: "text-[54px] leading-[0.94] tracking-[-0.02em] @3xl:text-[96px] @5xl:text-[124px]", h2: "text-[38px] leading-[1] tracking-[-0.01em] @3xl:text-[58px]" },
  quiet: { h1: "text-[34px] leading-[1.15] @3xl:text-[48px] @5xl:text-[56px]", h2: "text-[28px] leading-[1.2] @3xl:text-[36px]" },
  caps: { h1: "text-[30px] uppercase leading-[1.12] tracking-[0.12em] @3xl:text-[50px] @5xl:text-[62px]", h2: "text-[22px] uppercase leading-[1.25] tracking-[0.16em] @3xl:text-[30px]" },
};

export function useScale(): Scale {
  const { template } = useSite();
  return { ...scales[template.dna.scale], align: scaleById(template.dna.scale).align };
}

export function Eyebrow({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return <p className={cn("site-label text-[11px] uppercase tracking-[0.3em] @3xl:text-[12px]", className)} style={{ color: "var(--s-accent)", ...style }}>{children}</p>;
}

export function Display({ as: Tag = "h2", level = 2, children, className, style }: { as?: "h1" | "h2" | "h3" | "p"; level?: 1 | 2; children: ReactNode; className?: string; style?: CSSProperties }) {
  const s = useScale();
  return <Tag className={cn("site-display font-normal", level === 1 ? s.h1 : s.h2, className)} style={style}>{children}</Tag>;
}

export function SiteButton({ children, light, className }: { children: ReactNode; light?: boolean; className?: string }) {
  return (
    <span className={cn("site-label inline-flex min-h-11 items-center justify-center border px-6 text-[12px] uppercase tracking-[0.22em]", className)} style={light ? { borderColor: "rgba(255,255,255,.8)", color: "#fff" } : { borderColor: "var(--s-ink)", color: "var(--s-ink)" }}>
      {children}
    </span>
  );
}

export function Logo({ className, light }: { className?: string; light?: boolean }) {
  const { content } = useSite();
  return <span className={cn("site-display whitespace-nowrap text-[22px] leading-none tracking-[0.04em] @3xl:text-[26px]", className)} style={light ? { color: "#fff" } : undefined}>{content.studio}</span>;
}

const rhythmPad = {
  airy: "px-6 py-20 @3xl:px-12 @3xl:py-28 @5xl:px-20 @5xl:py-32",
  editorial: "px-6 py-16 @3xl:px-12 @3xl:py-20 @5xl:px-20 @5xl:py-24",
  compact: "px-5 py-12 @3xl:px-10 @3xl:py-16 @5xl:px-16",
  cinematic: "px-6 py-20 @3xl:px-14 @3xl:py-24 @5xl:px-20 @5xl:py-28",
} as const;

/** One page section with the template's rhythm: spacing, paper alternation and (editorial) numbering. */
export function Section({ id, index, eyebrow, title, children, className, center, bleed }: {
  id: string;
  index: number;
  eyebrow?: string;
  title?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Force the heading centred even when the type scale is left-aligned. */
  center?: boolean;
  /** No side padding (full-width galleries). */
  bleed?: boolean;
}) {
  const { template } = useSite();
  const s = useScale();
  const rhythm = template.dna.rhythm;
  const alt = (rhythm === "airy" || rhythm === "cinematic") && index % 2 === 1;
  const centred = center ?? s.align === "center";
  return (
    <section data-section={id} className={cn(rhythmPad[rhythm], bleed && "px-0! @3xl:px-0! @5xl:px-0!", className)} style={{ background: alt ? "var(--s-surface)" : "var(--s-bg)", borderTop: rhythm === "editorial" ? "1px solid color-mix(in oklab, var(--s-ink) 14%, transparent)" : undefined }}>
      {eyebrow || title ? (
        <header className={cn("mx-auto mb-10 max-w-[1120px] @3xl:mb-14", bleed && "px-6 @3xl:px-12 @5xl:px-20", centred ? "text-center" : "text-left", rhythm === "editorial" && "grid gap-3 @3xl:grid-cols-[120px_minmax(0,1fr)] @3xl:items-baseline")}>
          {rhythm === "editorial" ? <span className="site-display text-[28px] leading-none" style={{ color: "var(--s-accent)" }}>{String(index).padStart(2, "0")}</span> : null}
          <div>
            {eyebrow ? <Eyebrow className="mb-3">{eyebrow}</Eyebrow> : null}
            {title ? <Display>{title}</Display> : null}
          </div>
        </header>
      ) : null}
      <div className="mx-auto max-w-[1120px]">{children}</div>
    </section>
  );
}

/** Quiet paragraph text. */
export function Body({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("text-[15px] leading-[1.75] @3xl:text-[16px]", className)} style={{ color: "color-mix(in oklab, var(--s-ink) 78%, var(--s-bg))" }}>{children}</p>;
}

export const rule = { borderColor: "color-mix(in oklab, var(--s-ink) 14%, transparent)" } as const;
