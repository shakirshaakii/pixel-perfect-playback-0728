import { useEffect, useMemo, useState } from "react";
import { Check, Search, Upload } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatAlbumDate } from "@/lib/album-model";
import {
  BRAND_COLOUR,
  coverLayouts,
  findTemplate,
  googleFonts,
  gridStyles,
  languages,
  lockups,
  reviewStyles,
  suggestedCrops,
  templates,
  textSwatches,
  watermarkStyles,
  type CoverLayout,
  type GridStyle,
  type LanguageId,
  type ReviewStyle,
  type TemplateTag,
  type WatermarkStyleId,
} from "@/lib/build-presets";
import { findPhoto, livePhotos, type BuildState } from "@/lib/build-model";
import { loadCustomFont, loadGoogleFont } from "@/lib/font-loader";
import { cn } from "@/lib/utils";

import { useBuild } from "./BuildContext";
import { Advanced, Chips, FieldLabel, PresetCard, Section, SliderRow, SmartImage, Tabs, ToggleRow } from "./primitives";
import { LockupView, WatermarkMark } from "./render";

function fileUrl(event: React.ChangeEvent<HTMLInputElement>): string | null {
  const file = event.target.files?.[0];
  event.target.value = "";
  return file ? URL.createObjectURL(file) : null;
}

/* ---------------- 1. Cover ---------------- */

export function CoverTool() {
  const { state, set } = useBuild();
  const photos = livePhotos(state);
  const cover = findPhoto(state, state.cover.photoId);
  const patch = (value: Partial<BuildState["cover"]>, key?: string) => set((s) => ({ ...s, cover: { ...s.cover, ...value } }), key);

  const layoutSketch = (id: CoverLayout) => (
    <span className="relative block aspect-[4/3] w-full bg-preview-canvas">
      {id === "split" ? (
        <span className="absolute inset-y-2 left-2 w-[45%] rounded-sm bg-text-muted/40" />
      ) : (
        <span className={cn("absolute rounded-sm bg-text-muted/40", id === "full" ? "inset-0 rounded-none" : "inset-2")} />
      )}
      <span className={cn("absolute h-1.5 w-8 rounded-full bg-primary", id === "left" ? "bottom-4 left-4" : id === "split" ? "right-4 top-1/2" : "left-1/2 top-1/2 -translate-x-1/2")} />
    </span>
  );

  return (
    <div className="space-y-7">
      <Section title="Cover photo" helper="Click a photo to make it the first thing couples see.">
        <div className="grid grid-cols-3 gap-2">
          {photos.map((photo) => (
            <PresetCard key={photo.id} selected={photo.id === state.cover.photoId} onClick={() => patch({ photoId: photo.id })} ariaLabel={`Use ${photo.name} as cover`} className="aspect-square">
              <SmartImage src={photo.url} alt={photo.name} className="size-full" />
            </PresetCard>
          ))}
        </div>
      </Section>

      {cover ? (
        <Section title="Suggested crops" helper="One click picks a framing for the cover.">
          <div className="grid grid-cols-3 gap-2">
            {suggestedCrops.map((crop) => {
              const selected = state.cover.focalX === crop.x && state.cover.focalY === crop.y && state.cover.zoom === crop.zoom;
              return (
                <PresetCard key={crop.id} selected={selected} label={crop.name} onClick={() => patch({ focalX: crop.x, focalY: crop.y, zoom: crop.zoom })}>
                  <span className="block aspect-[3/4] overflow-hidden">
                    <img src={cover.url} alt="" className="size-full object-cover" style={{ objectPosition: `${crop.x}% ${crop.y}%`, transform: `scale(${crop.zoom})`, transformOrigin: `${crop.x}% ${crop.y}%` }} />
                  </span>
                </PresetCard>
              );
            })}
          </div>
        </Section>
      ) : null}

      <Section title="Layout">
        <div className="grid grid-cols-2 gap-2">
          {coverLayouts.map((layout) => (
            <PresetCard key={layout.id} selected={state.cover.layout === layout.id} label={layout.name} onClick={() => patch({ layout: layout.id })}>
              {layoutSketch(layout.id)}
            </PresetCard>
          ))}
        </div>
      </Section>

      {cover ? (
        <Section title="Focal point" helper="Tap the part of the photo that must always stay in view.">
          <button
            type="button"
            aria-label="Set focal point"
            onClick={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              const x = Math.round(((event.clientX - rect.left) / rect.width) * 100);
              const y = Math.round(((event.clientY - rect.top) / rect.height) * 100);
              patch({ focalX: x, focalY: y });
            }}
            className="relative block w-full cursor-crosshair overflow-hidden rounded-xl focus-visible:outline-2 focus-visible:outline-ring"
          >
            <img src={cover.url} alt="" className="block w-full" />
            <span aria-hidden="true" className="absolute size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-primary/70 shadow-md" style={{ left: `${state.cover.focalX}%`, top: `${state.cover.focalY}%` }} />
          </button>
        </Section>
      ) : null}

      <Advanced>
        <SliderRow label="Overlay darkness" value={state.cover.overlay} min={0} max={80} suffix="%" onChange={(value) => patch({ overlay: value }, "cover-overlay")} />
        <SliderRow label="Zoom" value={state.cover.zoom} min={1} max={2} step={0.05} suffix="×" onChange={(value) => patch({ zoom: value }, "cover-zoom")} />
      </Advanced>
    </div>
  );
}

