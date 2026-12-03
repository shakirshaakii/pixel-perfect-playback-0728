import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Mic, Pause, Play, Square, Trash2, Upload } from "lucide-react";

import { formatDuration } from "@/lib/build-model";
import type { ExperienceConfig, SoundMode } from "@/lib/experience-model";
import { musicCategories, tracks } from "@/lib/studio-presets";
import { repos } from "@/lib/repos";
import { Chip, Label, Toggle } from "./controls";
import { waveformPeaks } from "./sound";
import { useStudio } from "./StudioContext";

const modes: { id: SoundMode; name: string }[] = [
  { id: "music", name: "Music only" }, { id: "voice", name: "Voice only" }, { id: "both", name: "Music + Voice" }, { id: "none", name: "No audio" },
];

function Range({ label, value, min, max, step = 1, onChange }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void }) {
  return (
    <label className="grid min-w-0 gap-1 text-[11px] text-text-muted">
      <span className="flex justify-between"><span>{label}</span><span className="tabular-nums">{Math.round(value)}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-1 w-full accent-[#D9B26F]" />
    </label>
  );
}

export function StepSound() {
  const { config, set, sound, notify } = useStudio();
  const s = config.sound;
  const patch = (p: Partial<ExperienceConfig["sound"]>, key?: string) => set((c) => ({ ...c, sound: { ...c.sound, ...p, visited: true } }), key);
  const [page, setPage] = useState(0);
  const [sampling, setSampling] = useState("");
  const [recording, setRecording] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const musicInput = useRef<HTMLInputElement>(null);
  const voiceInput = useRef<HTMLInputElement>(null);

  useEffect(() => { if (!s.visited) patch({}); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => sound.stop(), [sound]);

  const list = tracks.filter((t) => t.category === s.category);
  const pages = Math.max(1, Math.ceil(list.length / 4));
  const shown = list.slice(page * 4, page * 4 + 4);
  const showMusic = s.mode === "music" || s.mode === "both";
  const showVoice = s.mode === "voice" || s.mode === "both";

  const setVoice = async (url: string, name: string) => {
    try {
      const { peaks, seconds } = await waveformPeaks(url);
      patch({ voiceUrl: url, voiceName: name, voicePeaks: peaks, voiceSeconds: seconds, trimStart: 0, trimEnd: seconds });
    } catch {
      notify("That audio file couldn't be read. Try an MP3, M4A or WAV.");
    }
  };

  const record = async () => {
    if (recording) { recorder.current?.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        void setVoice(repos.files.localUrl(new Blob(chunks, { type: rec.mimeType }), "Recorded voice note"), "Recorded voice note");
      };
      recorder.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      notify("Microphone access was blocked. Allow it in your browser, or upload a voice file.");
    }
  };

  return (
    <div className="grid gap-3 max-md:gap-2">
      <div>
        <Label>Audio</Label>
        <div className="grid grid-cols-4 gap-1.5 max-md:flex max-md:overflow-x-auto">{modes.map((m) => <Chip key={m.id} active={s.mode === m.id} onClick={() => patch({ mode: m.id })}>{m.name}</Chip>)}</div>
      </div>

      {showMusic ? (
        <>
          <div>
            <Label aside={<span className="text-[11px] text-text-muted">Licensed tracks</span>}>Music</Label>
            <div className="flex gap-1.5 overflow-x-auto pb-0.5 md:flex-wrap">
              {musicCategories.map((c) => <Chip key={c} active={s.category === c} onClick={() => { setPage(0); patch({ category: c }); }}>{c}</Chip>)}
            </div>
          </div>
          <div className="grid gap-1">
            {s.customUrl ? (
              <div className="flex h-10 items-center justify-between rounded-lg border border-[#D9B26F] px-3 text-xs">
                <span className="truncate">{s.customName}</span>
                <button type="button" aria-label="Remove custom music" onClick={() => patch({ customUrl: "", customName: "" })}><Trash2 className="size-3.5" /></button>
              </div>
            ) : shown.map((t, i) => (
              <div key={t.id} className={`grid h-10 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-lg border px-2 ${i >= 2 ? "max-md:hidden " : ""}${s.trackId === t.id ? "border-[#D9B26F]" : "border-border"}`}>
                <button type="button" aria-label={sampling === t.id ? `Stop ${t.title}` : `Play ${t.title}`} onClick={() => { if (sampling === t.id) { sound.stop(); setSampling(""); } else { sound.sample(t.id); setSampling(t.id); } }} className="grid size-7 place-items-center rounded-full border border-border">
                  {sampling === t.id ? <Pause className="size-3" /> : <Play className="size-3" />}
                </button>
                <button type="button" onClick={() => patch({ trackId: t.id })} className="min-w-0 text-left">
                  <span className="block truncate text-xs text-foreground">{t.title}</span>
                  <span className="block truncate text-[10px] text-text-muted">{t.mood} · {formatDuration(t.seconds)}</span>
                </button>
                <button type="button" onClick={() => patch({ trackId: t.id })} aria-pressed={s.trackId === t.id} className={`h-6 rounded-full px-2.5 text-[11px] ${s.trackId === t.id ? "bg-[#D9B26F] text-[#1a1408]" : "border border-border text-text-secondary"}`}>{s.trackId === t.id ? "Selected" : "Use"}</button>
              </div>
            ))}
            {!s.customUrl ? (
              <div className="flex items-center justify-between text-[11px] text-text-muted">
                <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)} className="inline-flex items-center gap-1 disabled:opacity-40"><ChevronLeft className="size-3" /> Back</button>
                <span>{page + 1} / {pages}</span>
                <button type="button" disabled={page >= pages - 1} onClick={() => setPage(page + 1)} className="inline-flex items-center gap-1 disabled:opacity-40">Next 4 <ChevronRight className="size-3" /></button>
              </div>
            ) : null}
          </div>
          <div className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
            <Range label="Music volume" value={s.volume} min={0} max={100} onChange={(volume) => { patch({ volume }, "volume"); sound.setVolume(volume); }} />
            <Range label="Start at (s)" value={s.startAt} min={0} max={60} onChange={(startAt) => patch({ startAt }, "start")} />
            <button type="button" onClick={() => musicInput.current?.click()} className="inline-flex h-7 items-center gap-1 rounded-full border border-border px-2 text-[11px] text-text-secondary"><Upload className="size-3" /> Own</button>
            <input ref={musicInput} type="file" accept="audio/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) patch({ customUrl: repos.files.localUrl(f, f.name), customName: f.name }); }} />
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <Toggle label="Fade in" on={s.fadeIn} onChange={(fadeIn) => patch({ fadeIn })} />
            <Toggle label="Fade out" on={s.fadeOut} onChange={(fadeOut) => patch({ fadeOut })} />
            <Toggle label="Loop" on={s.loop} onChange={(loop) => patch({ loop })} />
          </div>
        </>
      ) : null}

      {showVoice ? (
        <div className="grid gap-2 rounded-lg border border-border p-2.5">
          <div className="flex items-center gap-1.5">
            <span className="mr-auto truncate text-xs text-foreground">{s.voiceName || "Voice note (optional)"}</span>
            <button type="button" onClick={() => void record()} className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] ${recording ? "bg-red-500 text-white" : "border border-border text-text-secondary"}`}>
              {recording ? <><Square className="size-3" /> Stop</> : <><Mic className="size-3" /> {s.voiceUrl ? "Re-record" : "Record"}</>}
            </button>
            <button type="button" onClick={() => voiceInput.current?.click()} className="inline-flex h-7 items-center gap-1 rounded-full border border-border px-2.5 text-[11px] text-text-secondary"><Upload className="size-3" /> Upload</button>
            <input ref={voiceInput} type="file" accept="audio/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void setVoice(repos.files.localUrl(f, f.name), f.name); }} />
            {s.voiceUrl ? (
              <>
                <button type="button" aria-label="Preview voice" onClick={() => { const a = new Audio(s.voiceUrl); a.currentTime = s.trimStart; void a.play(); window.setTimeout(() => a.pause(), (s.trimEnd - s.trimStart) * 1000); }} className="grid size-7 place-items-center rounded-full border border-border"><Play className="size-3" /></button>
                <button type="button" aria-label="Remove voice" onClick={() => patch({ voiceUrl: "", voiceName: "", voicePeaks: [], voiceSeconds: 0 })} className="grid size-7 place-items-center rounded-full border border-border"><Trash2 className="size-3" /></button>
              </>
            ) : null}
          </div>
          {s.voiceUrl ? (
            <>
              <div className="relative h-8">
                <div className="absolute inset-0 flex items-center gap-px">
                  {s.voicePeaks.map((p, i) => {
                    const at = (i / s.voicePeaks.length) * s.voiceSeconds;
                    return <span key={i} className={`flex-1 rounded-full ${at >= s.trimStart && at <= s.trimEnd ? "bg-[#D9B26F]" : "bg-border-strong"}`} style={{ height: `${Math.max(8, p * 100)}%` }} />;
                  })}
                </div>
                <input aria-label="Trim start" type="range" min={0} max={s.voiceSeconds} step={0.1} value={s.trimStart} onChange={(e) => patch({ trimStart: Math.min(Number(e.target.value), s.trimEnd - 0.5) }, "trim")} className="ds-trim absolute inset-0 w-full" />
                <input aria-label="Trim end" type="range" min={0} max={s.voiceSeconds} step={0.1} value={s.trimEnd} onChange={(e) => patch({ trimEnd: Math.max(Number(e.target.value), s.trimStart + 0.5) }, "trim")} className="ds-trim absolute inset-0 w-full" />
              </div>
              <Range label="Voice volume" value={s.voiceVolume} min={0} max={100} onChange={(voiceVolume) => patch({ voiceVolume }, "voice-volume")} />
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
