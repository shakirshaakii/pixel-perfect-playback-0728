import { useEffect, useMemo, useState } from "react";
import { Search, Upload } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { formatAlbumDate } from "@/lib/album-model";
import {
  BRAND_COLOUR,
  coverLayouts,
  findTemplate,
  frames,
  googleFonts,
  gridStyles,
  lockups,
  palettes,
  storySuggestions,
  templates,
  textSwatches,
  watermarkStyles,
  type CoverLayout,
  type GridStyle,
  type LanguageId,
} from "@/lib/build-presets";
import { findPhoto, livePhotos, type BuildState } from "@/lib/build-model";
import { loadCustomFont, loadGoogleFont } from "@/lib/font-loader";
import { cn } from "@/lib/utils";

import { repos } from "@/lib/repos";
import { useBuild } from "./BuildContext";
import { useEditorUi } from "./editor-context";
import { SliderRow, ToggleRow } from "./primitives";
import { Framed, LockupView, WatermarkMark } from "./render";
import { ChipRow, FineTune, Helper, OptionCard, OptionGrid, PanelHeader, TextLink, TextTabs, useShowMore } from "./ui";

function fileUrl(event: React.ChangeEvent<HTMLInputElement>): string | null {
  const file = event.target.files?.[0];
  event.target.value = "";
  return file ? repos.files.localUrl(file, file.name) : null;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="text-sm text-foreground">{label}</p>
      {children}
    </div>
  );
}

function ColourField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-sm text-foreground">
      {label}
      <input type="color" value={value} onChange={(event) => onChange(event.target.value)} className="h-9 w-12 cursor-pointer rounded-md border border-border bg-transparent" />
    </label>
  );
}

function PhotoPicker({ selected, onPick, label }: { selected: string[]; onPick: (id: string) => void; label: string }) {
  const { state } = useBuild();
  return (
    <div role="group" aria-label={label} className="grid grid-cols-4 gap-2">
      {livePhotos(state).map((photo) => (
        <button
          key={photo.id}
          type="button"
          aria-pressed={selected.includes(photo.id)}
          aria-label={`${label}: ${photo.name}`}
          onClick={() => onPick(photo.id)}
          className={cn("aspect-square overflow-hidden rounded-md border focus-visible:outline-2 focus-visible:outline-ring", selected.includes(photo.id) ? "border-border ring-2 ring-primary ring-offset-2 ring-offset-panel" : "border-border hover:border-border-strong")}
        >
          <img src={photo.url} alt="" loading="lazy" className="size-full object-cover" style={{ objectPosition: "50% 30%" }} />
        </button>
      ))}
    </div>
  );
}

const sketch = "absolute rounded-[2px] bg-border-strong";

/* ---------------- Templates ---------------- */

