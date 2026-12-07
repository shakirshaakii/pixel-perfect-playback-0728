import { useEffect, useRef, useState } from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { ArrowDown, ArrowUp, GripVertical, Mic, Play, Square, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStudio } from "@/components/StudioIdentity";
import { formatAlbumDate } from "@/lib/album-model";
import { formatDuration } from "@/lib/build-model";
import type { StudioContext, StudioPhoto, ExperienceConfig } from "@/lib/experience-model";
import {
  effectiveExperience,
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
import { licensedTracks } from "@/lib/experience/tracks.config";
import { repos } from "@/lib/repos";
import { inspectAudio } from "./audio-mixer";
import { AnimatedTile, Chip, Field, FineTune, Range, ToolButton } from "./redesign-ui";
export type Section = "intro" | "slideshow" | "music" | "outro";
export type PanelProps = {
  config: ExperienceV2;
  photos: StudioPhoto[];
  ctx: StudioContext;
  set: (recipe: (c: ExperienceConfig) => ExperienceConfig, key?: string) => void;
  jump: (time: number) => void;
  onBuild: () => void;
  notify: (s: string) => void;
  total: number;
  opening: number;
  outroStart: number;
};
export function ExperiencePanels({ section, ...props }: PanelProps & { section: Section }) {
  return section === "intro" ? (
    <IntroPanel {...props} />
  ) : section === "slideshow" ? (
    <SlideshowPanel {...props} />
  ) : section === "outro" ? (
    <OutroPanel {...props} />
  ) : (
    <MusicPanel {...props} />
  );
}
function usePatch(props: PanelProps) {
  return <K extends keyof ExperienceOverrides>(
    section: K,
    patch: ExperienceOverrides[K],
    key?: string,
  ) => props.set((c) => setSection(c as ExperienceV2, section, patch), key);
}
function IntroPanel(props: PanelProps) {
  const { config, photos, ctx, set, jump } = props;
  const e = effectiveExperience(config);
  const i = e.intro;
  const patch = usePatch(props);
  const d = config.displayText;
  return (
    <div className="grid gap-3 max-md:gap-2">
      <div className="grid grid-cols-5 gap-2 max-md:grid-cols-5" aria-label="Intro designs">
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
      <div className="flex flex-wrap gap-1" aria-label="Show in intro">
        {(
          [
            ["names", "Names"],
            ["date", "Date"],
            ["message", "Welcome message"],
            ["logo", "Studio logo"],
            ["studio", "Studio name"],
          ] as const
        ).map(([key, label]) => (
          <Chip
            key={key}
            active={i.show[key]}
            onClick={() => patch("intro", { show: { ...i.show, [key]: !i.show[key] } })}
          >
            {label}
          </Chip>
        ))}
      </div>
      <div className="hidden md:block">
        <Field
          label="Welcome message"
          value={
            d.welcomeMessage ??
            (ctx.names ? `Welcome to the wedding of ${ctx.names}` : "Welcome to our wedding story")
          }
          onChange={(v) =>
            set(
              (c) => ({ ...c, displayText: { ...config.displayText, welcomeMessage: v } }),
              "welcome",
            )
          }
        />
      </div>
      <div className="hidden grid-cols-2 gap-2 md:grid">
        <Field
          label="Names text"
          value={d.namesText ?? ctx.names}
          onChange={(v) =>
            set((c) => ({ ...c, displayText: { ...config.displayText, namesText: v } }), "names")
          }
        />
        <Field
          label="Date text"
          value={d.dateText ?? (ctx.date ? formatAlbumDate(ctx.date) : "")}
          onChange={(v) =>
            set((c) => ({ ...c, displayText: { ...config.displayText, dateText: v } }), "date")
          }
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="ghost"
          className="hidden h-8 px-0 text-[11px] text-text-secondary md:flex"
          onClick={() =>
            set((c) => ({
              ...c,
              displayText: { welcomeMessage: null, namesText: null, dateText: null },
            }))
          }
        >
          Reset to project details
        </Button>
        <FineTune>
          <p className="text-sm font-medium">Intro fine-tune</p>
          <div className="grid gap-3 md:hidden">
            <Field
              label="Welcome message"
              value={d.welcomeMessage ?? `Welcome to the wedding of ${ctx.names}`}
              onChange={(v) =>
                set(
                  (c) => ({ ...c, displayText: { ...config.displayText, welcomeMessage: v } }),
                  "welcome",
                )
              }
            />
            <Field
              label="Names text"
              value={d.namesText ?? ctx.names}
              onChange={(v) =>
                set(
                  (c) => ({ ...c, displayText: { ...config.displayText, namesText: v } }),
                  "names",
                )
              }
            />
            <Field
              label="Date text"
              value={d.dateText ?? formatAlbumDate(ctx.date)}
              onChange={(v) =>
                set((c) => ({ ...c, displayText: { ...config.displayText, dateText: v } }), "date")
              }
            />
            <Button
              variant="ghost"
              className="h-8 text-xs"
              onClick={() =>
                set((c) => ({
                  ...c,
                  displayText: { welcomeMessage: null, namesText: null, dateText: null },
                }))
              }
            >
              Reset to project details
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {(["classic", "editorial", "modern", "romantic"] as const).map((font) => (
              <Chip
                key={font}
                active={i.fontPairing === font}
                onClick={() => patch("intro", { fontPairing: font })}
              >
                {font}
              </Chip>
            ))}
          </div>
          <div className="flex gap-2">
            {(["top", "middle", "bottom"] as const).map((pos) => (
              <Chip
                key={pos}
                active={i.position === pos}
                onClick={() => patch("intro", { position: pos })}
              >
                {pos}
              </Chip>
            ))}
          </div>
          <p className="text-xs text-text-secondary">Cover image</p>
          <div className="grid max-h-56 grid-cols-4 gap-2 overflow-y-auto">
            {photos.map((photo) => (
              <Button
                key={photo.id}
                variant="ghost"
                aria-label={`Use cover ${photo.id}`}
                aria-pressed={i.coverId === photo.id}
                onClick={() => patch("intro", { coverId: photo.id })}
                className={`h-auto aspect-square overflow-hidden p-0 ${i.coverId === photo.id ? "ring-2 ring-primary" : ""}`}
              >
                <img src={photo.url} alt="" loading="lazy" className="size-full object-cover" />
              </Button>
            ))}
          </div>
        </FineTune>
        <Button variant="outline" className="h-8 px-3 text-xs md:hidden" onClick={() => jump(0)}>
          <Play />
          Preview intro
        </Button>
      </div>
      <Button variant="outline" className="hidden h-8 text-xs md:flex" onClick={() => jump(0)}>
        <Play />
        Preview intro only
      </Button>
    </div>
  );
}
function SlideshowPanel(props: PanelProps) {
  const { config, photos, ctx, onBuild, total, opening } = props;
  const e = effectiveExperience(config);
  const patch = usePatch(props);
  const all = photos.filter((p) => !p.hidden && !p.private);
  const over = all.length * 2.5 + opening + 8 > 300;
  return (
    <div className="grid gap-3 max-md:gap-2">
      <div
        className="grid grid-cols-4 gap-2 max-md:flex max-md:overflow-x-auto max-md:[&>button]:w-24 max-md:[&>button]:shrink-0"
        aria-label="Slideshow styles"
      >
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
      <div className="hidden md:block">
        <h3 className="mb-2 text-xs font-medium">Transition</h3>
        <div className="grid grid-cols-4 gap-2 [&_button>span:first-child]:max-h-10">
          <Chip
            active={!config.overrides.slideshow.transitionFamily}
            onClick={() =>
              props.set((c) => {
                const next = { ...(c as ExperienceV2).overrides.slideshow };
                delete next.transitionFamily;
                return { ...c, overrides: { ...config.overrides, slideshow: next } };
              })
            }
          >
            Template default
          </Chip>
          {transitionDesigns.map(([id, label]) => (
            <AnimatedTile
              key={id}
              label={label}
              selected={config.overrides.slideshow.transitionFamily === id}
              config={setSection(config, "slideshow", { transitionFamily: id })}
              photos={photos}
              ctx={ctx}
              start={opening}
              onClick={() => patch("slideshow", { transitionFamily: id })}
            />
          ))}
        </div>
      </div>
      <div className="md:hidden">
        <FineTune label="Transitions">
          <div className="grid grid-cols-2 gap-2">
            <Chip
              active={!config.overrides.slideshow.transitionFamily}
              onClick={() =>
                props.set((c) => {
                  const next = { ...config.overrides.slideshow };
                  delete next.transitionFamily;
                  return { ...c, overrides: { ...config.overrides, slideshow: next } };
                })
              }
            >
              Template default
            </Chip>
            {transitionDesigns.map(([id, label]) => (
              <Chip
                key={id}
                active={e.slideshow.transitionFamily === id}
                onClick={() => patch("slideshow", { transitionFamily: id })}
              >
                {label}
              </Chip>
            ))}
          </div>
        </FineTune>
      </div>
      <p className="text-xs leading-5 text-text-secondary">
        Using{" "}
        {e.slideshow.highlights
          ? all.filter((p) => p.favourite).length ||
            Math.min(all.length, Math.floor((300 - opening - 8) / 2.5))
          : all.length}{" "}
        photos from {new Set(all.map((p) => p.event)).size} events · about {formatDuration(total)}
      </p>
      <Button
        variant="ghost"
        className="h-8 justify-start px-0 text-xs underline underline-offset-4"
        onClick={onBuild}
      >
        Change order in Album Builder
      </Button>
      {over ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <p className="text-[11px] text-text-secondary">All photos exceed about 5 minutes.</p>
          <Button
            variant="outline"
            role="switch"
            aria-checked={e.slideshow.highlights}
            onClick={() => patch("slideshow", { highlights: !e.slideshow.highlights })}
            className="h-8 px-3 text-xs"
          >
            Use highlights {e.slideshow.highlights ? "✓" : ""}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
const showLabels: Record<ShowField, string> = {
  studio: "Studio name",
  logo: "Logo",
  instagram: "Instagram",
  website: "Website",
  whatsapp: "WhatsApp",
  phone: "Phone",
  message: "Closing message",
  portfolio: "Portfolio",
};
function OutroPanel(props: PanelProps) {
  const { config, photos, ctx, jump, outroStart } = props;
  const e = effectiveExperience(config);
  const o = e.outro;
  const patch = usePatch(props);
  const studio = useStudio();
  const contacts = { ...studio, whatsapp: config.contactDefaults?.whatsapp ?? "" };
  const drag = useRef<ShowField | null>(null);
  const move = (field: ShowField, by: number) => {
    const list = [...o.fields];
    const from = list.indexOf(field);
    const to = from + by;
    if (from < 0 || to < 0 || to >= list.length) return;
    list.splice(from, 1);
    list.splice(to, 0, field);
    patch("outro", { fields: list });
  };
  return (
    <div className="grid gap-3 max-md:gap-2">
      <div className="grid grid-cols-4 gap-2" aria-label="Outro designs">
        {outroDesigns.map(([id, label]) => (
          <AnimatedTile
            key={id}
            label={label}
            selected={o.designId === id}
            config={setSection(config, "outro", { designId: id })}
            photos={photos}
            ctx={ctx}
            start={outroStart}
            onClick={() =>
              patch("outro", {
                designId: id,
                ...(id === "portfolio"
                  ? { fields: ["logo", "studio", "message", "portfolio"] as ShowField[] }
                  : id === "contact"
                    ? {
                        fields: [
                          "logo",
                          "studio",
                          "message",
                          "instagram",
                          "phone",
                          "whatsapp",
                        ] as ShowField[],
                      }
                    : id === "website"
                      ? { fields: ["logo", "studio", "website"] as ShowField[] }
                      : {}),
              })
            }
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-1" aria-label="Show in outro">
        {(Object.keys(showLabels) as ShowField[]).map((field) => (
          <Chip
            key={field}
            active={o.fields.includes(field)}
            onClick={() =>
              patch("outro", {
                fields: o.fields.includes(field)
                  ? o.fields.filter((f) => f !== field)
                  : [...o.fields, field],
              })
            }
          >
            {showLabels[field]}
          </Chip>
        ))}
      </div>
      <div className="hidden md:block">
        <Field
          label="Closing message"
          value={o.message}
          onChange={(v) => patch("outro", { message: v }, "closing")}
        />
      </div>
      <FineTune label="Contact details & order">
        <Button
          variant="outline"
          className="h-8 text-xs md:hidden"
          onClick={() => jump(outroStart + 0.01)}
        >
          <Play />
          Preview outro only
        </Button>
        <p className="text-sm font-medium">Contact details</p>
        <div className="md:hidden">
          <Field
            label="Closing message"
            value={o.message}
            onChange={(v) => patch("outro", { message: v }, "closing")}
          />
        </div>
        {(["website", "instagram", "whatsapp", "phone"] as const).map((field) => (
          <div key={field}>
            <Field
              label={showLabels[field]}
              value={o[field] || contacts[field] || ""}
              onChange={(v) => patch("outro", { [field]: v }, field)}
            />
            {(o[field] || contacts[field]) &&
            !safeContact(o[field] || contacts[field] || "", field) ? (
              <p className="mt-1 text-[11px] text-destructive">
                Enter a valid {field === "phone" || field === "whatsapp" ? "number" : "link"}.
              </p>
            ) : null}
          </div>
        ))}
        <div className="flex gap-2">
          <Chip
            active={o.portfolioSource === "dreamshooter"}
            onClick={() => patch("outro", { portfolioSource: "dreamshooter" })}
          >
            Dreamshooter · strongest 4
          </Chip>
          <Chip
            active={o.portfolioSource === "external"}
            onClick={() => patch("outro", { portfolioSource: "external" })}
          >
            External URL
          </Chip>
        </div>
        {o.portfolioSource === "external" ? (
          <Field
            label="Portfolio URL"
            value={o.portfolioUrl}
            onChange={(v) => patch("outro", { portfolioUrl: v })}
          />
        ) : null}
        <p className="text-xs font-medium">Display order</p>
        <div className="grid gap-1">
          {o.fields.map((field, i) => (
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
                  const list = o.fields.filter((f) => f !== from);
                  list.splice(i, 0, from);
                  patch("outro", { fields: list });
                }
                drag.current = null;
              }}
              className="flex items-center gap-2 border-b border-border"
            >
              <GripVertical className="size-3 text-text-muted" />
              <span className="mr-auto text-xs">{showLabels[field]}</span>
              <ToolButton
                label={`Move ${showLabels[field]} up`}
                disabled={i === 0}
                onClick={() => move(field, -1)}
              >
                <ArrowUp />
              </ToolButton>
              <ToolButton
                label={`Move ${showLabels[field]} down`}
                disabled={i === o.fields.length - 1}
                onClick={() => move(field, 1)}
              >
                <ArrowDown />
              </ToolButton>
            </div>
          ))}
        </div>
      </FineTune>
      <Button
        variant="outline"
        className="hidden h-8 text-xs md:flex"
        onClick={() => jump(outroStart + 0.01)}
      >
        <Play />
        Preview outro only
      </Button>
    </div>
  );
}
function MusicPanel(props: PanelProps) {
  const e = effectiveExperience(props.config);
  const s = e.music;
  const patch = usePatch(props);
  const musicInput = useRef<HTMLInputElement>(null);
  const voiceInput = useRef<HTMLInputElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mood, setMood] = useState("All");
  const [sample, setSample] = useState<string | null>(null);
  const sampleAudio = useRef<HTMLAudioElement | null>(null);
  useEffect(
    () => () => {
      if (recorder.current?.state === "recording") recorder.current.stop();
      stream.current?.getTracks().forEach((t) => t.stop());
      sampleAudio.current?.pause();
    },
    [],
  );
  const musicMode = (music: boolean, voice: boolean) =>
    music ? (voice ? "both" : "music") : voice ? "voice" : "none";
  const upload = async (file: Blob, name: string, voice: boolean) => {
    setBusy(true);
    const url = repos.files.localUrl(file, name);
    try {
      const info = await inspectAudio(url);
      patch(
        "music",
        voice
          ? {
              voiceUrl: url,
              voiceName: name,
              voiceSeconds: info.seconds,
              voicePeaks: info.peaks,
              trimStart: 0,
              trimEnd: info.seconds,
              mode: musicMode(Boolean(s.customUrl || s.trackId), true),
            }
          : {
              customUrl: url,
              customName: name,
              trackId: "",
              startAt: 0,
              mode: musicMode(true, Boolean(s.voiceUrl)),
            },
      );
    } catch {
      repos.files.release(url);
      props.notify("That audio file could not be read. Try MP3, WAV or M4A.");
    } finally {
      setBusy(false);
    }
  };
  const record = async () => {
    if (recording) {
      recorder.current?.stop();
      return;
    }
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        props.notify("Recording is unavailable in this browser. Upload a voice file instead.");
        return;
      }
      const input = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = input;
      const rec = new MediaRecorder(input);
      recorder.current = rec;
      const chunks: Blob[] = [];
      rec.ondataavailable = (event) => chunks.push(event.data);
      rec.onstop = () => {
        input.getTracks().forEach((t) => t.stop());
        setRecording(false);
        void upload(new Blob(chunks, { type: rec.mimeType }), "Recorded voice note", true);
      };
      rec.start();
      setRecording(true);
    } catch {
      props.notify("Microphone access was blocked. Allow the microphone or upload a voice file.");
    }
  };
  const preview = (url: string, start: number, end: number) => {
    sampleAudio.current?.pause();
    if (sample === url) {
      setSample(null);
      return;
    }
    const audio = new Audio(url);
    sampleAudio.current = audio;
    audio.currentTime = start;
    audio.volume = s.voiceUrl === url ? s.voiceVolume / 100 : s.volume / 100;
    audio.ontimeupdate = () => {
      if (audio.currentTime >= end) {
        audio.pause();
        setSample(null);
      }
    };
    audio.onended = () => setSample(null);
    void audio
      .play()
      .then(() => setSample(url))
      .catch(() => {
        setSample(null);
        props.notify("Audio could not play. The experience will continue silently.");
      });
  };
  const track = licensedTracks.find((t) => t.id === s.trackId);
  const musicUrl = s.customUrl || track?.filePath || "";
  return (
    <div className="grid gap-3 max-md:gap-2">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-medium">Music</h3>
        {repos.mode === "demo" ? (
          <span className="text-[10px] text-text-secondary">Demo · saved on this device</span>
        ) : null}
      </div>
      {musicUrl ? (
        <div className="flex items-center gap-2 border-y border-border py-2">
          <ToolButton
            label={sample === musicUrl ? "Stop music preview" : "Play music preview"}
            onClick={() => preview(musicUrl, s.startAt, Infinity)}
          >
            {sample === musicUrl ? <Square /> : <Play />}
          </ToolButton>
          <span className="min-w-0 flex-1 truncate text-xs">{s.customName || track?.title}</span>
          <ToolButton label="Replace music" onClick={() => musicInput.current?.click()}>
            <Upload />
          </ToolButton>
          <ToolButton
            label="Remove music"
            onClick={() => {
              sampleAudio.current?.pause();
              setSample(null);
              patch("music", {
                customUrl: "",
                customName: "",
                trackId: "",
                mode: musicMode(false, Boolean(s.voiceUrl)),
              });
            }}
          >
            <Trash2 />
          </ToolButton>
        </div>
      ) : (
        <p className="border-y border-border py-3 text-xs text-text-secondary">
          No tracks added yet
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <FineTune label="Music library">
          <p className="text-sm font-medium">Licensed music library</p>
          {!licensedTracks.length ? (
            <p className="text-xs leading-5 text-text-secondary">
              Add your licensed audio files with a title, mood, duration and licence note. They will
              appear here once added.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap gap-1">
                {["All", ...new Set(licensedTracks.map((t) => t.mood))].map((m) => (
                  <Chip key={m} active={mood === m} onClick={() => setMood(m)}>
                    {m}
                  </Chip>
                ))}
              </div>
              {licensedTracks
                .filter((t) => mood === "All" || mood === t.mood)
                .map((t) => (
                  <div key={t.id} className="flex items-center gap-2">
                    <ToolButton
                      label={`Preview ${t.title}`}
                      onClick={() => preview(t.filePath, 0, 15)}
                    >
                      <Play />
                    </ToolButton>
                    <Button
                      variant="ghost"
                      className="h-auto flex-1 flex-col items-start px-2 py-2 text-xs"
                      onClick={() =>
                        patch("music", {
                          trackId: t.id,
                          customUrl: "",
                          customName: "",
                          mode: musicMode(true, Boolean(s.voiceUrl)),
                        })
                      }
                    >
                      {t.title}
                      <span className="text-[10px] text-text-secondary">
                        {t.mood} · {formatDuration(t.duration)}
                      </span>
                    </Button>
                  </div>
                ))}
            </>
          )}
        </FineTune>
        <Button
          variant="outline"
          disabled={busy}
          className="h-8 text-xs"
          onClick={() => musicInput.current?.click()}
        >
          <Upload />
          {busy ? "Reading audio…" : "Upload custom music"}
        </Button>
      </div>
      <input
        type="file"
        ref={musicInput}
        accept="audio/*"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file, file.name, false);
          event.target.value = "";
        }}
      />
      {musicUrl ? (
        <div className="hidden grid-cols-2 gap-3 md:grid">
          <Range
            label="Music volume"
            value={s.volume}
            onChange={(v) => patch("music", { volume: v }, "music-volume")}
          />
          <Range
            label="Start point (seconds)"
            value={s.startAt}
            max={track?.duration ?? s.customSeconds ?? 600}
            step={0.5}
            onChange={(v) => patch("music", { startAt: v }, "music-start")}
          />
          <Chip active={s.fadeIn} onClick={() => patch("music", { fadeIn: !s.fadeIn })}>
            Fade in
          </Chip>
          <Chip active={s.fadeOut} onClick={() => patch("music", { fadeOut: !s.fadeOut })}>
            Fade out
          </Chip>
        </div>
      ) : null}
      {musicUrl ? (
        <div className="md:hidden">
          <FineTune label="Music volume & fades">
            <Range
              label="Music volume"
              value={s.volume}
              onChange={(v) => patch("music", { volume: v }, "music-volume")}
            />
            <Range
              label="Start point (seconds)"
              value={s.startAt}
              max={track?.duration ?? s.customSeconds ?? 600}
              step={0.5}
              onChange={(v) => patch("music", { startAt: v }, "music-start")}
            />
            <Chip active={s.fadeIn} onClick={() => patch("music", { fadeIn: !s.fadeIn })}>
              Fade in
            </Chip>
            <Chip active={s.fadeOut} onClick={() => patch("music", { fadeOut: !s.fadeOut })}>
              Fade out
            </Chip>
          </FineTune>
        </div>
      ) : null}
      <div className="border-t border-border pt-3">
        <h3 className="mb-2 text-xs font-medium">Voice note</h3>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={recording ? "destructive" : "outline"}
            className="h-8 px-3 text-xs"
            disabled={busy}
            onClick={() => void record()}
          >
            {recording ? <Square /> : <Mic />}
            {recording ? "Stop" : s.voiceUrl ? "Re-record" : "Record"}
          </Button>
          <Button
            variant="outline"
            disabled={busy}
            className="h-8 px-3 text-xs"
            onClick={() => voiceInput.current?.click()}
          >
            <Upload />
            Upload voice
          </Button>
          {s.voiceUrl ? (
            <>
              <ToolButton
                label={sample === s.voiceUrl ? "Stop voice preview" : "Preview voice"}
                onClick={() => preview(s.voiceUrl, s.trimStart, s.trimEnd)}
              >
                {sample === s.voiceUrl ? <Square /> : <Play />}
              </ToolButton>
              <ToolButton
                label="Remove voice"
                onClick={() => {
                  sampleAudio.current?.pause();
                  patch("music", {
                    voiceUrl: "",
                    voiceName: "",
                    voiceSeconds: 0,
                    voicePeaks: [],
                    mode: musicMode(Boolean(musicUrl), false),
                  });
                }}
              >
                <Trash2 />
              </ToolButton>
            </>
          ) : null}
        </div>
        <input
          type="file"
          ref={voiceInput}
          accept="audio/*"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file, file.name, true);
            event.target.value = "";
          }}
        />
        {!s.voiceUrl ? (
          <p className="mt-2 text-[11px] text-text-secondary">
            Your browser will ask for microphone permission.
          </p>
        ) : (
          <div className="mt-2">
            <div className="hidden md:block">
              <div className="mt-3 grid gap-3">
                <p className="truncate text-[11px] text-text-secondary">
                  {s.voiceName} · {formatDuration(s.trimEnd - s.trimStart)}
                </p>
                <div className="flex h-5 items-center gap-px" aria-hidden="true">
                  {s.voicePeaks.map((peak, i) => (
                    <span
                      key={i}
                      className="flex-1 bg-primary"
                      style={{ height: `${Math.max(10, peak * 100)}%` }}
                    />
                  ))}
                </div>
                <SliderPrimitive.Root
                  aria-label="Voice trim"
                  min={0}
                  max={s.voiceSeconds}
                  step={0.1}
                  minStepsBetweenThumbs={1}
                  value={[s.trimStart, s.trimEnd]}
                  onValueChange={(values) => {
                    const start = values[0];
                    const end = values[1];
                    if (start !== undefined && end !== undefined)
                      patch("music", { trimStart: start, trimEnd: end }, "voice-trim");
                  }}
                  className="relative flex h-5 w-full touch-none items-center"
                >
                  <SliderPrimitive.Track className="relative h-1 w-full bg-border">
                    <SliderPrimitive.Range className="absolute h-full bg-primary" />
                  </SliderPrimitive.Track>
                  <SliderPrimitive.Thumb
                    aria-label="Trim start"
                    className="block h-5 w-3 rounded-sm border border-primary bg-panel focus:ring-2 focus:ring-ring"
                  />
                  <SliderPrimitive.Thumb
                    aria-label="Trim end"
                    className="block h-5 w-3 rounded-sm border border-primary bg-panel focus:ring-2 focus:ring-ring"
                  />
                </SliderPrimitive.Root>
                <Range
                  label="Voice volume"
                  value={s.voiceVolume}
                  onChange={(v) => patch("music", { voiceVolume: v }, "voice-volume")}
                />
              </div>
            </div>
            <div className="md:hidden">
              <FineTune label="Voice trim & volume">
                <div className="mt-3 grid gap-3">
                  <p className="truncate text-[11px] text-text-secondary">
                    {s.voiceName} · {formatDuration(s.trimEnd - s.trimStart)}
                  </p>
                  <div className="flex h-5 items-center gap-px" aria-hidden="true">
                    {s.voicePeaks.map((peak, i) => (
                      <span
                        key={i}
                        className="flex-1 bg-primary"
                        style={{ height: `${Math.max(10, peak * 100)}%` }}
                      />
                    ))}
                  </div>
                  <SliderPrimitive.Root
                    aria-label="Voice trim"
                    min={0}
                    max={s.voiceSeconds}
                    step={0.1}
                    minStepsBetweenThumbs={1}
                    value={[s.trimStart, s.trimEnd]}
                    onValueChange={(values) => {
                      const start = values[0];
                      const end = values[1];
                      if (start !== undefined && end !== undefined)
                        patch("music", { trimStart: start, trimEnd: end }, "voice-trim");
                    }}
                    className="relative flex h-5 w-full touch-none items-center"
                  >
                    <SliderPrimitive.Track className="relative h-1 w-full bg-border">
                      <SliderPrimitive.Range className="absolute h-full bg-primary" />
                    </SliderPrimitive.Track>
                    <SliderPrimitive.Thumb
                      aria-label="Trim start"
                      className="block h-5 w-3 rounded-sm border border-primary bg-panel focus:ring-2 focus:ring-ring"
                    />
                    <SliderPrimitive.Thumb
                      aria-label="Trim end"
                      className="block h-5 w-3 rounded-sm border border-primary bg-panel focus:ring-2 focus:ring-ring"
                    />
                  </SliderPrimitive.Root>
                  <Range
                    label="Voice volume"
                    value={s.voiceVolume}
                    onChange={(v) => patch("music", { voiceVolume: v }, "voice-volume")}
                  />
                </div>
              </FineTune>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
