import { useEffect, useState } from "react";
import { Crosshair, SlidersHorizontal } from "lucide-react";

import { smartScore, type ExperienceConfig, type FinalTransition, type Variation } from "@/lib/experience-model";
import { backgroundSwatches, fontPresets, openingTemplates, textSwatches, type OpeningTemplateId } from "@/lib/studio-presets";
import { Chip, DarkPopover, Label, Segmented, WriteButton } from "./controls";
import { ExperienceFrame } from "./Player";
import { useStudio } from "./StudioContext";

type Show = keyof ExperienceConfig["opening"]["show"];
const showChips: { id: Show; name: string }[] = [
  { id: "names", name: "Names" }, { id: "date", name: "Date" }, { id: "message", name: "Message" }, { id: "logo", name: "Logo" },
  { id: "photographer", name: "Photographer" }, { id: "studio", name: "Studio" }, { id: "social", name: "Social links" },
];

function TemplateThumb({ id, name }: { id: OpeningTemplateId; name: string }) {
  const { config, photos, ctx, set, setHover, jump } = useStudio();
  const [hover, setHoverLocal] = useState(false);
  const [t, setT] = useState(9.9);
  useEffect(() => {
    if (!hover) { setT(9.9); return; }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => { setT(((now - start) / 1000) * (10 / 3) % 10); frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [hover]);
  const look = { ...config, opening: { ...config.opening, templateId: id } };
  const active = config.opening.templateId === id;
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => { set((c) => ({ ...c, opening: { ...c.opening, templateId: id } })); jump(0); }}
      onMouseEnter={() => { setHoverLocal(true); setHover((c) => ({ ...c, opening: { ...c.opening, templateId: id } })); }}
      onMouseLeave={() => { setHoverLocal(false); setHover(null); }}
      className={`group overflow-hidden rounded-lg border text-left ${active ? "border-[#D9B26F] ring-1 ring-[#D9B26F]" : "border-border hover:border-border-strong"}`}
    >
      <ExperienceFrame config={look} photos={photos} ctx={ctx} time={t} className="aspect-video w-full" />
      <span className="block truncate px-2 py-1 text-[11px] text-text-secondary">{name}</span>
    </button>
  );
}

export function StepOpening() {
  const { config, photos, ctx, set } = useStudio();
  const o = config.opening;
  const patch = (p: Partial<ExperienceConfig["opening"]>, key?: string) => set((c) => ({ ...c, opening: { ...c.opening, ...p } }), key);
  const cover = photos.find((p) => p.id === o.coverId) ?? photos[0];
  const picks = [...photos].sort((a, b) => smartScore(b) - smartScore(a)).slice(0, 9);

  return (
    <div className="grid gap-3 max-md:gap-2">
      <div>
        <Label>Opening · 10 seconds</Label>
        <div className="grid grid-cols-3 gap-2 max-md:flex max-md:overflow-x-auto max-md:[&>*]:w-28 max-md:[&>*]:shrink-0">
          {openingTemplates.map((t) => <TemplateThumb key={t.id} id={t.id} name={t.name} />)}
        </div>
      </div>

      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <DarkPopover
          trigger={
            <button type="button" className="relative size-14 overflow-hidden rounded-lg border border-border" aria-label="Change cover photo">
              {cover ? <img src={cover.url} alt="" className="size-full object-cover" style={{ objectPosition: `${o.focalX}% ${o.focalY}%` }} /> : null}
            </button>
          }
        >
          <Label>Top picks</Label>
          <div className="grid grid-cols-5 gap-1.5">
            {picks.map((p) => (
              <button key={p.id} type="button" aria-pressed={p.id === o.coverId} onClick={() => patch({ coverId: p.id })} className={`aspect-square overflow-hidden rounded-md ${p.id === o.coverId ? "ring-2 ring-[#D9B26F]" : ""}`}>
                <img src={p.url} alt="" className="size-full object-cover" />
              </button>
            ))}
          </div>
          <Label>Tap the face to keep it in frame</Label>
          {cover ? (
            <button
              type="button"
              className="relative block aspect-[4/3] w-full overflow-hidden rounded-md"
              aria-label="Set focal point"
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                patch({ focalX: Math.round(((e.clientX - r.left) / r.width) * 100), focalY: Math.round(((e.clientY - r.top) / r.height) * 100) });
              }}
            >
              <img src={cover.url} alt="" className="size-full object-cover" />
              <Crosshair aria-hidden="true" className="absolute size-6 -translate-x-1/2 -translate-y-1/2 text-[#F1D9A8] drop-shadow" style={{ left: `${o.focalX}%`, top: `${o.focalY}%` }} />
            </button>
          ) : null}
        </DarkPopover>
        <div className="min-w-0">
          <p className="text-xs text-foreground">Cover photo</p>
          <p className="truncate text-[11px] text-text-muted">Auto-picked · tap to change or reposition</p>
        </div>
      </div>

      <div>
        <Label aside={<WriteButton names={ctx.names} onPick={(text) => patch({ message: text })} />}>Welcome message</Label>
        <textarea
          rows={2}
          maxLength={120}
          value={o.message}
          onChange={(e) => patch({ message: e.target.value }, "message")}
          aria-label="Welcome message"
          className="w-full resize-none rounded-lg border border-border bg-transparent px-3 py-2 text-sm leading-5 text-foreground outline-hidden focus:border-[#D9B26F]"
        />
      </div>

      <div>
        <Label aside={<FineTune />}>Show</Label>
        <div className="flex flex-wrap gap-1.5 max-md:flex-nowrap max-md:overflow-x-auto max-md:pb-0.5">
          {showChips.map((c) => (
            <Chip key={c.id} active={o.show[c.id]} onClick={() => patch({ show: { ...o.show, [c.id]: !o.show[c.id] } })}>{c.name}</Chip>
          ))}
        </div>
      </div>
    </div>
  );
}