export function TemplatesTool() {
  const { state, set, names } = useBuild();
  const photos = livePhotos(state);
  const [templateName, setTemplateName] = useState("");
  const { shown, more } = useShowMore(templates);

  const apply = (id: string, overrides?: Partial<BuildState["customize"]>) =>
    set((s) => {
      const template = findTemplate(id);
      return { ...s, templateId: id, gridStyle: template.grid, customize: { ...s.customize, brandColor: null, fontFamily: null, paletteId: null, spacing: template.gap, ...overrides } };
    });
  const customize = (value: Partial<BuildState["customize"]>, key?: string) => set((s) => ({ ...s, customize: { ...s.customize, ...value } }), key);

  return (
    <div className="space-y-8">
      <PanelHeader title="Templates" helpKey="looks" />
      {state.myTemplates.length ? (
        <Field label="My templates">
          <div className="-mx-6 flex gap-2 overflow-x-auto px-6">
            {state.myTemplates.map((mine) => (
              <button key={mine.id} type="button" onClick={() => apply(mine.baseId, { brandColor: mine.brandColor, fontFamily: mine.fontFamily, spacing: mine.spacing })} className="min-h-9 shrink-0 rounded-full border border-border px-3 text-[13px] text-foreground hover:border-border-strong">
                {mine.name}
              </button>
            ))}
          </div>
        </Field>
      ) : null}
      <OptionGrid>
        {shown.map((template, index) => {
          const cover = photos[index % Math.max(1, photos.length)];
          const rest = [1, 2, 3].map((offset) => photos[(index + offset) % Math.max(1, photos.length)]);
          const r = template.radius / 4;
          return (
            <OptionCard key={template.id} name={template.name} selected={state.templateId === template.id} onClick={() => apply(template.id)} aspect="aspect-[3/4]">
              <span ref={() => loadGoogleFont(template.displayFont)} className="flex size-full flex-col gap-1 p-1.5" style={{ background: template.bg }}>
                <span className="relative block min-h-0 flex-[3] overflow-hidden" style={{ borderRadius: r }}>
                  {cover ? <img src={cover.url} alt="" className="size-full object-cover" style={{ objectPosition: "50% 30%" }} /> : null}
                </span>
                <span className="block truncate text-center text-[11px] leading-tight" style={{ color: template.text, fontFamily: `"${template.displayFont}", serif` }}>
                  {names[0]}{names[1] ? ` & ${names[1]}` : ""}
                </span>
                <span className="grid min-h-0 flex-1 grid-cols-3 gap-1">
                  {rest.map((photo, i) => (
                    <span key={i} className="block overflow-hidden" style={{ borderRadius: r, background: template.surface }}>
                      {photo ? <img src={photo.url} alt="" loading="lazy" className="size-full object-cover" /> : null}
                    </span>
                  ))}
                </span>
              </span>
            </OptionCard>
          );
        })}
      </OptionGrid>
      {more}
      <FineTune>
        <ColourField label="Brand colour" value={state.customize.brandColor ?? findTemplate(state.templateId).accent} onChange={(value) => customize({ brandColor: value }, "brand")} />
        <Field label="Heading font">
          <select value={state.customize.fontFamily ?? ""} onChange={(event) => customize({ fontFamily: event.target.value || null })} aria-label="Heading font" className="h-10 w-full rounded-lg border border-border bg-panel px-3 text-sm text-foreground">
            <option value="">Template default</option>
            {[...state.typography.customFonts, ...googleFonts].map((font) => <option key={font} value={font}>{font}</option>)}
          </select>
        </Field>
        <Field label="Logo">
          <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border px-3 text-[13px] text-text-secondary hover:border-border-strong">
            {state.customize.logoUrl ? <img src={state.customize.logoUrl} alt="Your logo" className="h-7 w-auto" /> : <Upload aria-hidden="true" className="size-5" strokeWidth={1.5} />}
            {state.customize.logoUrl ? "Replace logo" : "Upload logo"}
            <input type="file" accept="image/*" className="sr-only" onChange={(event) => { const url = fileUrl(event); if (url) customize({ logoUrl: url }); }} />
          </label>
        </Field>
        <div className="flex gap-2">
          <Input value={templateName} onChange={(event) => setTemplateName(event.target.value)} placeholder="Template name" aria-label="Template name" className="h-10" />
          <button
            type="button"
            disabled={!templateName.trim()}
            onClick={() => {
              const name = templateName.trim();
              set((s) => ({ ...s, myTemplates: [...s.myTemplates, { id: `mine-${Date.now()}`, name, baseId: s.templateId, brandColor: s.customize.brandColor, fontFamily: s.customize.fontFamily, spacing: s.customize.spacing }] }));
              setTemplateName("");
            }}
            className="min-h-10 shrink-0 rounded-lg border border-border px-3 text-[13px] text-foreground hover:border-border-strong disabled:opacity-40"
          >
            Save as my template
          </button>
        </div>
      </FineTune>
    </div>
  );
}

/* ---------------- Cover ---------------- */

