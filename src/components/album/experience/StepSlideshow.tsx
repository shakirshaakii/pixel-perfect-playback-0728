import { useState } from "react";
import { Check, Sparkles } from "lucide-react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { arrangeStory, selectPhotos, type ExperienceConfig } from "@/lib/experience-model";
import { motions, paces, selectionModes, slideStyles, transitionCollections, transitionNames, type SelectionMode, type TransitionId } from "@/lib/studio-presets";
import { Chip, Label, Segmented } from "./controls";
import { useStudio } from "./StudioContext";

export function StepSlideshow({ onCreate }: { onCreate: () => void }) {
  const { config, photos, ctx, set, setHover } = useStudio();
  const s = config.slideshow;
  const [picker, setPicker] = useState(false);
  const [arranging, setArranging] = useState(false);
  const patch = (p: Partial<ExperienceConfig["slideshow"]>) => set((c) => ({ ...c, slideshow: { ...c.slideshow, ...p, order: c.slideshow.order && !("order" in p) && ("mode" in p || "events" in p || "customIds" in p) ? arrangeStory(photos, selectPhotos(photos, { ...c.slideshow, ...p })) : (p.order !== undefined ? p.order : c.slideshow.order) } }));
  const count = selectPhotos(photos, s).length;

  const create = () => {
    setArranging(true);
    window.setTimeout(() => {
      set((c) => ({ ...c, slideshow: { ...c.slideshow, order: arrangeStory(photos, selectPhotos(photos, c.slideshow)) } }));
      setArranging(false);
      onCreate();
    }, 2400);
  };

  return (
    <div className="grid gap-3 max-md:gap-2">
      <div>
        <Label aside={<span className="text-[11px] tabular-nums text-[#F1D9A8]" aria-live="polite">{count} photos selected</span>}>Which photos?</Label>
        <div className="grid grid-cols-4 gap-1.5 max-md:flex max-md:overflow-x-auto max-md:pb-0.5">
          {selectionModes.map((m) => (
            <Chip key={m.id} active={s.mode === m.id} title={m.id === "smart" ? "Recommended" : undefined} onClick={() => { patch({ mode: m.id as SelectionMode }); if (m.id === "custom") setPicker(true); }}>
              {m.id === "smart" ? "✦ AI Smart" : m.name}
            </Chip>
          ))}
        </div>
        {s.mode === "event" ? (
          <div className="mt-1.5 flex gap-1.5 overflow-x-auto">
            {ctx.events.map((e) => (
              <Chip key={e} active={s.events.includes(e)} onClick={() => patch({ events: s.events.includes(e) ? s.events.filter((x) => x !== e) : [...s.events, e] })}>{e}</Chip>
            ))}
          </div>
        ) : null}
      </div>

      <div>
        <Label>Style</Label>
        <div className="flex flex-wrap gap-1.5 max-md:flex-nowrap max-md:overflow-x-auto max-md:pb-0.5">
          {slideStyles.map((st) => (
            <Chip key={st.id} active={s.styleId === st.id} onClick={() => patch({ styleId: st.id })} onHover={(on) => setHover(on ? (c) => ({ ...c, slideshow: { ...c.slideshow, styleId: st.id } }) : null)}>{st.name}</Chip>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div><Label>Pace</Label><Segmented label="Pace" value={s.paceId} options={paces} onChange={(paceId) => patch({ paceId })} /></div>
        <div><Label>Motion</Label><Segmented label="Motion" value={s.motionId} options={motions} onChange={(motionId) => patch({ motionId })} /></div>
      </div>

      <div>
        <Label>Transitions</Label>
        <select
          aria-label="Transitions"
          value={s.transition}
          onChange={(e) => patch({ transition: e.target.value })}
          className="h-9 w-full rounded-lg border border-border bg-panel px-2.5 text-sm text-foreground"
        >
          <option value="auto">Auto, professionally balanced</option>
          {transitionCollections.map((c) => <option key={c.id} value={`set:${c.id}`}>{c.name}</option>)}
          {(Object.keys(transitionNames) as TransitionId[]).map((id) => <option key={id} value={id}>Only: {transitionNames[id]}</option>)}
        </select>
      </div>

      <button type="button" onClick={create} disabled={arranging || count === 0} className="relative flex h-11 items-center justify-center gap-2 overflow-hidden rounded-lg bg-[#D9B26F] text-sm font-semibold text-[#1a1408] hover:bg-[#E3C58F] disabled:opacity-80">
        {arranging ? <span className="absolute inset-y-0 left-0 bg-white/30 [animation:ds-arrange_2.4s_linear_forwards]" /> : null}
        {s.order && !arranging ? <Check aria-hidden="true" className="size-4" /> : <Sparkles aria-hidden="true" className="size-4" />}
        <span className="relative">{arranging ? "Arranging your story…" : s.order ? "Recreate Cinematic Slideshow" : "Create Cinematic Slideshow"}</span>
      </button>

      <Dialog open={picker} onOpenChange={setPicker}>
        <DialogContent className="max-w-2xl">
          <DialogTitle>Choose photos · {s.customIds.length} selected</DialogTitle>
          <div className="grid max-h-[60vh] grid-cols-6 gap-2 overflow-y-auto">
            {photos.map((p) => {
              const on = s.customIds.includes(p.id);
              return (
                <button key={p.id} type="button" aria-pressed={on} onClick={() => patch({ customIds: on ? s.customIds.filter((x) => x !== p.id) : [...s.customIds, p.id] })} className={`relative aspect-square overflow-hidden rounded-md ${on ? "ring-2 ring-primary ring-offset-2" : "opacity-70"}`}>
                  <img src={p.url} alt="" className="size-full object-cover" />
                  {on ? <Check aria-hidden="true" className="absolute right-1 top-1 size-4 rounded-full bg-primary p-0.5 text-primary-foreground" /> : null}
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