/* ---------------- 2. Typography ---------------- */

type TypeTab = "trending" | "all" | "mine";

export function TypographyTool() {
  const { state, set, names, draft } = useBuild();
  const typo = state.typography;
  const [tab, setTab] = useState<TypeTab>("trending");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(30);
  const [uploadError, setUploadError] = useState("");
  const cover = findPhoto(state, state.cover.photoId);
  const date = formatAlbumDate(draft.date);
  const accent = state.customize.brandColor ?? findTemplate(state.templateId).accent;
  const patch = (value: Partial<BuildState["typography"]>, key?: string) => set((s) => ({ ...s, typography: { ...s.typography, ...value } }), key);
  const rtl = languages.find((language) => language.id === typo.language)?.rtl ?? false;

  const fonts = useMemo(() => googleFonts.filter((font) => font.toLowerCase().includes(query.toLowerCase())), [query]);
  const shown = fonts.slice(0, limit);
  useEffect(() => {
    if (tab === "all") shown.forEach(loadGoogleFont);
  }, [tab, shown]);

  const sample = `${names[0]}${names[1] ? ` & ${names[1]}` : ""}`;

  return (
    <div className="space-y-6">
      <Tabs label="Font source" value={tab} onChange={setTab} options={[{ id: "trending", name: "Trending" }, { id: "all", name: "All fonts" }, { id: "mine", name: "My fonts" }]} />

      {tab === "trending" ? (
        <>
          <Chips<LanguageId> label="Language" value={typo.language} onChange={(id) => patch({ language: id })} options={languages.map((language) => ({ id: language.id, name: language.label }))} />
          <Section title="Text styles" helper="Designed lockups using your couple’s names. Click to apply to the cover.">
            <div className="grid grid-cols-1 gap-2">
              {lockups.filter((lockup) => lockup.language === typo.language).map((lockup) => (
                <PresetCard key={lockup.id} selected={typo.lockupId === lockup.id && !typo.fontFamily} label={`${lockup.name} · ${lockup.font}`} onClick={() => patch({ lockupId: lockup.id, fontFamily: null })}>
                  <span className="relative flex min-h-[112px] items-center justify-center overflow-hidden bg-[#2B2622] px-3 py-4">
                    {cover ? <img src={cover.url} alt="" className="absolute inset-0 size-full object-cover opacity-35" /> : null}
                    <span className="relative">
                      <LockupView lockup={lockup} names={names} date={date} base={26} style={{ color: typo.color, accent, shadow: true }} />
                    </span>
                  </span>
                </PresetCard>
              ))}
            </div>
          </Section>
        </>
      ) : null}

      {tab === "all" ? (
        <Section title="All fonts" helper={`${googleFonts.length} fonts. Each row previews your names.`}>
          <div className="relative">
            <Search aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" strokeWidth={1.6} />
            <Input value={query} onChange={(event) => { setQuery(event.target.value); setLimit(30); }} placeholder="Search fonts" aria-label="Search fonts" className="h-11 pl-9" />
          </div>
          <ul className="divide-y divide-border rounded-xl border border-border">
            {shown.map((font) => (
              <li key={font}>
                <button type="button" aria-pressed={typo.fontFamily === font} onClick={() => patch({ fontFamily: font })} className={cn("grid min-h-14 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-2 text-left focus-visible:outline-2 focus-visible:outline-ring", typo.fontFamily === font && "bg-selected")}>
                  <span className="min-w-0">
                    <span className="block truncate text-xl text-foreground" style={{ fontFamily: `"${font}", serif` }}>{sample}</span>
                    <span className="block text-[11px] text-text-muted">{font}</span>
                  </span>
                  {typo.fontFamily === font ? <Check aria-hidden="true" className="size-4 text-accent-text" /> : null}
                </button>
              </li>
            ))}
          </ul>
          {fonts.length > limit ? (
            <button type="button" onClick={() => setLimit((value) => value + 30)} className="min-h-11 w-full rounded-xl border border-border text-sm font-medium text-foreground hover:bg-background">
              Show more fonts ({fonts.length - limit} left)
            </button>
          ) : null}
          {!fonts.length ? <p className="text-[13px] text-text-secondary">No fonts match “{query}”.</p> : null}
        </Section>
      ) : null}

      {tab === "mine" ? (
        <Section title="My fonts" helper="Upload your studio font (.ttf, .otf or .woff2).">
          <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border text-[13px] text-text-secondary hover:border-primary focus-within:outline-2 focus-within:outline-ring">
            <Upload aria-hidden="true" className="size-5" strokeWidth={1.6} />
            Upload a font file
            <input
              type="file"
              accept=".ttf,.otf,.woff2,.woff"
              className="sr-only"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                try {
                  const family = await loadCustomFont(file);
                  setUploadError("");
                  set((s) => ({ ...s, typography: { ...s.typography, fontFamily: family, customFonts: [...new Set([...s.typography.customFonts, family])] } }));
                } catch {
                  setUploadError("That file couldn’t be read as a font. Try a .ttf, .otf or .woff2 file.");
                }
              }}
            />
          </label>
          {uploadError ? <p role="alert" className="text-[13px] text-status-failed">{uploadError}</p> : null}
          {typo.customFonts.map((font) => (
            <button key={font} type="button" aria-pressed={typo.fontFamily === font} onClick={() => patch({ fontFamily: font })} className={cn("block min-h-14 w-full rounded-xl border px-3 text-left text-xl", typo.fontFamily === font ? "border-primary bg-selected" : "border-border")} style={{ fontFamily: `"${font}"` }}>
              {sample}
            </button>
          ))}
        </Section>
      ) : null}

      <Section title="Colour">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Text colour">
          {textSwatches.map((swatch) => (
            <button key={swatch.value} type="button" aria-label={swatch.name} title={swatch.name} aria-pressed={typo.color === swatch.value} onClick={() => patch({ color: swatch.value })} className={cn("size-8 rounded-full border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", typo.color === swatch.value && "ring-2 ring-primary ring-offset-2 ring-offset-panel")} style={{ background: swatch.value }} />
          ))}
          <label className="relative flex size-8 cursor-pointer items-center justify-center rounded-full border border-dashed border-border text-[10px] text-text-secondary" title="Custom colour">
            +
            <input type="color" aria-label="Custom colour" value={typo.color} onChange={(event) => patch({ color: event.target.value }, "type-color")} className="absolute inset-0 cursor-pointer opacity-0" />
          </label>
        </div>
        <button type="button" onClick={() => patch({ color: state.customize.brandColor ?? BRAND_COLOUR })} className="min-h-9 text-[13px] font-medium text-accent-text underline-offset-2 hover:underline">
          Use brand colour
        </button>
      </Section>

      <Advanced label="Style">
        <SliderRow label="Size" value={typo.size} min={0.6} max={1.6} step={0.05} suffix="×" onChange={(value) => patch({ size: value }, "type-size")} />
        {rtl ? (
          <p className="text-[13px] text-text-secondary">Letter spacing stays off for Arabic and Urdu so letters keep joining.</p>
        ) : (
          <SliderRow label="Letter spacing" value={typo.letterSpacing ?? 0} min={0} max={0.4} step={0.01} suffix="em" onChange={(value) => patch({ letterSpacing: value }, "type-spacing")} />
        )}
        <ToggleRow label="Shadow" checked={typo.shadow} onChange={(value) => patch({ shadow: value })} />
        <ToggleRow label="Outline" checked={typo.outline} onChange={(value) => patch({ outline: value })} />
        <Chips label="Alignment" value={typo.align} onChange={(value) => patch({ align: value })} options={[{ id: "left", name: "Left" }, { id: "center", name: "Centre" }, { id: "right", name: "Right" }]} />
      </Advanced>
    </div>
  );
}