function CoverSketch({ id }: { id: CoverLayout }) {
  switch (id) {
    case "split":
      return <><span className={cn(sketch, "inset-y-3 left-3 w-[42%]")} /><span className="absolute right-5 top-1/2 h-1.5 w-8 rounded-full bg-text-muted" /></>;
    case "full":
      return <><span className={cn(sketch, "inset-0 rounded-none")} /><span className="absolute left-1/2 top-1/2 h-1.5 w-10 -translate-x-1/2 rounded-full bg-panel" /></>;
    case "left":
      return <><span className={cn(sketch, "inset-3")} /><span className="absolute bottom-6 left-6 h-1.5 w-8 rounded-full bg-panel" /></>;
    case "frame":
      return <><span className="absolute inset-2 rounded-[2px] border border-text-muted" /><span className={cn(sketch, "inset-4")} /><span className="absolute left-1/2 top-1/2 h-1.5 w-8 -translate-x-1/2 rounded-full bg-panel" /></>;
    case "stripe":
      return <><span className={cn(sketch, "inset-0 rounded-none")} /><span className="absolute inset-x-0 top-1/2 h-5 -translate-y-1/2 bg-panel" /><span className="absolute left-1/2 top-1/2 h-1.5 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-text-muted" /></>;
    case "divider":
      return <><span className={cn(sketch, "inset-x-3 top-3 h-[48%]")} /><span className="absolute bottom-7 left-1/2 h-px w-6 -translate-x-1/2 bg-text-muted" /><span className="absolute bottom-4 left-1/2 h-1.5 w-10 -translate-x-1/2 rounded-full bg-text-muted" /></>;
    case "minimal":
      return <><span className="absolute left-1/2 top-4 h-1.5 w-10 -translate-x-1/2 rounded-full bg-text-muted" /><span className={cn(sketch, "inset-x-8 bottom-3 top-9")} /></>;
    default:
      return <><span className={cn(sketch, "inset-3")} /><span className="absolute left-1/2 top-1/2 h-1.5 w-8 -translate-x-1/2 rounded-full bg-panel" /></>;
  }
}

export function CoverTool() {
  const { state, set } = useBuild();
  const { focalMode, setFocalMode } = useEditorUi();
  const [picking, setPicking] = useState(false);
  const patch = (value: Partial<BuildState["cover"]>, key?: string) => set((s) => ({ ...s, cover: { ...s.cover, ...value } }), key);

  return (
    <div className="space-y-8">
      <PanelHeader
        title="Cover"
        links={
          <>
            <TextLink active={picking} onClick={() => setPicking((value) => !value)}>Cover photo</TextLink>
            <TextLink active={focalMode} onClick={() => setFocalMode(!focalMode)}>Focal point</TextLink>
          </>
        }
      />
      {focalMode ? <Helper>Click the preview where faces are.</Helper> : null}
      {picking ? <PhotoPicker label="Cover photo" selected={[state.cover.photoId]} onPick={(id) => patch({ photoId: id })} /> : null}
      <OptionGrid>
        {coverLayouts.map((layout) => (
          <OptionCard key={layout.id} name={layout.name} selected={state.cover.layout === layout.id} onClick={() => patch({ layout: layout.id })}>
            <span className="absolute inset-0 bg-panel"><CoverSketch id={layout.id} /></span>
          </OptionCard>
        ))}
      </OptionGrid>
      <FineTune>
        <SliderRow label="Overlay" value={state.cover.overlay} min={0} max={80} suffix="%" onChange={(value) => patch({ overlay: value }, "cover-overlay")} />
        <SliderRow label="Zoom" value={state.cover.zoom} min={1} max={2} step={0.05} suffix="×" onChange={(value) => patch({ zoom: value }, "cover-zoom")} />
      </FineTune>
    </div>
  );
}

/* ---------------- Typography ---------------- */

const typeLanguages: { id: LanguageId; name: string }[] = [
  { id: "en", name: "English" },
  { id: "ar", name: "Arabic" },
  { id: "ml", name: "Malayalam" },
  { id: "hi", name: "Hindi" },
  { id: "ur", name: "Urdu" },
  { id: "ta", name: "Tamil" },
  { id: "in", name: "More" },
];

