/** Colour tiles (five sets, Original, Your colour) shared by the one-time colour step and the Colours panel. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check } from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { WebsiteConfig } from "@/lib/site/config";
import { activePalette, applyCustomAccent, applyPalette, customAccent, normaliseHex, websiteThemes, type SiteColours } from "@/lib/site/themes";
import { cn } from "@/lib/utils";

function Swatches({ c }: { c: SiteColours }) {
  return (
    <span className="flex h-12 w-full overflow-hidden rounded-[10px] border border-home-line" aria-hidden="true">
      {[c.bg, c.surface, c.ink, c.accent].map((hex, i) => <span key={i} className="h-full flex-1" style={{ background: hex }} />)}
    </span>
  );
}

function Tile({ on, label, onClick, children }: { on: boolean; label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" role="radio" aria-checked={on} onClick={onClick} className="group w-[104px] shrink-0 rounded-[12px] p-1.5 text-left outline-hidden focus-visible:outline-2 focus-visible:outline-home-bronze">
      <span className={cn("relative block rounded-[12px] p-0.5 ring-1 transition-shadow duration-200", on ? "ring-2 ring-home-bronze" : "ring-transparent group-hover:ring-home-line-hover")}>
        {children}
        {on ? <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-home-bronze text-home-on-bronze"><Check className="size-3" aria-hidden="true" /></span> : null}
      </span>
      <span className="mt-1.5 line-clamp-2 block text-[12px] leading-tight text-home-ink">{label}</span>
    </button>
  );
}

function YourColour({ config, onChange, on }: { config: WebsiteConfig; onChange: (next: WebsiteConfig, key: string) => void; on: boolean }) {
  const [open, setOpen] = useState(false);
  const [hex, setHex] = useState(on ? config.theme.colours.accent : "#8A6A3E");
  const base = config.theme.colours;
  const result = customAccent(base, hex);
  const set = (value: string) => {
    setHex(value);
    if (normaliseHex(value)) onChange(applyCustomAccent(config, value), "palette-custom");
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" role="radio" aria-checked={on} aria-haspopup="dialog" className="group w-[104px] shrink-0 rounded-[12px] p-1.5 text-left outline-hidden focus-visible:outline-2 focus-visible:outline-home-bronze">
          <span className={cn("relative block rounded-[12px] p-0.5 ring-1 transition-shadow duration-200", on ? "ring-2 ring-home-bronze" : "ring-transparent group-hover:ring-home-line-hover")}>
            <span className="grid h-12 place-items-center rounded-[10px] border border-home-line" style={{ background: "conic-gradient(from 90deg, #B5523B, #C7A66A, #71836F, #4F6D8A, #8A5A83, #B5523B)" }} aria-hidden="true">
              <span className="size-6 rounded-full border-2 border-white" style={{ background: on ? base.accent : "#FFFFFF" }} />
            </span>
            {on ? <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-home-bronze text-home-on-bronze"><Check className="size-3" aria-hidden="true" /></span> : null}
          </span>
          <span className="mt-1.5 block text-[12px] leading-tight text-home-ink">Your colour</span>
        </button>
      </PopoverTrigger>
      <PopoverContent side="top" className="z-[90] w-64 rounded-[14px] border-home-line p-4">
        <div className="flex items-center gap-3">
          <input type="color" aria-label="Pick your colour" value={normaliseHex(hex) ?? "#000000"} onChange={(e) => set(e.target.value)} className="size-11 shrink-0 cursor-pointer rounded-[10px] border border-home-line bg-transparent p-0.5" />
          <div className="min-w-0 flex-1">
            <label htmlFor="your-colour-hex" className="text-[12px] text-home-ink-muted">HEX</label>
            <input id="your-colour-hex" value={hex} maxLength={7} spellCheck={false} onChange={(e) => set(e.target.value)} className="mt-0.5 h-10 w-full rounded-[10px] border border-home-line bg-home-surface px-3 font-mono text-[14px] uppercase text-home-ink focus-visible:outline-2 focus-visible:outline-home-bronze" aria-invalid={!result} />
          </div>
        </div>
        {!result ? <p className="mt-2 text-[12px] text-destructive">Enter a colour like #8A6A3E.</p> : null}
        {result?.adjusted ? (
          <p className="mt-3 flex items-center gap-2 text-[12px] leading-snug text-home-ink-muted">
            <span className="size-4 shrink-0 rounded-full border border-home-line" style={{ background: result.used }} aria-hidden="true" />
            Too light to read here, so a deeper shade ({result.used}) is used.
          </p>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

export function ColourTiles({ config, original, onChange, className }: { config: WebsiteConfig; original: SiteColours; onChange: (next: WebsiteConfig, key: string) => void; className?: string }) {
  const active = activePalette(config);
  return (
    <div role="radiogroup" aria-label="Colours" className={cn("flex gap-1 overflow-x-auto pb-1 [scrollbar-width:thin]", className)}>
      {websiteThemes.map((t) => (
        <Tile key={t.id} on={active === t.id} label={t.name} onClick={() => onChange(applyPalette(config, t.id, original), `palette-${t.id}`)}><Swatches c={t.colours} /></Tile>
      ))}
      <YourColour config={config} onChange={onChange} on={active === "custom"} />
      <Tile on={active === "original"} label="Original" onClick={() => onChange(applyPalette(config, "original", original), "palette-original")}><Swatches c={original} /></Tile>
    </div>
  );
}

/** One compact floating sheet shown the first time a new website opens; the site stays live behind it. */
export function ColourStep({ config, original, onChange, onContinue, onSkip }: { config: WebsiteConfig; original: SiteColours; onChange: (next: WebsiteConfig, key: string) => void; onContinue: () => void; onSkip: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.querySelector<HTMLElement>("[role=radio]")?.focus({ preventScroll: true }); }, []);
  return (
    <div ref={ref} role="dialog" aria-modal="false" aria-labelledby="colour-step-title" className="fixed inset-x-3 bottom-20 z-[60] mx-auto max-w-[860px] rounded-[14px] border border-home-line bg-home-surface p-5 shadow-[var(--home-shadow-hover)] duration-300 animate-in fade-in-0 slide-in-from-bottom-4 motion-reduce:animate-none lg:bottom-6">
      <h2 id="colour-step-title" className="font-display text-[22px] leading-none text-home-ink">Choose your colours</h2>
      <ColourTiles config={config} original={original} onChange={onChange} className="mt-4" />
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={onSkip} className="inline-flex h-11 items-center rounded-[14px] px-5 text-[14px] text-home-ink-muted hover:text-home-ink focus-visible:outline-2 focus-visible:outline-home-bronze">Skip</button>
        <button type="button" onClick={onContinue} className="inline-flex h-11 items-center rounded-[14px] bg-home-bronze px-6 text-[14px] font-medium text-home-on-bronze hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-bronze">Continue</button>
      </div>
    </div>
  );
}