function Swatches({ value, list, onPick, label }: { value: string; list: string[]; onPick: (c: string) => void; label: string }) {
  return (
    <div className="flex gap-1.5" role="radiogroup" aria-label={label}>
      {list.map((c) => (
        <button key={c} type="button" role="radio" aria-checked={value === c} aria-label={c} onClick={() => onPick(c)} className={`size-6 rounded-full border border-border ${value === c ? "ring-2 ring-[#D9B26F] ring-offset-2 ring-offset-panel" : ""}`} style={{ background: c }} />
      ))}
    </div>
  );
}

function FineTune() {
  const { config, set } = useStudio();
  const o = config.opening;
  const patch = (p: Partial<ExperienceConfig["opening"]>) => set((c) => ({ ...c, opening: { ...c.opening, ...p } }));
  return (
    <DarkPopover
      trigger={
        <button type="button" className="inline-flex h-7 items-center gap-1.5 rounded-full border border-border px-2.5 text-[11px] text-text-secondary hover:text-foreground">
          <SlidersHorizontal aria-hidden="true" className="size-3" /> Fine-tune
        </button>
      }
    >
      <div className="grid gap-3 max-md:gap-2">
        <div><Label>Background</Label><Swatches label="Background colour" value={o.bg} list={backgroundSwatches} onPick={(bg) => patch({ bg })} /></div>
        <div><Label>Text colour</Label><Swatches label="Text colour" value={o.textColor} list={textSwatches} onPick={(textColor) => patch({ textColor })} /></div>
        <div><Label>Font</Label><Segmented label="Font" value={o.fontId} options={fontPresets.map((f) => ({ id: f.id, name: f.name }))} onChange={(fontId) => patch({ fontId })} /></div>
        <div><Label>Alignment</Label><Segmented label="Alignment" value={o.align} options={[{ id: "left", name: "Left" }, { id: "center", name: "Centre" }, { id: "right", name: "Right" }]} onChange={(align) => patch({ align })} /></div>
        <div><Label>Text position</Label><Segmented label="Text position" value={o.position} options={[{ id: "top", name: "Top" }, { id: "middle", name: "Middle" }, { id: "bottom", name: "Bottom" }]} onChange={(position) => patch({ position })} /></div>
        <div><Label>Animation</Label><Segmented<Variation> label="Animation" value={o.variation} options={[{ id: "soft", name: "Soft" }, { id: "classic", name: "Classic" }, { id: "bold", name: "Bold" }]} onChange={(variation) => patch({ variation })} /></div>
        <div><Label>Logo size</Label><Segmented label="Logo size" value={String(o.logoSize)} options={[{ id: "32", name: "Small" }, { id: "44", name: "Medium" }, { id: "60", name: "Large" }]} onChange={(v) => patch({ logoSize: Number(v) })} /></div>
        <div><Label>Into the slideshow</Label><Segmented<FinalTransition> label="Final transition" value={o.finalTransition} options={[{ id: "crossfade", name: "Fade" }, { id: "zoom", name: "Zoom" }, { id: "dip", name: "Dip" }, { id: "light", name: "Light" }]} onChange={(finalTransition) => patch({ finalTransition })} /></div>
      </div>
    </DarkPopover>
  );
}