export function TypographyTool() {
  const { state, set, names, draft } = useBuild();
  const typo = state.typography;
  const [tab, setTab] = useState<"trending" | "all" | "mine">("trending");
  const [query, setQuery] = useState("");
  const [uploadError, setUploadError] = useState("");
  const cover = findPhoto(state, state.cover.photoId);
  const date = formatAlbumDate(draft.date);
  const accent = state.customize.brandColor ?? findTemplate(state.templateId).accent;
  const patch = (value: Partial<BuildState["typography"]>, key?: string) => set((s) => ({ ...s, typography: { ...s.typography, ...value } }), key);
  const rtl = typo.language === "ar" || typo.language === "ur";
  const sample = `${names[0]}${names[1] ? ` & ${names[1]}` : ""}`;

  const lockupList = lockups.filter((lockup) => lockup.language === typo.language);
  const lockupMore = useShowMore(lockupList);
  const fontList = useMemo(() => googleFonts.filter((font) => font.toLowerCase().includes(query.toLowerCase())), [query]);
  const fontMore = useShowMore(fontList);
  useEffect(() => {
    if (tab === "all") fontMore.shown.forEach(loadGoogleFont);
  }, [tab, fontMore.shown]);

  const fontCard = (font: string) => (
    <OptionCard key={font} name={font} selected={typo.fontFamily === font} onClick={() => patch({ fontFamily: font })}>
      <span className="absolute inset-0 flex items-center justify-center px-2 text-center text-xl leading-tight text-foreground" style={{ fontFamily: `"${font}", serif` }}>{sample}</span>
    </OptionCard>
  );

  return (
    <div className="space-y-8">
      <PanelHeader title="Typography" />
      <TextTabs label="Font source" value={tab} onChange={setTab} options={[{ id: "trending", name: "Trending" }, { id: "all", name: "All fonts" }, { id: "mine", name: "My fonts" }]} />

      {tab === "trending" ? (
        <>
          <ChipRow<LanguageId> label="Language" value={typo.language} onChange={(id) => patch({ language: id })} options={typeLanguages} />
          <OptionGrid>
            {lockupMore.shown.map((lockup) => (
              <OptionCard key={lockup.id} name={lockup.name} selected={typo.lockupId === lockup.id && !typo.fontFamily} onClick={() => patch({ lockupId: lockup.id, fontFamily: null })}>
                <span className="absolute inset-0 flex items-center justify-center overflow-hidden bg-foreground px-2">
                  {cover ? <img src={cover.url} alt="" className="absolute inset-0 size-full object-cover opacity-50" style={{ objectPosition: "50% 30%" }} /> : null}
                  <span className="relative"><LockupView lockup={lockup} names={names} date={date} base={15} style={{ color: typo.color, accent, shadow: true }} /></span>
                </span>
              </OptionCard>
            ))}
          </OptionGrid>
          {lockupMore.more}
        </>
      ) : null}

      {tab === "all" ? (
        <>
          <div className="relative">
            <Search aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" strokeWidth={1.5} />
            <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search fonts" aria-label="Search fonts" className="h-10 pl-9" />
          </div>
          <OptionGrid>{fontMore.shown.map(fontCard)}</OptionGrid>
          {fontMore.more}
          {!fontList.length ? <Helper>No fonts match.</Helper> : null}
        </>
      ) : null}

      {tab === "mine" ? (
        <>
          <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-[13px] text-text-secondary hover:border-border-strong focus-within:outline-2 focus-within:outline-ring">
            <Upload aria-hidden="true" className="size-5" strokeWidth={1.5} />
            Upload font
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
                  setUploadError("That file isn’t a font. Try .ttf, .otf or .woff2.");
                }
              }}
            />
          </label>
          {uploadError ? <p role="alert" className="text-[13px] text-status-failed">{uploadError}</p> : null}
          {typo.customFonts.length ? <OptionGrid>{typo.customFonts.map(fontCard)}</OptionGrid> : null}
        </>
      ) : null}

      <Field label="Colour">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Text colour">
          {textSwatches.slice(0, 8).map((swatch) => (
            <button key={swatch.value} type="button" aria-label={swatch.name} title={swatch.name} aria-pressed={typo.color === swatch.value} onClick={() => patch({ color: swatch.value })} className={cn("size-8 rounded-full border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", typo.color === swatch.value && "ring-2 ring-primary ring-offset-2 ring-offset-panel")} style={{ background: swatch.value }} />
          ))}
          <label className="relative flex size-8 cursor-pointer items-center justify-center rounded-full border border-border text-sm text-text-secondary hover:border-border-strong" title="Custom colour">
            +
            <input type="color" aria-label="Custom colour" value={typo.color} onChange={(event) => patch({ color: event.target.value }, "type-color")} className="absolute inset-0 cursor-pointer opacity-0" />
          </label>
        </div>
      </Field>

      <FineTune>
        <SliderRow label="Size" value={typo.size} min={0.6} max={1.6} step={0.05} suffix="×" onChange={(value) => patch({ size: value }, "type-size")} />
        {!rtl ? <SliderRow label="Letter spacing" value={typo.letterSpacing ?? 0} min={0} max={0.4} step={0.01} suffix="em" onChange={(value) => patch({ letterSpacing: value }, "type-spacing")} /> : null}
        <ToggleRow label="Shadow" checked={typo.shadow} onChange={(value) => patch({ shadow: value })} />
        <ToggleRow label="Outline" checked={typo.outline} onChange={(value) => patch({ outline: value })} />
        <Field label="Alignment">
          <ChipRow label="Alignment" value={typo.align} onChange={(value) => patch({ align: value })} options={[{ id: "left", name: "Left" }, { id: "center", name: "Centre" }, { id: "right", name: "Right" }]} />
        </Field>
        <TextLink onClick={() => patch({ color: state.customize.brandColor ?? BRAND_COLOUR })}>Use brand colour</TextLink>
      </FineTune>
    </div>
  );
}

