/**
 * Editor-only selection layer drawn over the live website (never part of the renderer, previews or
 * the published site). It reads the renderer's data-site-section marks, so it works for every template.
 * Hover shows a dashed outline with the section's name; a click anywhere on a section selects it.
 */
import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Plus } from "lucide-react";

import { cn } from "@/lib/utils";

/** Champagne outline; the name tab uses the deeper bronze so its white text stays readable (4.5:1). */
const OUTLINE = "#B79A6B";
const TAB = "#8A6A3E";

type Box = { id: string; type: string; top: number; left: number; width: number; height: number };

export function CanvasOverlay({ selected, onSelect, labelOf, bar, onAdd, revision }: {
  selected: string | null;
  onSelect: (id: string | null) => void;
  labelOf: (id: string) => string;
  /** Action bar for the selected section (desktop); phones show it in the bottom action row instead. */
  bar: ReactNode;
  /** "+ Add section" below a section; null for the footer. */
  onAdd: ((afterId: string) => void) | null;
  /** Changes whenever the website does, so outlines follow the new layout. */
  revision: unknown;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [hover, setHover] = useState<string | null>(null);

  const measure = useCallback(() => {
    const host = root.current?.parentElement;
    if (!host) return;
    const base = host.getBoundingClientRect();
    const next: Box[] = [];
    host.querySelectorAll<HTMLElement>("[data-site-section]").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.height < 1) return;
      next.push({ id: el.dataset["siteSection"] ?? "", type: el.dataset["siteType"] ?? "", top: r.top - base.top, left: r.left - base.left, width: r.width, height: r.height });
    });
    setBoxes((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  }, []);

  useLayoutEffect(() => {
    measure();
    const raf = requestAnimationFrame(measure);
    const t = window.setTimeout(measure, 400);
    return () => { cancelAnimationFrame(raf); window.clearTimeout(t); };
  }, [measure, revision]);

  useLayoutEffect(() => {
    const host = root.current?.parentElement;
    if (!host) return;
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    const own = (t: EventTarget | null) => t instanceof Node && !!root.current?.contains(t);
    const sectionAt = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>("[data-site-section]")?.dataset["siteSection"] ?? null : null);
    const move = (e: PointerEvent) => { if (e.pointerType === "mouse" && !own(e.target)) setHover(sectionAt(e.target)); };
    const leave = () => setHover(null);
    // Capture: the site's own links and buttons never fire inside the editor; a click selects instead.
    const click = (e: MouseEvent) => {
      if (own(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
      onSelect(sectionAt(e.target));
    };
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    host.addEventListener("click", click, true);
    return () => { ro.disconnect(); host.removeEventListener("pointermove", move); host.removeEventListener("pointerleave", leave); host.removeEventListener("click", click, true); };
  }, [measure, onSelect]);

  const sel = boxes.find((b) => b.id === selected);
  const hov = hover && hover !== selected ? boxes.find((b) => b.id === hover) : undefined;
  const tab = (id: string) => (
    <span className="absolute left-0 top-0 inline-flex h-8 items-center rounded-br-lg px-3 text-[13px] font-medium text-white" style={{ background: TAB }}>{labelOf(id)}</span>
  );
  const add = (b: Box) => (onAdd && b.type !== "footer" ? (
    <button type="button" onClick={() => onAdd(b.id)} className="pointer-events-auto absolute bottom-0 left-1/2 z-20 inline-flex h-9 -translate-x-1/2 translate-y-1/2 items-center gap-1.5 rounded-full border bg-white px-4 text-[13px] font-medium text-[#2B2622] shadow-[0_4px_14px_rgba(43,38,34,0.14)] focus-visible:outline-2 focus-visible:outline-ring" style={{ borderColor: OUTLINE }}>
      <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />Add section
    </button>
  ) : null);

  return (
    <div ref={root} className="pointer-events-none absolute inset-0 z-10" data-editor-chrome="">
      {hov ? (
        <div className="absolute" style={{ top: hov.top, left: hov.left, width: hov.width, height: hov.height, boxShadow: "none", outline: `2px dashed ${OUTLINE}`, outlineOffset: -2 }}>
          {tab(hov.id)}
          {add(hov)}
        </div>
      ) : null}
      {sel ? (
        <div data-testid="selected-section" className="absolute" style={{ top: sel.top, left: sel.left, width: sel.width, height: sel.height, outline: `2px solid ${OUTLINE}`, outlineOffset: -2 }}>
          {tab(sel.id)}
          {(["left-0 top-0", "right-0 top-0", "left-0 bottom-0", "right-0 bottom-0"] as const).map((c) => <span key={c} aria-hidden="true" className={cn("absolute size-2.5 border-2 bg-white", c)} style={{ borderColor: OUTLINE }} />)}
          {bar ? (
            sel.height >= 140 ? (
              // Sticky inside the outline: on tall sections the bar stays at the visible top of the section.
              <div className="absolute inset-x-0 bottom-6 top-11">
                <div className="sticky top-3 flex justify-center px-2">{bar}</div>
              </div>
            ) : (
              <div className="absolute inset-x-0 top-full z-20 mt-2 flex justify-center px-2">{bar}</div>
            )
          ) : null}
          {add(sel)}
        </div>
      ) : null}
    </div>
  );
}
