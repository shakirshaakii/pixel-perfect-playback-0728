/** The ten portfolio gallery variants. */
import { useState } from "react";
import { IconBtn } from "@/components/invitation/StudioChrome";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

import { Body, SamplePhoto, Section, useSite } from "./context";

function Caption({ title, place, light }: { title: string; place: string; light?: boolean }) {
  return (
    <p className="mt-3 flex items-baseline justify-between gap-3">
      <span className="site-display text-[19px]" style={light ? { color: "#fff" } : undefined}>{title}</span>
      <span className="site-label text-[11px] uppercase tracking-[0.2em]" style={{ color: light ? "rgba(255,255,255,.75)" : "var(--s-soft)" }}>{place}</span>
    </p>
  );
}

export function SiteGallery({ index, title = "Selected weddings", eyebrow = "Portfolio" }: { index: number; title?: string; eyebrow?: string }) {
  const [selected, setSelected] = useState(0);
  const { template, content } = useSite();
  const items = content.projects;
  const head = { id: "portfolio", index, eyebrow, title };

  switch (template.dna.gallery) {
    case "masonry": {
      const ratios = ["aspect-[3/4]", "aspect-[4/5]", "aspect-square", "aspect-[2/3]", "aspect-[4/3]", "aspect-[3/4]"];
      return (
        <Section {...head}>
          <div className="columns-2 gap-3 @3xl:columns-3 @3xl:gap-5">
            {items.map((p, i) => <div key={p.title} className="mb-3 break-inside-avoid @3xl:mb-5"><SamplePhoto kind={p.kind} index={i} className={ratios[i % ratios.length] ?? "aspect-square"} /></div>)}
          </div>
        </Section>
      );
    }
    case "mosaic":
      return (
        <Section {...head}>
          <div className="grid grid-cols-2 gap-3 @3xl:grid-cols-4 @3xl:grid-rows-[220px_220px_220px] @3xl:gap-4">
            {items.slice(0, 6).map((p, i) => (
              <SamplePhoto key={p.title} kind={p.kind} index={i} className={cn(i === 0 ? "col-span-2 aspect-[4/3] @3xl:row-span-2 @3xl:aspect-auto" : "aspect-square @3xl:aspect-auto", i === 3 && "@3xl:col-span-2", i === 5 && "@3xl:col-span-2")} />
            ))}
          </div>
        </Section>
      );
    case "polaroid":
      return (
        <Section {...head}>
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 @3xl:grid-cols-3 @3xl:gap-x-10 @3xl:gap-y-12">
            {items.map((p, i) => (
              <figure key={p.title} className="bg-white p-2.5 pb-4 shadow-[0_10px_30px_-14px_rgba(0,0,0,.35)] @3xl:p-3.5 @3xl:pb-6" style={{ transform: `rotate(${[-2.5, 1.5, -1, 2, -1.8, 1][i % 6]}deg)` }}>
                <SamplePhoto kind={p.kind} index={i} className="aspect-square" />
                <figcaption className="site-display mt-3 text-center text-[18px] text-[#3A332C] @3xl:text-[22px]">{p.title}</figcaption>
              </figure>
            ))}
          </div>
        </Section>
      );
    case "horizontal":
      return (
        <Section {...head} bleed>
          <div className="flex gap-4 overflow-x-auto overscroll-x-contain pl-6 @3xl:gap-6 @3xl:pl-12 @5xl:pl-20">
            {items.map((p, i) => (
              <div key={p.title} className="w-[260px] shrink-0 @3xl:w-[320px]">
                <SamplePhoto kind={p.kind} index={i} className="h-[340px] @3xl:h-[440px]" />
                <Caption title={p.title} place={p.place} />
              </div>
            ))}
          </div>
          <p className="site-label mx-6 mt-6 inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.24em] @3xl:mx-12 @5xl:mx-20" style={{ color: "var(--s-soft)" }}>Scroll <ArrowRight aria-hidden="true" className="size-3.5" /></p>
        </Section>
      );
    case "reel":
      return (
        <Section {...head} bleed>
          <div style={{ background: "#0E0D0C" }} className="py-3">
            <div aria-hidden="true" className="mb-3 flex gap-3 overflow-x-auto px-3">
              {Array.from({ length: 40 }, (_, i) => <span key={i} className="h-2.5 w-4 shrink-0 rounded-[2px] bg-white/20" />)}
            </div>
            <div className="flex gap-3 overflow-x-auto px-3">
              {items.map((p, i) => (
                <div key={p.title} className="w-[240px] shrink-0 @3xl:w-[340px]">
                  <SamplePhoto kind={p.kind} index={i} dark className="aspect-[3/2]" />
                  <p className="site-label mt-2 text-[10px] tracking-[0.2em] text-white/60">{String(i + 12).padStart(2, "0")}A · {p.title}</p>
                </div>
              ))}
            </div>
            <div aria-hidden="true" className="mt-3 flex gap-3 overflow-x-auto px-3">
              {Array.from({ length: 40 }, (_, i) => <span key={i} className="h-2.5 w-4 shrink-0 rounded-[2px] bg-white/20" />)}
            </div>
          </div>
        </Section>
      );
    case "stack":
      return (
        <Section {...head} bleed>
          <div className="space-y-3 @3xl:space-y-4">
            {items.slice(0, 3).map((p, i) => (
              <div key={p.title} className="relative aspect-[4/5] @3xl:aspect-[16/8]">
                <SamplePhoto kind={p.kind} index={i} dark className="absolute inset-0" label={i === 0} />
                <div className="absolute bottom-8 left-6 right-6 flex items-end justify-between text-white @3xl:left-12 @3xl:right-12">
                  <div>
                    <p className="site-display text-[30px] leading-none @3xl:text-[44px]">{p.title}</p>
                    <p className="site-label mt-2 text-[11px] uppercase tracking-[0.24em] opacity-80">{p.place}</p>
                  </div>
                  <span className="site-label hidden text-[11px] uppercase tracking-[0.22em] @3xl:inline">View story</span>
                </div>
              </div>
            ))}
          </div>
        </Section>
      );
    case "slider":
      return (
        <Section {...head}>
          <div className="relative">
            <SamplePhoto kind={items[selected]?.kind ?? "couple"} index={selected} className="aspect-[4/5] @3xl:aspect-[16/9]" />
            <IconBtn label="Previous gallery photograph" onClick={() => setSelected((i) => (i + items.length - 1) % items.length)} className="absolute left-3 top-1/2 -translate-y-1/2"><ChevronLeft aria-hidden="true" className="size-5" /></IconBtn>
            <IconBtn label="Next gallery photograph" onClick={() => setSelected((i) => (i + 1) % items.length)} className="absolute right-3 top-1/2 -translate-y-1/2"><ChevronRight aria-hidden="true" className="size-5" /></IconBtn>
          </div>
          <div className="mt-4 hidden grid-cols-6 gap-3 @3xl:grid">
            {items.map((p, i) => <IconBtn key={p.title} label={`Show ${p.title}`} onClick={() => setSelected(i)} pressed={i === selected} className={cn("aspect-[3/2] size-auto overflow-hidden rounded-none", i === selected && "outline outline-2 outline-offset-2")}><SamplePhoto kind={p.kind} index={i} label={false} /></IconBtn>)}
          </div>
          <Caption title={items[selected]?.title ?? ""} place={`${selected + 1} / ${items.length} · ${items[selected]?.place ?? ""}`} />
        </Section>
      );
    case "grid":
      return (
        <Section {...head}>
          <div className="grid gap-x-5 gap-y-10 @3xl:grid-cols-2 @5xl:grid-cols-3">
            {items.map((p, i) => (
              <div key={p.title}>
                <SamplePhoto kind={p.kind} index={i} className="aspect-[4/5]" />
                <Caption title={p.title} place={p.place} />
              </div>
            ))}
          </div>
        </Section>
      );
    case "contact-sheet":
      return (
        <Section {...head}>
          <div className="grid grid-cols-3 gap-1.5 @3xl:grid-cols-6 @3xl:gap-2">
            {Array.from({ length: 18 }, (_, i) => {
              const p = items[i % items.length]!;
              return (
                <div key={i} className="relative">
                  <SamplePhoto kind={p.kind} index={i} label={i === 0} className="aspect-[3/2]" />
                  {i === 4 ? <span aria-hidden="true" className="absolute -inset-1 rounded-[40%] border-2" style={{ borderColor: "var(--s-accent)" }} /> : null}
                  <p className="mt-1 font-mono text-[9px] tracking-wider" style={{ color: "var(--s-soft)" }}>{String(i + 1).padStart(2, "0")}A</p>
                </div>
              );
            })}
          </div>
        </Section>
      );
    case "pairs":
      return (
        <Section {...head}>
          <div className="space-y-14 @3xl:space-y-20">
            {items.slice(0, 2).map((p, i) => (
              <div key={p.title} className={cn("grid items-end gap-4 @3xl:gap-8", i % 2 ? "@3xl:grid-cols-[minmax(0,0.6fr)_minmax(0,1fr)]" : "@3xl:grid-cols-[minmax(0,1fr)_minmax(0,0.6fr)]")}>
                <SamplePhoto kind={p.kind} index={i} className={cn("aspect-[4/3]", i % 2 && "@3xl:order-2")} />
                <div className={cn(i % 2 && "@3xl:order-1")}>
                  <SamplePhoto kind="details" index={i + 3} label={false} className="aspect-[3/4]" />
                  <Caption title={p.title} place={p.place} />
                  <Body className="mt-2 text-[14px]">A full wedding story, from the first look to the last dance.</Body>
                </div>
              </div>
            ))}
          </div>
        </Section>
      );
  }
}