/* ---------------- Colour ---------------- */

export function ColourTool() {
  const { state, set } = useBuild();
  const customize = (value: Partial<BuildState["customize"]>, key?: string) => set((s) => ({ ...s, customize: { ...s.customize, ...value } }), key);
  const template = findTemplate(state.templateId);
  return (
    <div className="space-y-8">
      <PanelHeader title="Colour" links={state.customize.paletteId ? <TextLink onClick={() => customize({ paletteId: null })}>Template colours</TextLink> : null} />
      <OptionGrid>
        {palettes.map((palette) => (
          <OptionCard key={palette.id} name={palette.name} selected={state.customize.paletteId === palette.id} onClick={() => customize({ paletteId: palette.id, brandColor: null })} aspect="aspect-[3/2]">
            <span className="absolute inset-0 grid grid-cols-[2fr_1fr_1fr_1fr]">
              {[palette.bg, palette.surface, palette.accent, palette.text].map((colour, index) => <span key={index} style={{ background: colour }} />)}
            </span>
          </OptionCard>
        ))}
      </OptionGrid>
      <FineTune>
        <ColourField label="Custom colour" value={state.customize.brandColor ?? template.accent} onChange={(value) => customize({ brandColor: value }, "brand")} />
        <TextLink onClick={() => customize({ brandColor: BRAND_COLOUR })}>Use brand colour</TextLink>
      </FineTune>
    </div>
  );
}

/* ---------------- Grid ---------------- */

function GridSketch({ id }: { id: GridStyle }) {
  const cell = "rounded-[2px] bg-border-strong";
  if (id === "masonry") {
    return (
      <span className="absolute inset-3 grid grid-cols-3 gap-1">
        {[["h-[60%]", "h-[40%]"], ["h-[35%]", "h-[65%]"], ["h-[50%]", "h-[50%]"]].map((col, i) => (
          <span key={i} className="flex flex-col gap-1">{col.map((h, j) => <span key={j} className={cn(cell, h)} />)}</span>
        ))}
      </span>
    );
  }
  if (id === "story") {
    return <span className="absolute inset-3 grid grid-cols-2 grid-rows-[3fr_2fr] gap-1"><span className={cn(cell, "col-span-2")} /><span className={cell} /><span className={cell} /></span>;
  }
  if (id === "large") {
    return <span className="absolute inset-3 grid grid-cols-2 gap-1"><span className={cell} /><span className={cell} /></span>;
  }
  return <span className="absolute inset-3 grid grid-cols-3 grid-rows-2 gap-1">{Array.from({ length: 6 }, (_, i) => <span key={i} className={cell} />)}</span>;
}

const gridNames: Record<GridStyle, string> = { masonry: "Masonry", clean: "Clean", story: "Story", large: "Large" };

