import { useRef } from "react";
import { ArrowDown, ArrowUp, GripVertical, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStudio } from "@/components/StudioIdentity";
import { formatDuration } from "@/lib/build-model";
import type { StudioContext, StudioPhoto, ExperienceConfig } from "@/lib/experience-model";
import {
  effectiveExperience,
  eligiblePhotos,
  safeContact,
  setSection,
  type ExperienceOverrides,
  type ExperienceV2,
  type ShowField,
} from "@/lib/experience/model";
import {
  introDesigns,
  outroDesigns,
  slideshowDesigns,
  transitionDesigns,
} from "@/lib/experience/catalogue";
import { AnimatedTile, Chip, Field, FineTune, ToolButton } from "./redesign-ui";

export type PanelProps = {
  config: ExperienceV2;
  photos: StudioPhoto[];
  ctx: StudioContext;
  set: (recipe: (c: ExperienceConfig) => ExperienceConfig, key?: string) => void;
  /** Jump the playhead; with loop, the preview keeps repeating that section. */
  preview: (section: "intro" | "slideshow" | "outro") => void;
  onBuild: () => void;
  onContent: () => void;
  notify: (s: string) => void;
  total: number;
  opening: number;
  outroStart: number;
  slides: number;
};
export function PanelTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <h2 className="truncate text-lg font-medium text-foreground">{title}</h2>
      {children ? <div className="flex items-center gap-2">{children}</div> : null}
    </div>
  );
}
function usePatch(props: PanelProps) {
  return <K extends keyof ExperienceOverrides>(
    section: K,
    patch: ExperienceOverrides[K],
    key?: string,
  ) => props.set((c) => setSection(c as ExperienceV2, section, patch), key);
}
export function IntroPanel(props: PanelProps) {
  const { config, photos, ctx, preview } = props;
  const i = effectiveExperience(config).intro;
  const patch = usePatch(props);
  return (
    <div className="grid gap-5">
      <PanelTitle title="Intro">
        <Button variant="outline" className="h-8 px-3 text-xs" onClick={() => preview("intro")}>
          <Play />
          Preview intro
        </Button>
      </PanelTitle>
      <p className="text-xs text-text-secondary">About 10 seconds. Changes only the intro.</p>
      <div className="grid grid-cols-2 gap-3" aria-label="Intro designs">
        {introDesigns.map(([id, label]) => (
          <AnimatedTile
            key={id}
            label={label}
            selected={i.designId === id}
            config={setSection(config, "intro", { designId: id })}
            photos={photos}
            ctx={ctx}
            onClick={() => patch("intro", { designId: id })}
          />
        ))}
      </div>
      <FineTune>
        <div className="grid gap-2">
          <p className="text-xs font-medium">Font pairing</p>
          <div className="flex flex-wrap gap-2">
            {(["classic", "editorial", "modern", "romantic"] as const).map((font) => (
              <Chip
                key={font}
                active={i.fontPairing === font}
                onClick={() => patch("intro", { fontPairing: font })}
              >
                <span className="capitalize">{font}</span>
              </Chip>
            ))}
          </div>
        </div>
        <div className="grid gap-2">
          <p className="text-xs font-medium">Text position</p>
          <div className="flex gap-2">
            {(["top", "middle", "bottom"] as const).map((pos) => (
              <Chip key={pos} active={i.position === pos} onClick={() => patch("intro", { position: pos })}>
                <span className="capitalize">{pos}</span>
              </Chip>
            ))}
          </div>
        </div>
        <div className="grid gap-2">
          <p className="text-xs font-medium">Cover image</p>
          <div className="grid max-h-56 grid-cols-4 gap-2 overflow-y-auto">
            {photos.slice(0, 120).map((photo, n) => (
              <Button
                key={photo.id}
                variant="ghost"
                aria-label={`Use photo ${n + 1} as intro cover`}
                aria-pressed={i.coverId === photo.id}
                onClick={() => patch("intro", { coverId: photo.id })}
                className={`aspect-square h-auto overflow-hidden p-0 ${i.coverId === photo.id ? "ring-2 ring-primary ring-offset-2 ring-offset-panel" : ""}`}
              >
                <img
                  src={photo.url}
                  alt=""
                  loading="lazy"
                  className="size-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.visibility = "hidden";
                  }}
                />
              </Button>
            ))}
          </div>
        </div>
      </FineTune>
    </div>
  );
}
export function SlideshowPanel(props: PanelProps) {
  const { config, photos, ctx, onBuild, total, opening, slides } = props;
  const e = effectiveExperience(config);
  const patch = usePatch(props);
  const all = eligiblePhotos(photos);
  const events = new Set(all.map((p) => p.event)).size;
  const fixed = opening + (e.outro.designId === "none" ? 0 : 8);
  const over = all.length * 2.5 + fixed > 300;
  return (
    <div className="grid gap-5">
      <PanelTitle title="Slideshow">
        <Button variant="outline" className="h-8 px-3 text-xs" onClick={() => props.preview("slideshow")}>
          <Play />
          Preview
        </Button>
      </PanelTitle>
      <div className="grid gap-1 border-y border-border py-3 text-xs">
        <p>
          Using {slides} photo{slides === 1 ? "" : "s"} from {events} event{events === 1 ? "" : "s"} · about{" "}
          {formatDuration(total)}
        </p>
        <button
          type="button"
          onClick={onBuild}
          className="justify-self-start text-[13px] text-accent-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
        >
          Change order in Album Builder
        </button>
      </div>
      {over ? (
        <div className="grid gap-2 rounded-md border border-border p-3">
          <p className="text-xs leading-5 text-text-secondary">
            All {all.length} photos would run past about 5 minutes, so each photo shows for at least
            2.5 seconds.
          </p>
          <label className="flex items-center justify-between gap-3 text-xs">
            Use highlights
            <input
              type="checkbox"
              role="switch"
              className="size-4 accent-primary"
              checked={e.slideshow.highlights}
              onChange={() => patch("slideshow", { highlights: !e.slideshow.highlights })}
            />
          </label>
        </div>
      ) : null}
      <div className="grid gap-2">
        <p className="text-xs font-medium">Style</p>
        <div className="grid grid-cols-2 gap-3" aria-label="Slideshow styles">
          {slideshowDesigns.map(([id, label]) => (
            <AnimatedTile
              key={id}
              label={label}
              selected={e.slideshow.styleId === id}
              config={setSection(config, "slideshow", { styleId: id })}
              photos={photos}
              ctx={ctx}
              start={opening}
              onClick={() => patch("slideshow", { styleId: id })}
            />
          ))}
        </div>
      </div>
      <div className="grid gap-2">
        <p className="text-xs font-medium">Transition</p>
        <div className="grid grid-cols-2 gap-3" aria-label="Transitions">
          <Button
            variant="outline"
            aria-pressed={!config.overrides.slideshow.transitionFamily}
            className={`h-auto min-h-16 rounded-md text-xs ${!config.overrides.slideshow.transitionFamily ? "ring-2 ring-primary ring-offset-2 ring-offset-panel" : ""}`}
            onClick={() =>
              props.set((c) => {
                const v = c as ExperienceV2;
                const next = { ...v.overrides.slideshow };
                delete next.transitionFamily;
                return { ...v, overrides: { ...v.overrides, slideshow: next } };
              })
            }
          >
            Template default
          </Button>
          {transitionDesigns.map(([id, label]) => (
            <AnimatedTile
              key={id}
              label={label}
              selected={config.overrides.slideshow.transitionFamily === id}
              config={setSection(config, "slideshow", { transitionFamily: id })}
              photos={photos}
              ctx={ctx}
              start={opening + 0.2}
              onClick={() => patch("slideshow", { transitionFamily: id })}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
export const showLabels: Record<ShowField, string> = {
  studio: "Studio name",
  logo: "Logo",
  instagram: "Instagram",
  website: "Website",
  whatsapp: "WhatsApp",
  phone: "Phone",
  message: "Closing message",
  portfolio: "Portfolio",
};
const outroDefaults: Partial<Record<string, ShowField[]>> = {
  portfolio: ["logo", "studio", "message", "portfolio"],
  contact: ["logo", "studio", "message", "instagram", "phone", "whatsapp"],
  website: ["logo", "studio", "website"],
};
export function OutroPanel(props: PanelProps) {
  const { config, photos, ctx, outroStart, onContent } = props;
  const o = effectiveExperience(config).outro;
  const patch = usePatch(props);
  const studio = useStudio();
  const fields = config.overrides.outro.fields ?? o.fields;
  const drag = useRef<ShowField | null>(null);
  const move = (field: ShowField, by: number) => {
    const list = [...fields];
    const from = list.indexOf(field);
    const to = from + by;
    if (from < 0 || to < 0 || to >= list.length) return;
    list.splice(from, 1);
    list.splice(to, 0, field);
    patch("outro", { fields: list });
  };
  const contact = (k: "website" | "instagram" | "whatsapp" | "phone") =>
    o[k] || (k === "whatsapp" ? config.contactDefaults?.whatsapp : studio[k]) || "";
  const missing = fields.filter(
    (f): f is "website" | "instagram" | "whatsapp" | "phone" =>
      (f === "website" || f === "instagram" || f === "whatsapp" || f === "phone") &&
      !safeContact(contact(f), f),
  );
  return (
    <div className="grid gap-5">
      <PanelTitle title="Outro">
        <Button variant="outline" className="h-8 px-3 text-xs" onClick={() => props.preview("outro")}>
          <Play />
          Preview outro
        </Button>
      </PanelTitle>
      <p className="text-xs text-text-secondary">About 8 seconds. Changes only the outro.</p>
      <div className="grid grid-cols-2 gap-3" aria-label="Outro designs">
        {outroDesigns.map(([id, label]) => (
          <AnimatedTile
            key={id}
            label={label}
            selected={o.designId === id}
            config={setSection(config, "outro", { designId: id, ...(outroDefaults[id] ? { fields: outroDefaults[id] } : {}) })}
            photos={photos}
            ctx={ctx}
            start={outroStart}
            onClick={() =>
              patch("outro", { designId: id, ...(outroDefaults[id] ? { fields: outroDefaults[id] } : {}) })
            }
          />
        ))}
      </div>
      <div className="grid gap-2">
        <p className="text-xs font-medium">Show</p>
        <div className="flex flex-wrap gap-1.5" aria-label="Show in outro">
          {(Object.keys(showLabels) as ShowField[]).map((field) => (
            <Chip
              key={field}
              active={fields.includes(field)}
              onClick={() =>
                patch("outro", {
                  fields: fields.includes(field) ? fields.filter((f) => f !== field) : [...fields, field],
                })
              }
            >
              {showLabels[field]}
            </Chip>
          ))}
        </div>
        {missing.length ? (
          <p className="text-[11px] leading-4 text-text-secondary">
            {missing.map((f) => showLabels[f]).join(", ")} {missing.length === 1 ? "has" : "have"} no valid
            value yet, so {missing.length === 1 ? "it stays" : "they stay"} hidden.{" "}
            <button type="button" className="text-accent-text underline underline-offset-4" onClick={onContent}>
              Edit in Content
            </button>
          </p>
        ) : null}
      </div>
      {fields.includes("portfolio") ? (
        <div className="grid gap-2">
          <p className="text-xs font-medium">Portfolio</p>
          <div className="flex flex-wrap gap-2">
            <Chip active={o.portfolioSource === "dreamshooter"} onClick={() => patch("outro", { portfolioSource: "dreamshooter" })}>
              This album · strongest 4
            </Chip>
            <Chip active={o.portfolioSource === "external"} onClick={() => patch("outro", { portfolioSource: "external" })}>
              External URL
            </Chip>
          </div>
          {o.portfolioSource === "external" ? (
            <>
              <Field label="Portfolio URL" dir="ltr" value={o.portfolioUrl} onChange={(v) => patch("outro", { portfolioUrl: v }, "portfolio-url")} />
              {o.portfolioUrl && !safeContact(o.portfolioUrl, "website") ? (
                <p className="text-[11px] text-destructive">Enter a valid web address.</p>
              ) : null}
            </>
          ) : null}
        </div>
      ) : null}
      <div className="grid gap-1">
        <p className="text-xs font-medium">Order</p>
        {fields.map((field, i) => (
          <div
            key={field}
            draggable
            onDragStart={() => {
              drag.current = field;
            }}
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => {
              const from = drag.current;
              if (from) {
                const list = fields.filter((f) => f !== from);
                list.splice(i, 0, from);
                patch("outro", { fields: list });
              }
              drag.current = null;
            }}
            className="flex items-center gap-2 border-b border-border"
          >
            <GripVertical aria-hidden="true" className="size-3 text-text-muted" />
            <span className="mr-auto text-xs">{showLabels[field]}</span>
            <ToolButton label={`Move ${showLabels[field]} up`} disabled={i === 0} onClick={() => move(field, -1)}>
              <ArrowUp />
            </ToolButton>
            <ToolButton label={`Move ${showLabels[field]} down`} disabled={i === fields.length - 1} onClick={() => move(field, 1)}>
              <ArrowDown />
            </ToolButton>
          </div>
        ))}
      </div>
    </div>
  );
}
