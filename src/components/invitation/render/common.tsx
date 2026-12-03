/** Shared rendering pieces for every invitation format: render context, selectable text, scaled artboard. */
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react";

import type { SlotId, TemplateMeta } from "@/lib/invitation/catalogue";
import { fitText, type InviteData, type Invitation } from "@/lib/invitation/model";
import { paletteById, typePairById, withCustomAccent, type Palette, type TypePair } from "@/lib/invitation/parts";
import { loadGoogleFont } from "@/lib/font-loader";
import { cn } from "@/lib/utils";

export type SelectTarget = { kind: "slot"; id: SlotId } | { kind: "photo"; id: string } | { kind: "block"; id: string };

export type RenderCtx = {
  data: InviteData;
  inv: Invitation;
  template: TemplateMeta;
  palette: Palette;
  type: TypePair;
  /** Animations allowed (design switch on and the viewer doesn't prefer reduced motion). */
  motion: boolean;
  selected?: SelectTarget | null;
  onSelect?: (target: SelectTarget) => void;
};

const Ctx = createContext<RenderCtx | null>(null);

export function RenderProvider({ value, children }: { value: RenderCtx; children: ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useRender(): RenderCtx {
  const value = useContext(Ctx);
  if (!value) throw new Error("useRender must be used inside RenderProvider");
  return value;
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

/** Builds the render context for an invitation and loads the fonts it needs. */
export function useRenderCtx(input: Omit<RenderCtx, "palette" | "type" | "motion">): RenderCtx {
  const reduced = useReducedMotion();
  const palette = withCustomAccent(paletteById(input.inv.design.palette), input.inv.design.accent);
  const type = typePairById(input.inv.design.typePair);
  useEffect(() => {
    for (const family of type.families) loadGoogleFont(family);
    if (input.template.slots.includes("blessing")) loadGoogleFont("Amiri:wght@400;700");
  }, [type, input.template.slots]);
  return { ...input, palette, type, motion: input.inv.design.motion && !reduced };
}

export function isHidden(ctx: RenderCtx, key: string): boolean {
  return ctx.inv.hidden.includes(key);
}

const ARABIC = /[\u0600-\u06FF]/;

/**
 * One editable text line. Hidden or empty lines render nothing; in the editor a click
 * selects the line and opens its field. `fit` shrinks long text and flags overflow.
 */
export function Line({ slot, as, className, style, fit, children }: { slot: SlotId; as?: ElementType; className?: string; style?: CSSProperties; fit?: number; children?: (text: string) => ReactNode }) {
  const ctx = useRender();
  const text = ctx.data.text[slot] ?? "";
  if (isHidden(ctx, slot) || !ctx.template.slots.includes(slot) || !text.trim()) return null;
  const Tag = as ?? "p";
  const fitted = fit ? fitText(text, fit) : { scale: 1, overflow: false };
  const selected = ctx.selected?.kind === "slot" && ctx.selected.id === slot;
  const arabic = ARABIC.test(text);
  const merged: CSSProperties = {
    ...style,
    ...(fit && style?.fontSize ? { fontSize: `calc(${typeof style.fontSize === "number" ? `${style.fontSize}px` : style.fontSize} * ${fitted.scale})` } : {}),
    ...(arabic ? { fontFamily: "Amiri, 'Noto Naskh Arabic', serif", direction: "rtl" as const } : {}),
  };
  const content = children ? children(text) : text;
  if (!ctx.onSelect) return <Tag className={cn("relative", className)} style={merged}>{content}</Tag>;
  return (
    <Tag
      className={cn("relative cursor-pointer rounded-[4px] outline-offset-4 transition-[outline-color] hover:outline hover:outline-1 hover:outline-current/40", selected && "outline outline-2 outline-primary", className)}
      style={merged}
      data-slot={slot}
      role="button"
      tabIndex={0}
      aria-label={`Edit ${slot}`}
      onClick={(e: React.MouseEvent) => {
        e.stopPropagation();
        ctx.onSelect?.({ kind: "slot", id: slot });
      }}
      onKeyDown={(e: React.KeyboardEvent) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          ctx.onSelect?.({ kind: "slot", id: slot });
        }
      }}
    >
      {content}
      {fitted.overflow ? <span aria-label="Text is too long for this space" title="Text is too long for this space" className="absolute -right-3 top-0 size-2.5 rounded-full bg-status-failed" /> : null}
    </Tag>
  );
}

/** Photo slot: shows the chosen photo, or nothing. Clicking in the editor opens Photos. */
export function Photo({ slot, className, style, alt }: { slot: string; className?: string; style?: CSSProperties; alt: string }) {
  const ctx = useRender();
  const url = ctx.data.photos[slot];
  const [failed, setFailed] = useState(false);
  if (!url || failed) return null;
  const selected = ctx.selected?.kind === "photo" && ctx.selected.id === slot;
  const img = <img src={url} alt={alt} onError={() => setFailed(true)} className="size-full object-cover" draggable={false} />;
  if (!ctx.onSelect) return <div className={cn("overflow-hidden", className)} style={style}>{img}</div>;
  return (
    <button type="button" aria-label="Edit photo" onClick={(e) => { e.stopPropagation(); ctx.onSelect?.({ kind: "photo", id: slot }); }} className={cn("block overflow-hidden", selected && "outline outline-2 outline-offset-2 outline-primary", className)} style={style}>
      {img}
    </button>
  );
}

/** Measures its box and scales a fixed-size design to fit inside it, centred. */
export function Artboard({ width, height, children, className, label }: { width: number; height: number; children: ReactNode; className?: string; label?: string | undefined }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const s = Math.min(el.clientWidth / width, el.clientHeight / height);
      setScale(Number.isFinite(s) && s > 0 ? s : 0);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width, height]);
  return (
    <div ref={box} className={cn("relative grid size-full place-items-center overflow-hidden", className)} aria-label={label} role={label ? "img" : undefined}>
      <div style={{ width: width * scale, height: height * scale }} className="relative">
        <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: "0 0", visibility: scale ? "visible" : "hidden" }} className="absolute left-0 top-0">
          {children}
        </div>
      </div>
    </div>
  );
}

/** Text size in px scaled by the design's text size setting. */
export function px(ctx: RenderCtx, size: number): number {
  return Math.round(size * ctx.inv.design.textScale);
}

export function mapsUrl(link: string, venue: string): string {
  if (/^https?:\/\//i.test(link.trim())) return link.trim();
  return venue.trim() ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.trim())}` : "";
}