export function GridTool() {
  const { state, set } = useBuild();
  return (
    <div className="space-y-8">
      <PanelHeader title="Grid" />
      <OptionGrid>
        {gridStyles.map((grid) => (
          <OptionCard key={grid.id} name={gridNames[grid.id]} selected={state.gridStyle === grid.id} onClick={() => set((s) => ({ ...s, gridStyle: grid.id }))}>
            <span className="absolute inset-0 bg-panel"><GridSketch id={grid.id} /></span>
          </OptionCard>
        ))}
      </OptionGrid>
      <FineTune>
        <SliderRow label="Spacing" value={state.customize.spacing} min={0} max={24} suffix="px" onChange={(value) => set((s) => ({ ...s, customize: { ...s.customize, spacing: value } }), "spacing")} />
        <ToggleRow label="Description" checked={state.description.enabled} onChange={(value) => set((s) => ({ ...s, description: { ...s.description, enabled: value } }))} />
        {state.description.enabled ? (
          <Textarea value={state.description.text} onChange={(event) => { const text = event.target.value; set((s) => ({ ...s, description: { ...s.description, text } }), "description"); }} placeholder="A sunlit garden wedding in Kochi." aria-label="Description" />
        ) : null}
      </FineTune>
    </div>
  );
}

/* ---------------- Frames ---------------- */

export function FramesTool() {
  const { state, set } = useBuild();
  const cover = findPhoto(state, state.cover.photoId);
  const accent = state.customize.brandColor ?? findTemplate(state.templateId).accent;
  return (
    <div className="space-y-8">
      <PanelHeader title="Frames" />
      <OptionGrid>
        {frames.map((frame) => (
          <OptionCard key={frame.id} name={frame.name} selected={state.frameId === frame.id} onClick={() => set((s) => ({ ...s, frameId: frame.id }))} aspect="aspect-square">
            <span className="absolute inset-0 flex items-center justify-center bg-panel p-5">
              <Framed frameId={frame.id} accent={accent} className="aspect-[4/5] w-full">
                {cover ? <img src={cover.url} alt="" className="size-full object-cover" style={{ objectPosition: "50% 30%" }} /> : <span className="ds-skeleton block size-full" />}
              </Framed>
            </span>
          </OptionCard>
        ))}
      </OptionGrid>
    </div>
  );
}

/* ---------------- Watermark ---------------- */