/* ---------------- 3. Templates ---------------- */

export function TemplatesTool() {
  const { state, set } = useBuild();
  const photos = livePhotos(state);
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<TemplateTag | "All">("All");
  const [templateName, setTemplateName] = useState("");

  const apply = (id: string, overrides?: Partial<BuildState["customize"]>) =>
    set((s) => {
      const template = findTemplate(id);
      return {
        ...s,
        templateId: id,
        gridStyle: template.grid,
        customize: { ...s.customize, brandColor: null, fontFamily: null, spacing: template.gap, ...overrides },
      };
    });
  const customize = (value: Partial<BuildState["customize"]>, key?: string) => set((s) => ({ ...s, customize: { ...s.customize, ...value } }), key);

  const list = templates.filter((template) => (tag === "All" || template.tags.includes(tag)) && template.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="space-y-7">
      {state.myTemplates.length ? (
        <Section title="My templates">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {state.myTemplates.map((mine) => (
              <button key={mine.id} type="button" onClick={() => apply(mine.baseId, { brandColor: mine.brandColor, fontFamily: mine.fontFamily, spacing: mine.spacing })} className="min-h-11 shrink-0 rounded-xl border border-border px-3 text-sm font-medium text-foreground hover:border-primary">
                {mine.name}
              </button>
            ))}
          </div>
        </Section>
      ) : null}

      <Section title="Templates" helper="One click sets the look, grid, colours and fonts together.">
        <div className="relative">
          <Search aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" strokeWidth={1.6} />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search templates" aria-label="Search templates" className="h-11 pl-9" />
        </div>
        <Chips<TemplateTag | "All"> label="Filter templates" value={tag} onChange={setTag} options={(["All", "Minimal", "Dark", "Traditional", "Colourful"] as const).map((id) => ({ id, name: id }))} />
        <div className="grid grid-cols-2 gap-2">
          {list.map((template, index) => {
            const photo = photos[index % Math.max(1, photos.length)];
            return (
              <PresetCard key={template.id} selected={state.templateId === template.id} onClick={() => apply(template.id)} ariaLabel={`${template.name} template`}>
                <span className="block" style={{ background: template.bg }}>
                  <span className="block p-1.5 pb-0">
                    {photo ? <SmartImage src={photo.url} alt="" className="aspect-[4/3] w-full" style={{ borderRadius: template.radius / 3 }} /> : null}
                  </span>
                  <span className="flex items-center justify-between gap-1 px-2 py-1.5">
                    <span className="truncate text-sm" style={{ color: template.text, fontFamily: `"${template.displayFont}", serif` }} ref={() => loadGoogleFont(template.displayFont)}>{template.name}</span>
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: template.accent }} />
                  </span>
                </span>
              </PresetCard>
            );
          })}
        </div>
        {!list.length ? <p className="text-[13px] text-text-secondary">No templates match. Try another filter.</p> : null}
      </Section>

      <Section title="Grid style">
        <Chips<GridStyle> label="Grid style" value={state.gridStyle} onChange={(id) => set((s) => ({ ...s, gridStyle: id }))} options={gridStyles} />
      </Section>

      <Section title="Description" helper="An optional line under the couple’s names.">
        <ToggleRow label="Show description" checked={state.description.enabled} onChange={(value) => set((s) => ({ ...s, description: { ...s.description, enabled: value } }))} />
        {state.description.enabled ? (
          <Textarea value={state.description.text} onChange={(event) => { const text = event.target.value; set((s) => ({ ...s, description: { ...s.description, text } }), "description"); }} placeholder="A sunlit garden wedding in Kochi." aria-label="Description" />
        ) : null}
      </Section>

      <Section title="Client review" helper="Invite the couple to rate you at the end of the album.">
        <ToggleRow label="Collect client review" checked={state.review.enabled} onChange={(value) => set((s) => ({ ...s, review: { ...s.review, enabled: value } }))} />
        {state.review.enabled ? <Chips<ReviewStyle> label="Rating style" value={state.review.style} onChange={(id) => set((s) => ({ ...s, review: { ...s.review, style: id } }))} options={reviewStyles} /> : null}
      </Section>

      <Advanced label="Customize">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
          <FieldLabel htmlFor="brand-colour">Brand colour</FieldLabel>
          <input id="brand-colour" type="color" value={state.customize.brandColor ?? findTemplate(state.templateId).accent} onChange={(event) => customize({ brandColor: event.target.value }, "brand")} className="h-9 w-12 cursor-pointer rounded-md border border-border bg-transparent" />
        </div>
        <div>
          <FieldLabel htmlFor="own-font">Heading font</FieldLabel>
          <select id="own-font" value={state.customize.fontFamily ?? ""} onChange={(event) => customize({ fontFamily: event.target.value || null })} className="h-11 w-full rounded-md border border-border bg-panel px-3 text-sm text-foreground">
            <option value="">Template default</option>
            {[...state.typography.customFonts, ...googleFonts].map((font) => <option key={font} value={font}>{font}</option>)}
          </select>
        </div>
        <div>
          <FieldLabel>Studio logo</FieldLabel>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-dashed border-border px-3 text-[13px] text-text-secondary hover:border-primary">
            {state.customize.logoUrl ? <img src={state.customize.logoUrl} alt="Your logo" className="h-7 w-auto" /> : <Upload aria-hidden="true" className="size-4" strokeWidth={1.6} />}
            {state.customize.logoUrl ? "Replace logo" : "Upload logo"}
            <input type="file" accept="image/*" className="sr-only" onChange={(event) => { const url = fileUrl(event); if (url) customize({ logoUrl: url }); }} />
          </label>
        </div>
        <SliderRow label="Spacing" value={state.customize.spacing} min={0} max={24} suffix="px" onChange={(value) => customize({ spacing: value }, "spacing")} />
        <div className="flex gap-2">
          <Input value={templateName} onChange={(event) => setTemplateName(event.target.value)} placeholder="Name your template" aria-label="Template name" className="h-11" />
          <button
            type="button"
            disabled={!templateName.trim()}
            onClick={() => {
              const name = templateName.trim();
              set((s) => ({ ...s, myTemplates: [...s.myTemplates, { id: `mine-${Date.now()}`, name, baseId: s.templateId, brandColor: s.customize.brandColor, fontFamily: s.customize.fontFamily, spacing: s.customize.spacing }] }));
              setTemplateName("");
            }}
            className="min-h-11 shrink-0 rounded-md border border-border px-3 text-sm font-medium text-foreground hover:border-primary disabled:opacity-40"
          >
            Save as my template
          </button>
        </div>
      </Advanced>
    </div>
  );
}

