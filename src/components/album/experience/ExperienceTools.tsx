import { useEffect, useRef, useState } from "react";
import { Check, Copy, Eye, EyeOff, Mic, Play, Plus, Replace, Scissors, Square, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStudio } from "@/components/StudioIdentity";
import { formatAlbumDate } from "@/lib/album-model";
import type { ExperienceConfig, StudioContext, StudioPhoto } from "@/lib/experience-model";
import {
  effectiveExperience,
  safeContact,
  type ContentField,
  type ExperienceV2,
} from "@/lib/experience/model";
import { experienceTemplates } from "@/lib/experience/catalogue";
import type { TemplateTag } from "@/lib/experience/template-types";
import { licensedTracks, type LicensedTrack } from "@/lib/experience/tracks.config";
import {
  addClip,
  clipLength,
  deleteClip,
  duplicateClip,
  emptyAudio,
  fitToLength,
  patchClip,
  replaceClipSource,
  splitClip,
  type AudioClip,
  type AudioLane,
  type AudioTimeline,
} from "@/lib/experience/audio";
import { repos } from "@/lib/repos";
import { formatDuration } from "@/lib/build-model";
import { inspectAudio } from "./audio-mixer";
import { AnimatedTile, Chip, Range, ToolButton } from "./redesign-ui";
import { PanelTitle } from "./ExperiencePanels";

type SetConfig = (recipe: (c: ExperienceConfig) => ExperienceConfig, key?: string) => void;