export function WatermarkTool() {
  const { state, set } = useBuild();
  const mark = state.watermark;
  const patch = (value: Partial<BuildState["watermark"]>, key?: string) => set((s) => ({ ...s, watermark: { ...s.watermark, ...value } }), key);
  const sample = findPhoto(state, state.cover.photoId);
  const on = { ...mark, enabled: true };
  const tile = (children: React.ReactNode) => (
    <span className="absolute inset-0">
      {sample ? <img src={sample.url} alt="" className="size-full object-cover" style={{ objectPosition: "50% 30%" }} /> : null}
      {children}
    </span>
  );

  return (
    <div className="space-y-8">
      <PanelHeader title="Watermark" helpKey="watermark" links={mark.enabled ? <TextLink onClick={() => patch({ enabled: false })}>Turn off</TextLink> : null} />
      <OptionGrid>
        <OptionCard name="Logo" selected={mark.enabled && mark.mode === "logo"} onClick={() => patch({ mode: "logo", enabled: true })}>
          {tile(mark.logoUrl ? <WatermarkMark watermark={{ ...on, mode: "logo", position: 4, opacity: 100 }} scale={0.8} /> : <span className="absolute inset-0 flex items-center justify-center"><Upload aria-hidden="true" className="size-5 text-panel" strokeWidth={1.5} /></span>)}
        </OptionCard>
        <OptionCard name="Brand name" selected={mark.enabled && mark.mode === "text"} onClick={() => patch({ mode: "text", enabled: true })}>
          {tile(<WatermarkMark watermark={{ ...on, mode: "text", position: 4, opacity: 100 }} scale={0.8} />)}
        </OptionCard>
      </OptionGrid>

      {mark.mode === "text" ? (
        <>
          <Input value={mark.text} onChange={(event) => patch({ text: event.target.value }, "wm-text")} aria-label="Brand name" className="h-10" />
          <OptionGrid>
            {watermarkStyles.map((style) => (
              <OptionCard key={style.id} name={style.name} selected={mark.enabled && mark.styleId === style.id} onClick={() => patch({ styleId: style.id, enabled: true, mode: "text" })} aspect="aspect-[3/2]">
                {tile(<WatermarkMark watermark={{ ...on, styleId: style.id, position: 4, opacity: 100, mode: "text" }} scale={0.7} />)}
              </OptionCard>
            ))}
          </OptionGrid>
        </>
      ) : (
        <label className="flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-[13px] text-text-secondary hover:border-border-strong">
          {mark.logoUrl ? <img src={mark.logoUrl} alt="Your logo" className="h-8 w-auto" /> : <Upload aria-hidden="true" className="size-5" strokeWidth={1.5} />}
          {mark.logoUrl ? "Replace logo" : "Upload logo"}
          <input type="file" accept="image/*" className="sr-only" onChange={(event) => { const url = fileUrl(event); if (url) patch({ logoUrl: url, enabled: true }); }} />
        </label>
      )}

      <Field label="Apply to">
        <div className="flex gap-5" role="group" aria-label="Apply watermark to">
          {(["all", "selected", "one"] as const).map((value) => (
            <TextLink key={value} active={mark.applyTo === value} className={mark.applyTo === value ? "text-foreground" : "text-text-secondary"} onClick={() => patch({ applyTo: value, photoIds: value === "one" ? mark.photoIds.slice(0, 1) : mark.photoIds })}>
              {value === "all" ? "All" : value === "selected" ? "Selected" : "One"}
            </TextLink>
          ))}
        </div>
        {mark.applyTo !== "all" ? (
          <PhotoPicker
            label="Watermark photo"
            selected={mark.photoIds}
            onPick={(id) => patch({ photoIds: mark.applyTo === "one" ? [id] : mark.photoIds.includes(id) ? mark.photoIds.filter((entry) => entry !== id) : [...mark.photoIds, id] })}
          />
        ) : null}
      </Field>

      <FineTune>
        <SliderRow label="Size" value={mark.size} min={10} max={40} onChange={(value) => patch({ size: value }, "wm-size")} />
        <SliderRow label="Opacity" value={mark.opacity} min={10} max={100} suffix="%" onChange={(value) => patch({ opacity: value }, "wm-opacity")} />
        <Field label="Position">
          <div className="grid w-28 grid-cols-3 gap-1" role="group" aria-label="Watermark position">
            {Array.from({ length: 9 }, (_, index) => (
              <button key={index} type="button" aria-label={`Position ${index + 1}`} aria-pressed={mark.position === index} onClick={() => patch({ position: index })} className={cn("flex size-9 items-center justify-center rounded-md border focus-visible:outline-2 focus-visible:outline-ring", mark.position === index ? "border-foreground" : "border-border")}>
                <span className={cn("size-1.5 rounded-full", mark.position === index ? "bg-foreground" : "bg-border-strong")} />
              </button>
            ))}
          </div>
        </Field>
      </FineTune>
    </div>
  );
}

/* ---------------- Love story ---------------- */

const starterNames = ["First hello", "Two families", "Friends first"];

export function LoveStoryTool() {
  const { state, set } = useBuild();
  const patch = (value: Partial<BuildState["story"]>, key?: string) => set((s) => ({ ...s, story: { ...s.story, ...value } }), key);
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h2 className="text-lg font-medium text-foreground">Love story</h2>
        <Switch checked={state.story.enabled} onCheckedChange={(value) => patch({ enabled: value })} aria-label="Show love story" />
      </div>
      <Textarea value={state.story.text} onChange={(event) => patch({ text: event.target.value, enabled: true }, "story-text")} placeholder="How it all began…" aria-label="Love story" rows={5} />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Starter text">
        {storySuggestions.map((text, index) => (
          <button key={text} type="button" title={text} onClick={() => patch({ text, enabled: true })} className="min-h-9 rounded-full border border-border px-3 text-[13px] text-text-secondary hover:border-border-strong hover:text-foreground">
            {starterNames[index] ?? `Idea ${index + 1}`}
          </button>
        ))}
      </div>
      <Field label="Photo">
        <PhotoPicker label="Story photo" selected={[state.story.photoId]} onPick={(id) => patch({ photoId: id })} />
      </Field>
    </div>
  );
}
