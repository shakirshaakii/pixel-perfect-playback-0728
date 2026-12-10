/**
 * Reusable spotlight tour on the real interface: soft dim, a ring around the element, a small
 * card with Back / Next / Skip and "2 of 5". Esc exits. Steps whose element isn't on screen are skipped.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { visibleSteps, type Tour, type TourStep } from "@/lib/assistant/tours";

function isVisible(selector: string): boolean {
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}

type Rect = { top: number; left: number; width: number; height: number };

export function GuidedTour({ tour, onExit }: { tour: Tour; onExit: (completed: boolean) => void }) {
  const [steps, setSteps] = useState<{ step: TourStep; selector: string }[] | null>(null);
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardH, setCardH] = useState(160);

  // Wait up to 3s for the page (the tour may have just navigated there).
  useEffect(() => {
    let tries = 0;
    const id = setInterval(() => {
      tries += 1;
      const found = visibleSteps(tour, isVisible);
      if (found.length === tour.steps.length || (tries >= 30 && found.length) || (tries >= 6 && found.length >= 2)) {
        clearInterval(id);
        setSteps(found);
      } else if (tries >= 30) {
        clearInterval(id);
        setSteps([]);
      }
    }, 100);
    return () => clearInterval(id);
  }, [tour]);

  const current = steps?.[index] ?? null;

  const measure = useCallback(() => {
    if (!current) return;
    const el = document.querySelector<HTMLElement>(current.selector);
    if (!el) return;
    const r = el.getBoundingClientRect();
    setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
  }, [current]);

  useLayoutEffect(() => {
    if (!current) return;
    const el = document.querySelector<HTMLElement>(current.selector);
    el?.scrollIntoView({ block: "nearest", inline: "nearest" });
    measure();
    cardRef.current?.focus();
    if (cardRef.current) setCardH(cardRef.current.offsetHeight);
  }, [current, measure]);

  useEffect(() => {
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => { window.removeEventListener("resize", measure); window.removeEventListener("scroll", measure, true); };
  }, [measure]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onExit(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onExit]);

  if (steps === null) return null;
  if (!steps.length || !current || !rect) {
    return steps.length ? null : (
      <div data-assistant role="status" className="fixed bottom-24 left-1/2 z-[80] -translate-x-1/2 rounded-2xl border border-border bg-panel px-4 py-3 text-sm text-foreground shadow-lg">
        This tour is not available on this screen.
        <button type="button" onClick={() => onExit(false)} className="ml-3 text-accent-text underline underline-offset-4">Close</button>
      </div>
    );
  }

  const pad = 6;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const cardW = Math.min(320, vw - 32);
  const below = rect.top + rect.height + pad + 12 + cardH < vh;
  const top = below ? rect.top + rect.height + pad + 12 : Math.max(16, rect.top - pad - 12 - cardH);
  const left = Math.min(Math.max(16, rect.left + rect.width / 2 - cardW / 2), vw - cardW - 16);
  const last = index === steps.length - 1;

  return (
    <div data-assistant className="fixed inset-0 z-[80]">
      <button type="button" aria-label="Exit tour" tabIndex={-1} onClick={() => onExit(false)} className="absolute inset-0 cursor-default" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute rounded-xl ring-2 ring-primary transition-all duration-200 motion-reduce:transition-none"
        style={{ top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: rect.height + pad * 2, boxShadow: "0 0 0 9999px rgba(43,38,34,0.45)" }}
      />
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        tabIndex={-1}
        className="absolute rounded-2xl border border-border bg-panel p-4 text-foreground shadow-[0_24px_80px_rgba(43,38,34,0.18)] outline-hidden"
        style={{ top, left, width: cardW }}
      >
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-text-secondary">{index + 1} of {steps.length}</p>
        <p id="tour-title" className="mt-1 font-display text-[20px] leading-tight">{current.step.title}</p>
        <p id="tour-body" className="mt-1 text-sm leading-6 text-text-secondary">{current.step.body}</p>
        <div className="mt-4 flex items-center justify-between gap-2">
          <button type="button" onClick={() => onExit(false)} className="min-h-10 rounded-full px-3 text-sm text-text-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">Skip</button>
          <div className="flex gap-2">
            {index > 0 ? <button type="button" onClick={() => setIndex(index - 1)} className="min-h-10 rounded-full border border-border px-4 text-sm hover:border-border-strong focus-visible:outline-2 focus-visible:outline-ring">Back</button> : null}
            <button type="button" onClick={() => (last ? onExit(true) : setIndex(index + 1))} className="min-h-10 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-ring">{last ? "Done" : "Next"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
