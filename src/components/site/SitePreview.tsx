/** Scaled, real renders of a website for thumbnails, the library preview panel and fullscreen. */
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Monitor, Smartphone, Tablet } from "lucide-react";

import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { IconBtn } from "@/components/invitation/StudioChrome";
import type { SiteTemplate } from "@/lib/site/catalogue";
import type { SectionId } from "@/lib/site/dna";
import { sampleSiteContent, type SiteContent } from "@/lib/site/sample-content";
import { cn } from "@/lib/utils";

import { SiteRender } from "./render/SiteRender";

export type SiteDevice = "desktop" | "tablet" | "mobile";
export const deviceWidth: Record<SiteDevice, number> = { desktop: 1280, tablet: 820, mobile: 390 };

/** Sample content with the studio's own name and contact details from the Studio Profile. */
export function useSampleContent(): SiteContent {
  const { profile } = useWorkspace();
  return useMemo(() => sampleSiteContent(profile), [profile]);
}

/** Draws children at a fixed design width, scaled down to the box width. Height follows the content. */
export function ScaledSite({ width, children, maxScale = 1, interactive = true }: { width: number; children: ReactNode; maxScale?: number; interactive?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ scale: 0, h: 0 });
  useLayoutEffect(() => {
    const b = box.current;
    const i = inner.current;
    if (!b || !i) return;
    const measure = () => {
      const scale = Math.min(maxScale, b.clientWidth / width);
      setSize({ scale: Number.isFinite(scale) && scale > 0 ? scale : 0, h: i.offsetHeight });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(b);
    ro.observe(i);
    return () => ro.disconnect();
  }, [width, maxScale]);
  return (
    <div ref={box} className="w-full">
      <div className="relative mx-auto overflow-hidden" style={{ width: width * size.scale, height: size.h * size.scale }}>
        <div ref={inner} inert={!interactive} style={{ width, transform: `scale(${size.scale})`, transformOrigin: "0 0", visibility: size.scale ? "visible" : "hidden" }} className="absolute left-0 top-0">
          {children}
        </div>
      </div>
    </div>
  );
}

/** Small still of the top of a template: nav, hero and the next section. */
export function SiteThumb({ template, content, sections = 2, className }: { template: SiteTemplate; content: SiteContent; sections?: number; className?: string }) {
  const list: SectionId[] = template.sections.slice(0, sections);
  return (
    <div className={cn("pointer-events-none overflow-hidden", className)} aria-hidden="true">
      <ScaledSite width={1280} interactive={false}><SiteRender template={template} content={content} sections={list} footer={false} /></ScaledSite>
    </div>
  );
}

/** Full template, first section to footer, scrolling inside its own frame. */
export function SiteDevicePreview({ template, content, device, label }: { template: SiteTemplate; content: SiteContent; device: SiteDevice; label: string }) {
  const site = <SiteRender template={template} content={content} />;
  const scroller = "min-h-0 flex-1 overflow-y-auto overscroll-contain";
  if (device === "desktop") {
    return (
      <div className="flex size-full flex-col overflow-hidden rounded-xl border border-border bg-panel shadow-card">
        <div className="flex h-9 shrink-0 items-center gap-3 border-b border-border px-3">
          <span className="flex gap-1.5" aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} className="size-2.5 rounded-full bg-border-strong" />)}</span>
          <span className="min-w-0 flex-1 truncate rounded-full bg-background px-3 py-1 text-center text-[11px] text-text-muted">{label}</span>
        </div>
        <div key={`${template.id}-desktop`} className={scroller} tabIndex={0} role="region" aria-label={`${template.name} desktop preview, scrolls`}>
          <ScaledSite width={1280}>{site}</ScaledSite>
        </div>
      </div>
    );
  }
  const w = deviceWidth[device];
  return (
    <div className="flex size-full justify-center">
      <div className={cn("flex h-full w-full flex-col overflow-hidden border-foreground bg-foreground shadow-card", device === "tablet" ? "max-w-[620px] rounded-[28px] border-[10px]" : "max-w-[340px] rounded-[36px] border-[9px]")}>
        <div key={`${template.id}-${device}`} className={cn(scroller, "bg-panel", device === "tablet" ? "rounded-[18px]" : "rounded-[27px]")} tabIndex={0} role="region" aria-label={`${template.name} ${device} preview, scrolls`}>
          <ScaledSite width={w}>{site}</ScaledSite>
        </div>
      </div>
    </div>
  );
}

export function SiteDeviceToggle({ device, onChange }: { device: SiteDevice; onChange: (d: SiteDevice) => void }) {
  const icon = { className: "size-4", strokeWidth: 1.5, "aria-hidden": true } as const;
  return (
    <div role="group" aria-label="Preview size" className="flex items-center gap-1 rounded-full border border-border bg-panel p-1">
      <IconBtn label="Desktop preview" pressed={device === "desktop"} onClick={() => onChange("desktop")} className="size-8 rounded-full"><Monitor {...icon} /></IconBtn>
      <IconBtn label="Tablet preview" pressed={device === "tablet"} onClick={() => onChange("tablet")} className="size-8 rounded-full"><Tablet {...icon} /></IconBtn>
      <IconBtn label="Mobile preview" pressed={device === "mobile"} onClick={() => onChange("mobile")} className="size-8 rounded-full"><Smartphone {...icon} /></IconBtn>
    </div>
  );
}