/* ---------------- 4. Watermark ---------------- */

export function WatermarkTool() {
  const { state, set } = useBuild();
  const mark = state.watermark;
  const photos = livePhotos(state);
  const preview = findPhoto(state, mark.photoIds[0] ?? "") ?? photos[0];
  const patch = (value: Partial<BuildState["watermark"]>, key?: string) => set((s) => ({ ...s, watermark: { ...s.watermark, ...value } }), key);
  const enabledMark = { ...mark, enabled: true };

  return (
    <div className="space-y-7">
      <ToggleRow label="Show watermark" helper="Adds your mark on top of album photos." checked={mark.enabled} onChange={(value) => patch({ enabled: value })} />

      {preview ? (
        <div className="relative overflow-hidden rounded-xl">
          <img src={preview.url} alt="Watermark preview" className="aspect-[4/3] w-full object-cover" />
          <WatermarkMark watermark={enabledMark} />
        </div>
      ) : null}

      <Tabs label="Watermark type" value={mark.mode} onChange={(mode) => patch({ mode })} options={[{ id: "text", name: "Brand name" }, { id: "logo", name: "Logo" }]} />

      {mark.mode === "text" ? (
        <Section title="Brand name" helper="We turn it into a clean mark. Pick a style.">
          <Input value={mark.text} onChange={(event) => patch({ text: event.target.value }, "wm-text")} aria-label="Brand name" className="h-11" />
          <div className="grid grid-cols-2 gap-2">
            {watermarkStyles.map((style) => (
              <PresetCard key={style.id} selected={mark.styleId === style.id} label={style.name} onClick={() => patch({ styleId: style.id as WatermarkStyleId, enabled: true })}>
                <span className="relative block aspect-[3/2] bg-[#5A4F45]">
                  <WatermarkMark watermark={{ ...enabledMark, styleId: style.id, position: 4, opacity: 100, mode: "text" }} scale={0.8} />
                </span>
              </PresetCard>
            ))}
          </div>
        </Section>
      ) : (
        <Section title="Logo" helper="A transparent PNG works best.">
          <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border text-[13px] text-text-secondary hover:border-primary">
            {mark.logoUrl ? <img src={mark.logoUrl} alt="Your logo" className="h-10 w-auto" /> : <Upload aria-hidden="true" className="size-5" strokeWidth={1.6} />}
            {mark.logoUrl ? "Replace logo" : "Upload logo"}
            <input type="file" accept="image/*" className="sr-only" onChange={(event) => { const url = fileUrl(event); if (url) patch({ logoUrl: url, enabled: true }); }} />
          </label>
        </Section>
      )}

      <Section title="Position">
        <div className="grid w-36 grid-cols-3 gap-1.5" role="group" aria-label="Watermark position">
          {Array.from({ length: 9 }, (_, index) => (
            <button key={index} type="button" aria-label={`Position ${index + 1}`} aria-pressed={mark.position === index} onClick={() => patch({ position: index })} className={cn("flex size-11 items-center justify-center rounded-md border focus-visible:outline-2 focus-visible:outline-ring", mark.position === index ? "border-primary bg-selected" : "border-border")}>
              <span className={cn("size-2 rounded-full", mark.position === index ? "bg-primary" : "bg-border")} />
            </button>
          ))}
        </div>
      </Section>

      <div className="space-y-5">
        <SliderRow label="Size" value={mark.size} min={10} max={40} onChange={(value) => patch({ size: value }, "wm-size")} />
        <SliderRow label="Opacity" value={mark.opacity} min={10} max={100} suffix="%" onChange={(value) => patch({ opacity: value }, "wm-opacity")} />
      </div>

      <Section title="Apply to">
        <Chips label="Apply watermark to" value={mark.applyTo} onChange={(value) => patch({ applyTo: value, photoIds: value === "one" ? mark.photoIds.slice(0, 1) : mark.photoIds })} options={[{ id: "all", name: "All photos" }, { id: "selected", name: "Selected photos" }, { id: "one", name: "One photo" }]} />
        {mark.applyTo !== "all" ? (
          <div className="grid grid-cols-4 gap-1.5">
            {photos.map((photo) => {
              const selected = mark.photoIds.includes(photo.id);
              return (
                <PresetCard
                  key={photo.id}
                  selected={selected}
                  ariaLabel={`Watermark ${photo.name}`}
                  className="aspect-square"
                  onClick={() => patch({ photoIds: mark.applyTo === "one" ? [photo.id] : selected ? mark.photoIds.filter((id) => id !== photo.id) : [...mark.photoIds, photo.id] })}
                >
                  <SmartImage src={photo.url} alt={photo.name} className="size-full" />
                </PresetCard>
              );
            })}
          </div>
        ) : null}
      </Section>
    </div>
  );
}