/* ---------------- Templates ---------------- */
const filters: ("All" | TemplateTag)[] = ["All", "Minimal", "Dark", "Traditional", "Colourful"];
export function TemplatesPanel({
  config,
  photos,
  ctx,
  onPick,
  preview,
}: {
  config: ExperienceV2;
  photos: StudioPhoto[];
  ctx: StudioContext;
  onPick: (id: string) => void;
  preview: (id: string) => ExperienceConfig;
}) {
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const list = experienceTemplates.filter((t) => filter === "All" || t.tags.includes(filter));
  return (
    <div className="grid gap-5">
      <PanelTitle title="Templates" />
      <p className="text-xs leading-5 text-text-secondary">
        One click sets the intro, slideshow, transitions, music, outro, fonts and colours. Photos,
        events, names and contact details stay as they are.
      </p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Template filters">
        {filters.map((f) => (
          <Chip key={f} active={filter === f} onClick={() => setFilter(f)}>
            {f}
          </Chip>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4">
        {list.map((t) => (
          <div key={t.id} className="relative min-w-0">
            <AnimatedTile
              label={t.built ? t.name : `${t.name} · Coming soon`}
              description={t.built ? t.description : "Coming soon"}
              selected={config.templateId === t.id}
              disabled={!t.built}
              config={t.built ? preview(t.id) : config}
              photos={photos}
              ctx={ctx}
              start={0}
              onClick={() => onPick(t.id)}
            />
            {!t.built ? (
              <span className="pointer-events-none absolute left-2 top-2 rounded bg-panel px-1.5 py-0.5 text-[10px] text-text-secondary">
                Coming soon
              </span>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Content ---------------- */
const rows: { id: ContentField; label: string }[] = [
  { id: "names", label: "Names text" },
  { id: "date", label: "Wedding date" },
  { id: "welcome", label: "Welcome message" },
  { id: "studio", label: "Studio name" },
  { id: "logo", label: "Studio logo" },
  { id: "instagram", label: "Instagram" },
  { id: "website", label: "Website" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "phone", label: "Phone" },
  { id: "message", label: "Closing message" },
];
type Contact = "instagram" | "website" | "whatsapp" | "phone";
const isContact = (f: ContentField): f is Contact =>
  f === "instagram" || f === "website" || f === "whatsapp" || f === "phone";
export function ContentPanel({
  config,
  ctx,
  set,
  selected,
  onSelect,
}: {
  config: ExperienceV2;
  ctx: StudioContext;
  set: SetConfig;
  selected: ContentField | null;
  onSelect: (f: ContentField | null) => void;
}) {
  const studio = useStudio();
  const e = effectiveExperience(config);
  const d = config.displayText;
  const projectValue = (f: ContentField): string => {
    switch (f) {
      case "names":
        return ctx.names;
      case "date":
        return ctx.date ? formatAlbumDate(ctx.date) : "";
      case "welcome":
        return ctx.names ? `Welcome to the wedding of ${ctx.names}` : "Welcome to our wedding story";
      case "studio":
        return studio.name;
      case "logo":
        return studio.logoUrl ? "From My Studio Profile" : "";
      case "whatsapp":
        return config.contactDefaults?.whatsapp ?? "";
      case "message":
        return config.outro.message;
      default:
        return studio[f] ?? "";
    }
  };
  const value = (f: ContentField): string => {
    switch (f) {
      case "names":
        return d.namesText ?? projectValue(f);
      case "date":
        return d.dateText ?? projectValue(f);
      case "welcome":
        return d.welcomeMessage ?? projectValue(f);
      case "studio":
        return d.studioName ?? projectValue(f);
      case "logo":
        return projectValue(f);
      case "message":
        return config.overrides.outro.message ?? projectValue(f);
      default:
        return config.overrides.outro[f] || projectValue(f);
    }
  };
  const custom = (f: ContentField): boolean => {
    switch (f) {
      case "names":
        return d.namesText !== null;
      case "date":
        return d.dateText !== null;
      case "welcome":
        return d.welcomeMessage !== null;
      case "studio":
        return d.studioName !== null && d.studioName !== undefined;
      case "logo":
        return false;
      case "message":
        return config.overrides.outro.message !== undefined;
      default:
        return config.overrides.outro[f] !== undefined;
    }
  };
  const write = (f: ContentField, v: string | null) =>
    set((c) => {
      const x = c as ExperienceV2;
      const text = { ...x.displayText };
      const outro = { ...x.overrides.outro };
      if (f === "names") text.namesText = v;
      else if (f === "date") text.dateText = v;
      else if (f === "welcome") text.welcomeMessage = v;
      else if (f === "studio") text.studioName = v;
      else if (f === "message" || isContact(f)) {
        if (v === null) delete outro[f];
        else outro[f] = v;
      }
      return { ...x, displayText: text, overrides: { ...x.overrides, outro } };
    }, `content-${f}`);
  const toggle = (f: ContentField) =>
    set((c) => {
      const hidden = new Set(c.hidden ?? []);
      if (hidden.has(f)) hidden.delete(f);
      else hidden.add(f);
      return { ...c, hidden: [...hidden] };
    });
  return (
    <div className="grid gap-4">
      <PanelTitle title="Content" />
      <p className="text-xs leading-5 text-text-secondary">
        One place for the words and studio details in the intro and outro. Click any text in the
        preview to edit it here.
      </p>
      <ul className="grid">
        {rows.map(({ id, label }) => {
          const v = value(id);
          const hidden = e.hidden.has(id);
          const open = selected === id;
          const invalid = isContact(id) && v.trim() !== "" && !safeContact(v, id);
          return (
            <li key={id} className="border-b border-border py-2" data-row={id}>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                <button
                  type="button"
                  aria-expanded={id === "logo" ? undefined : open}
                  onClick={() => onSelect(open ? null : id)}
                  className={`grid min-w-0 rounded text-left focus-visible:outline-2 focus-visible:outline-ring ${hidden ? "opacity-50" : ""}`}
                >
                  <span className="text-[11px] text-text-secondary">{label}</span>
                  <span dir="auto" className="truncate text-[13px] text-foreground">
                    {v || <span className="text-text-secondary">Empty</span>}
                  </span>
                </button>
                <button
                  type="button"
                  aria-pressed={!hidden}
                  aria-label={`${hidden ? "Show" : "Hide"} ${label}`}
                  onClick={() => toggle(id)}
                  className="flex h-7 items-center gap-1 rounded-md border border-border px-2 text-[11px] text-text-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {hidden ? <EyeOff className="size-3.5" aria-hidden="true" /> : <Eye className="size-3.5" aria-hidden="true" />}
                  {hidden ? "Hidden" : "Shown"}
                </button>
              </div>
              {open ? (
                <div className="mt-2 grid gap-2">
                  {id === "logo" ? (
                    <div className="flex items-center gap-3">
                      {studio.logoUrl ? (
                        <img src={studio.logoUrl} alt={studio.name} className="size-12 rounded border border-border object-contain" />
                      ) : null}
                      <p className="text-[11px] leading-4 text-text-secondary">
                        {studio.logoUrl
                          ? "The logo comes from this project's studio details. Change it in My Studio Profile."
                          : "No logo yet. Add one in My Studio Profile."}
                      </p>
                    </div>
                  ) : id === "welcome" || id === "message" ? (
                    <textarea
                      dir="auto"
                      autoFocus
                      aria-label={label}
                      value={v}
                      rows={3}
                      onChange={(event) => write(id, event.target.value)}
                      className="w-full rounded border border-border bg-panel px-2 py-1.5 text-xs text-foreground focus:outline-2 focus:outline-ring"
                    />
                  ) : (
                    <input
                      dir={isContact(id) ? "ltr" : "auto"}
                      autoFocus
                      aria-label={label}
                      value={v}
                      onChange={(event) => write(id, event.target.value)}
                      className="h-8 w-full rounded border border-border bg-panel px-2 text-xs text-foreground focus:outline-2 focus:outline-ring"
                    />
                  )}
                  {invalid ? (
                    <p className="text-[11px] text-destructive">
                      Enter a valid {id === "phone" || id === "whatsapp" ? "number with country code" : "link"}. Until then it stays hidden.
                    </p>
                  ) : null}
                  {id !== "logo" ? (
                    <button
                      type="button"
                      disabled={!custom(id)}
                      onClick={() => write(id, null)}
                      className="justify-self-start text-[12px] text-accent-text underline-offset-4 hover:underline disabled:text-text-secondary disabled:no-underline"
                    >
                      Reset to project details
                    </button>
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ---------------- Guest controls ---------------- */
type GuestKey = "skipIntro" | "replay" | "fullscreen" | "navigation" | "allowSkip" | "soundControl";
const guestRows: { id: GuestKey; label: string; hint: string }[] = [
  { id: "skipIntro", label: "Skip intro", hint: "Always visible while the intro plays." },
  { id: "replay", label: "Replay", hint: "Start the experience again." },
  { id: "fullscreen", label: "Fullscreen", hint: "Where the browser allows it." },
  { id: "navigation", label: "Next / Previous", hint: "Step through photos." },
  { id: "allowSkip", label: "Explore gallery", hint: "Go straight to the photos." },
  { id: "soundControl", label: "Sound button", hint: "Guests start silent and tap to hear." },
];
export function GuestPanel({ config, set }: { config: ExperienceV2; set: SetConfig }) {
  return (
    <div className="grid gap-4">
      <PanelTitle title="Guest controls" />
      <ul className="grid">
        {guestRows.map(({ id, label, hint }) => {
          const on = id === "navigation" ? config.guest.navigation !== false : config.guest[id];
          return (
            <li key={id} className="flex items-center justify-between gap-3 border-b border-border py-3">
              <div className="min-w-0">
                <p className="text-[13px]">{label}</p>
                <p className="text-[11px] text-text-secondary">{hint}</p>
              </div>
              <input
                type="checkbox"
                role="switch"
                aria-label={label}
                checked={on}
                onChange={() =>
                  set((c) => ({ ...c, guest: { ...c.guest, [id]: !on } }))
                }
                className="size-4 shrink-0 accent-primary"
              />
            </li>
          );
        })}
      </ul>
      <p className="text-[11px] leading-4 text-text-secondary">
        Sound never plays until a guest taps. How many visits open the experience automatically is
        set in the Publish step.
      </p>
    </div>
  );
}

/* ---------------- Music & voice ---------------- */
const moods: LicensedTrack["mood"][] = [
  "Romantic",
  "Emotional",
  "Cinematic",
  "Elegant",
  "Piano",
  "Orchestral",
  "Celebration",
  "Soft instrumental",
];
let clipCounter = 0;
export const newClipId = () => `clip-${Date.now().toString(36)}-${(clipCounter += 1)}`;

export function MusicPanel({
  config,
  set,
  time,
  total,
  selectedClip,
  onSelectClip,
  notify,
}: {
  config: ExperienceV2;
  set: SetConfig;
  time: number;
  total: number;
  selectedClip: string | null;
  onSelectClip: (id: string | null) => void;
  notify: (s: string) => void;
}) {
  const audio = config.audio ?? emptyAudio();
  const setAudio = (fn: (a: AudioTimeline) => AudioTimeline, key?: string) =>
    set((c) => ({ ...c, audio: fn(c.audio ?? emptyAudio()) }), key);
  const [mood, setMood] = useState<LicensedTrack["mood"] | null>(null);
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState<null | { replace: string | null }>(null);
  const [sample, setSample] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const target = useRef<{ lane: AudioLane; replace: string | null }>({ lane: "music", replace: null });
  const recorder = useRef<MediaRecorder | null>(null);
  const player = useRef<HTMLAudioElement | null>(null);
  const clip = audio.clips.find((c) => c.id === selectedClip) ?? null;
  useEffect(
    () => () => {
      if (recorder.current?.state === "recording") recorder.current.stop();
      player.current?.pause();
    },
    [],
  );
  const addSource = async (blob: Blob, name: string, lane: AudioLane, replace: string | null) => {
    setBusy(true);
    const url = repos.files.localUrl(blob, name);
    try {
      const info = await inspectAudio(url, 160);
      const source = { src: url, name, duration: info.seconds, peaks: info.peaks };
      if (replace) {
        setAudio((a) => replaceClipSource(a, replace, source));
        notify(`${name} replaced the clip.`);
      } else {
        const id = newClipId();
        const start = Math.min(time, Math.max(0, total - 0.5));
        setAudio((a) =>
          addClip(a, {
            id,
            lane,
            ...source,
            timelineStart: start,
            inPoint: 0,
            outPoint: Math.min(info.seconds, Math.max(0.5, total - start)),
            volume: 100,
            fadeIn: lane === "music" ? 1.5 : 0,
            fadeOut: lane === "music" ? 2 : 0,
          }),
        );
        onSelectClip(id);
        notify(`${name} added at ${formatDuration(start)}.`);
      }
    } catch {
      repos.files.release(url);
      notify("That audio file could not be read. Try MP3, WAV or M4A.");
    } finally {
      setBusy(false);
    }
  };
  const pick = (lane: AudioLane, replace: string | null = null) => {
    target.current = { lane, replace };
    input.current?.click();
  };
  const record = async (replace: string | null) => {
    if (recording) {
      recorder.current?.stop();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      notify("Recording is not available in this browser. Upload a voice file instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      recorder.current = rec;
      const chunks: Blob[] = [];
      rec.ondataavailable = (event) => chunks.push(event.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(null);
        void addSource(new Blob(chunks, { type: rec.mimeType }), "Voice note", "voice", replace);
      };
      rec.start();
      setRecording({ replace });
    } catch {
      notify(
        "Dreamshooter needs permission to use your microphone. Allow it in the browser's address bar, or upload a voice file.",
      );
    }
  };
  const previewClip = (c: AudioClip) => {
    player.current?.pause();
    if (sample === c.id) {
      setSample(null);
      return;
    }
    void repos.files
      .read(c.src, new AbortController().signal)
      .then((blob) => {
        const el = new Audio(URL.createObjectURL(blob));
        player.current = el;
        el.currentTime = c.inPoint;
        el.volume = Math.min(1, c.volume / 100);
        el.ontimeupdate = () => {
          if (el.currentTime >= c.outPoint) {
            el.pause();
            setSample(null);
          }
        };
        el.onended = () => setSample(null);
        return el.play().then(() => setSample(c.id));
      })
      .catch(() => {
        setSample(null);
        notify("This sound could not play. The experience continues silently.");
      });
  };
  const tracks = licensedTracks.filter((t) => !mood || t.mood === mood);
  return (
    <div className="grid gap-5">
      <PanelTitle title="Music & voice">
        {repos.mode === "demo" ? <span className="text-[10px] text-text-secondary">Demo · this device</span> : null}
      </PanelTitle>
      <input
        ref={input}
        type="file"
        accept="audio/*"
        className="hidden"
        aria-label="Choose audio file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void addSource(file, file.name, target.current.lane, target.current.replace);
        }}
      />
      <div className="grid grid-cols-3 gap-2">
        <Button variant="outline" className="h-auto flex-col gap-1 py-3 text-xs" disabled={busy} onClick={() => pick("music")}>
          <Upload />
          Upload music
        </Button>
        <Button
          variant="outline"
          className={`h-auto flex-col gap-1 py-3 text-xs ${recording && !recording.replace ? "border-destructive text-destructive" : ""}`}
          disabled={busy || Boolean(recording?.replace)}
          onClick={() => void record(null)}
        >
          {recording && !recording.replace ? <Square /> : <Mic />}
          {recording && !recording.replace ? "Stop recording" : "Record voice"}
        </Button>
        <Button variant="outline" className="h-auto flex-col gap-1 py-3 text-xs" disabled={busy} onClick={() => pick("voice")}>
          <Upload />
          Upload voice
        </Button>
      </div>
      {recording ? (
        <p role="status" className="text-[11px] text-destructive">
          Recording at {formatDuration(time)} · tap Stop when you finish.
        </p>
      ) : null}
      <section className="grid gap-2" aria-label="Dreamshooter music library">
        <p className="text-xs font-medium">Add music</p>
        <div className="flex flex-wrap gap-1.5">
          {moods.map((m) => (
            <Chip key={m} active={mood === m} onClick={() => setMood(mood === m ? null : m)}>
              {m}
            </Chip>
          ))}
        </div>
        {licensedTracks.length === 0 ? (
          <div className="rounded-md border border-dashed border-border p-3 text-[11px] leading-4 text-text-secondary">
            <p className="font-medium text-foreground">No tracks added yet</p>
            <p>
              Licensed tracks appear here once each file and its licence note are added to the
              Dreamshooter music library. Until then, upload your own music.
            </p>
          </div>
        ) : tracks.length === 0 ? (
          <p className="text-[11px] text-text-secondary">No {mood} tracks yet.</p>
        ) : (
          <ul className="grid">
            {tracks.map((t) => (
              <li key={t.id} className="flex items-center gap-2 border-b border-border py-1.5">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs">{t.title}</span>
                  <span className="block text-[10px] text-text-secondary">
                    {t.mood} · {formatDuration(t.duration)}
                  </span>
                </span>
                <ToolButton
                  label={`Add ${t.title} at the playhead`}
                  onClick={() => {
                    const id = newClipId();
                    setAudio((a) =>
                      addClip(a, {
                        id,
                        lane: "music",
                        src: t.filePath,
                        name: t.title,
                        duration: t.duration,
                        peaks: [],
                        timelineStart: time,
                        inPoint: 0,
                        outPoint: Math.min(t.duration, Math.max(0.5, total - time)),
                        volume: 100,
                        fadeIn: 1.5,
                        fadeOut: 2,
                        trackId: t.id,
                      }),
                    );
                    onSelectClip(id);
                  }}
                >
                  <Plus />
                </ToolButton>
              </li>
            ))}
          </ul>
        )}
      </section>
      {clip ? (
        <section className="grid gap-3 rounded-md border border-border p-3" aria-label="Selected clip">
          <div className="flex items-center gap-2">
            <ToolButton label={sample === clip.id ? "Stop clip preview" : "Preview clip"} onClick={() => previewClip(clip)}>
              {sample === clip.id ? <Square /> : <Play />}
            </ToolButton>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium">{clip.name}</p>
              <p className="text-[10px] text-text-secondary">
                {clip.lane === "music" ? "Music" : "Voice"} · starts {formatDuration(clip.timelineStart)} · {formatDuration(clipLength(clip))}
              </p>
            </div>
          </div>
          <Range label="Clip volume" value={clip.volume} min={0} max={150} onChange={(v) => setAudio((a) => patchClip(a, clip.id, { volume: v }), `vol-${clip.id}`)} />
          <div className="grid grid-cols-2 gap-3">
            <Range label="Fade in (s)" value={clip.fadeIn} min={0} max={Math.min(10, clipLength(clip))} step={0.1} onChange={(v) => setAudio((a) => patchClip(a, clip.id, { fadeIn: v }), `fi-${clip.id}`)} />
            <Range label="Fade out (s)" value={clip.fadeOut} min={0} max={Math.min(10, clipLength(clip))} step={0.1} onChange={(v) => setAudio((a) => patchClip(a, clip.id, { fadeOut: v }), `fo-${clip.id}`)} />
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Chip active={false} onClick={() => setAudio((a) => splitClip(a, clip.id, time, newClipId()))}>
              <Scissors className="size-3.5" />
              Split (S)
            </Chip>
            <Chip active={false} onClick={() => { const id = newClipId(); setAudio((a) => duplicateClip(a, clip.id, id)); onSelectClip(id); }}>
              <Copy className="size-3.5" />
              Duplicate
            </Chip>
            {clip.lane === "voice" ? (
              <Chip active={Boolean(recording?.replace)} disabled={busy || Boolean(recording && !recording.replace)} onClick={() => void record(clip.id)}>
                {recording?.replace ? <Square className="size-3.5" /> : <Mic className="size-3.5" />}
                {recording?.replace ? "Stop" : "Re-record"}
              </Chip>
            ) : null}
            <Chip active={false} disabled={busy} onClick={() => pick(clip.lane, clip.id)}>
              <Replace className="size-3.5" />
              Replace
            </Chip>
            <Chip active={false} onClick={() => setAudio((a) => fitToLength(a, clip.id, total, () => newClipId()))}>
              <Check className="size-3.5" />
              Fit to video length
            </Chip>
            <Chip active={false} onClick={() => { setAudio((a) => deleteClip(a, clip.id)); onSelectClip(null); }}>
              <Trash2 className="size-3.5" />
              Delete
            </Chip>
          </div>
        </section>
      ) : audio.clips.length ? (
        <p className="text-[11px] text-text-secondary">Select a clip on the timeline to edit it.</p>
      ) : null}
      <section className="grid gap-3" aria-label="Lane volumes">
        {(["music", "voice"] as const).map((lane) => (
          <div key={lane} className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
            <Range
              label={`${lane === "music" ? "Music" : "Voice"} lane volume`}
              value={audio.laneVolumes[lane]}
              onChange={(v) => setAudio((a) => ({ ...a, laneVolumes: { ...a.laneVolumes, [lane]: v } }), `lane-${lane}`)}
            />
            <Chip
              active={audio.laneMuted[lane]}
              onClick={() => setAudio((a) => ({ ...a, laneMuted: { ...a.laneMuted, [lane]: !a.laneMuted[lane] } }))}
            >
              {audio.laneMuted[lane] ? "Muted" : "Mute"}
            </Chip>
          </div>
        ))}
      </section>
    </div>
  );
}
