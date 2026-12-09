/** The twelve hero variants. Every one is a different composition, not a recolour. */
import { useState } from "react";
import { IconBtn } from "@/components/invitation/StudioChrome";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";

import { cn } from "@/lib/utils";

import { Body, Display, Eyebrow, SamplePhoto, SiteButton, useScale, useSite } from "./context";

const tall = "h-[560px] @3xl:h-[640px] @5xl:h-[740px]";
const shade = { background: "rgba(12,10,8,.32)" };

export function SiteHero() {
  const [slide, setSlide] = useState(0);
  const { template, content } = useSite();
  const s = useScale();
  const h = content.hero;
  const centred = s.align === "center";

  switch (template.dna.hero) {
    case "bleed-center":
      return (
        <div className={cn("relative", tall)}>
          <SamplePhoto kind="couple" dark className="absolute inset-0" />
          <div className="absolute inset-0" style={shade} />
          <div className="relative grid size-full place-items-center px-6 text-center text-white">
            <div className="max-w-[860px]">
              <Eyebrow className="mb-5" style={{ color: "#fff" }}>{content.studio}</Eyebrow>
              <Display as="h1" level={1}>{h.heading}</Display>
              <p className="mx-auto mt-5 max-w-[520px] text-[15px] leading-7 opacity-90">{h.subtitle}</p>
              <SiteButton light className="mt-8">{h.button}</SiteButton>
            </div>
          </div>
        </div>
      );
    case "bleed-corner":
      return (
        <div className={cn("relative", tall)}>
          <SamplePhoto kind="ceremony" dark className="absolute inset-0" />
          <div className="absolute inset-0" style={shade} />
          <div className="absolute inset-x-6 bottom-10 max-w-[720px] text-white @3xl:inset-x-12 @3xl:bottom-14">
            <Display as="h1" level={1}>{h.heading}</Display>
            <div className="mt-6 flex flex-col gap-5 @3xl:flex-row @3xl:items-center">
              <SiteButton light>{h.button}</SiteButton>
              <p className="max-w-[380px] text-[14px] leading-6 opacity-90">{h.subtitle}</p>
            </div>
          </div>
        </div>
      );
    case "framed":
      return (
        <div className="px-6 pb-16 pt-8 @3xl:px-12 @5xl:px-20">
          <div className="relative mx-auto h-[420px] max-w-[1120px] @3xl:h-[520px]">
            <span aria-hidden="true" className="absolute -inset-3 border @3xl:-inset-4" style={{ borderColor: "var(--s-accent)" }} />
            <SamplePhoto kind="couple" className="relative" />
          </div>
          <div className={cn("mx-auto mt-14 max-w-[760px]", centred ? "text-center" : "text-left")}>
            <Display as="h1" level={1}>{h.heading}</Display>
            <Body className="mt-5">{h.subtitle}</Body>
            <SiteButton className="mt-8">{h.button}</SiteButton>
          </div>
        </div>
      );
    case "split-left":
      return (
        <div className="grid @3xl:min-h-[620px] @3xl:grid-cols-2">
          <SamplePhoto kind="couple" className="h-[380px] @3xl:h-auto" />
          <div className="flex flex-col justify-center px-6 py-14 @3xl:px-14 @5xl:px-20">
            <Eyebrow className="mb-5">{content.studio} · {content.location}</Eyebrow>
            <Display as="h1" level={1}>{h.heading}</Display>
            <Body className="mt-6 max-w-[460px]">{h.subtitle}</Body>
            <div><SiteButton className="mt-8">{h.button}</SiteButton></div>
          </div>
        </div>
      );
    case "split-right":
      return (
        <div className="grid items-center gap-10 px-6 py-12 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] @3xl:px-12 @3xl:py-16 @5xl:px-20">
          <div className="order-2 @3xl:order-1">
            <Display as="h1" level={1}>{h.heading}</Display>
            <Body className="mt-6 max-w-[440px]">{h.subtitle}</Body>
            <SiteButton className="mt-8">{h.button}</SiteButton>
          </div>
          <div className="relative order-1 @3xl:order-2">
            <SamplePhoto kind="ceremony" className="h-[360px] @3xl:h-[560px]" />
            <div className="absolute -bottom-8 -left-8 hidden h-[200px] w-[160px] border-8 @5xl:block" style={{ borderColor: "var(--s-bg)" }}>
              <SamplePhoto kind="details" index={2} label={false} />
            </div>
          </div>
        </div>
      );
    case "portrait":
      return (
        <div className="grid items-center gap-10 px-6 py-14 @3xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] @3xl:px-12 @5xl:px-24 @5xl:py-20">
          <div className="order-2 @3xl:order-1">
            <Eyebrow className="mb-5">Wedding photographer · {content.location}</Eyebrow>
            <Display as="h1" level={1}>Hello, I’m {content.photographer}</Display>
            <Body className="mt-6 max-w-[480px]">{content.bio}</Body>
            <p className="site-display mt-6 text-[30px] italic" style={{ color: "var(--s-accent)" }}>{content.photographer}</p>
            <SiteButton className="mt-6">{h.button}</SiteButton>
          </div>
          <div className="order-1 mx-auto w-full max-w-[420px] @3xl:order-2">
            <div className="aspect-[3/4] overflow-hidden rounded-t-full"><SamplePhoto kind="couple" /></div>
          </div>
        </div>
      );
    case "slideshow":
      return (
        <div className={cn("relative", tall)}>
          <SamplePhoto kind="couple" index={slide} dark className="absolute inset-0" />
          <div className="absolute inset-0" style={shade} />
          <IconBtn label="Previous photograph" onClick={() => setSlide((s) => (s + 2) % 3)} className="absolute left-5 top-1/2 z-10 -translate-y-1/2"><ChevronLeft aria-hidden="true" className="size-8" strokeWidth={1} /></IconBtn>
          <IconBtn label="Next photograph" onClick={() => setSlide((s) => (s + 1) % 3)} className="absolute right-5 top-1/2 z-10 -translate-y-1/2"><ChevronRight aria-hidden="true" className="size-8" strokeWidth={1} /></IconBtn>
          <div className="absolute inset-x-6 bottom-12 text-center text-white">
            <Display as="h1" level={1}>{h.heading}</Display>
            <div className="mt-8 flex items-center justify-center gap-3" aria-hidden="true">
              {[0, 1, 2].map((i) => <span key={i} className={cn("h-px", i === slide ? "w-12 bg-white" : "w-6 bg-white/50")} />)}
            </div>
            <p className="site-label mt-3 text-[11px] tracking-[0.3em]">{String(slide + 1).padStart(2, "0")} / 03</p>
          </div>
        </div>
      );
    case "filmstrip":
      return (
        <div className="py-14 @3xl:py-20">
          <div className={cn("mx-auto max-w-[820px] px-6", centred ? "text-center" : "text-left")}>
            <Eyebrow className="mb-4">{content.studio}</Eyebrow>
            <Display as="h1" level={1}>{h.heading}</Display>
            <Body className="mx-auto mt-5 max-w-[520px]">{h.subtitle}</Body>
          </div>
          <div className="mt-12 flex items-end gap-3 overflow-hidden px-6 @3xl:justify-center @3xl:gap-5">
            {(["details", "ceremony", "couple", "reception", "venue"] as const).map((kind, i) => (
              <SamplePhoto key={kind} kind={kind} index={i} label={i === 2} className={cn("shrink-0", i === 2 ? "h-[360px] w-[260px] @3xl:h-[440px] @3xl:w-[320px]" : "h-[260px] w-[180px] @3xl:h-[320px] @3xl:w-[220px]", (i === 0 || i === 4) && "hidden @5xl:block")} />
            ))}
          </div>
        </div>
      );
    case "video":
      return (
        <div className={cn("relative", tall)}>
          <SamplePhoto kind="venue" video dark className="absolute inset-0" />
          <div className="absolute inset-0" style={shade} />
          <div className="relative grid size-full place-items-center px-6 text-center text-white">
            <div>
              <Display as="h1" level={1} className="mt-8">{h.heading}</Display>
              <p className="site-label mt-5 text-[12px] uppercase tracking-[0.28em]">{h.subtitle}</p>
            </div>
          </div>
        </div>
      );
    case "letterbox":
      return (
        <div style={{ background: "#0B0A09", color: "#F2ECE3" }}>
          <div className="h-20" />
          <div className="relative aspect-[4/3] @3xl:aspect-[2.39/1]">
            <SamplePhoto kind="ceremony" video dark className="absolute inset-0" />
          </div>
          <div className="flex flex-col gap-4 px-6 py-10 @3xl:flex-row @3xl:items-end @3xl:justify-between @3xl:px-12">
            <Display as="h1" level={1}>{h.heading}</Display>
            <p className="max-w-[360px] text-[14px] leading-6 opacity-80">{h.subtitle}</p>
          </div>
        </div>
      );
    case "type-giant":
      return (
        <div className="px-6 pb-12 pt-10 @3xl:px-12 @5xl:px-20 @5xl:pt-16">
          <Display as="h1" level={1} className="break-words">{content.studio}</Display>
          <div className="mt-10 grid gap-8 @3xl:mt-14 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] @3xl:items-end">
            <div>
              <Body className="max-w-[420px]">{h.subtitle}</Body>
              <SiteButton className="mt-8">{h.button}</SiteButton>
            </div>
            <SamplePhoto kind="couple" className="h-[320px] @3xl:h-[460px]" />
          </div>
        </div>
      );
    case "type-statement":
      return (
        <div className="px-6 pb-14 pt-16 @3xl:px-12 @5xl:px-20 @5xl:pt-24">
          <p className={cn("site-display mx-auto max-w-[980px] text-[30px] leading-[1.3] @3xl:text-[44px] @5xl:text-[52px]", centred ? "text-center" : "text-left")}>
            {h.heading}. <em style={{ color: "var(--s-accent)" }}>{h.subtitle}</em>
          </p>
          <h1 className="sr-only">{content.studio}</h1>
          <div className="mx-auto mt-14 grid max-w-[1120px] grid-cols-2 gap-3 @3xl:grid-cols-3 @3xl:gap-5">
            {(["ceremony", "couple", "details"] as const).map((kind, i) => <SamplePhoto key={kind} kind={kind} index={i} className={cn("aspect-[4/5]", i === 2 && "hidden @3xl:block")} />)}
          </div>
        </div>
      );
  }
}
