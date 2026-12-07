/** CapCut-style timeline: ruler + playhead, video filmstrip, Music and Voice lanes. */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { formatDuration } from "@/lib/build-model";
import type { StudioPhoto } from "@/lib/experience-model";
import {
  clipEnd,
  clipLength,
  moveClip,
  patchClip,
  trimClipEnd,
  trimClipStart,
  type AudioClip,
  type AudioLane,
  type AudioTimeline,
} from "@/lib/experience/audio";
import { photoAt } from "@/lib/experience/model";
import { ToolButton } from "./redesign-ui";

const LABEL_W = 0;
const MIN_SEGMENT = 56;

/** Piecewise time↔x scale: intro and outro never shrink below MIN_SEGMENT pixels. */
export function makeScale(opening: number, slideshow: number, outro: number, width: number, zoom: number) {
  const total = opening + slideshow + outro;
  const base = total > 0 ? width / total : 1;
  let pps = base * zoom;
  const introW0 = opening > 0 ? Math.max(MIN_SEGMENT, opening * pps) : 0;
  const outroW0 = outro > 0 ? Math.max(MIN_SEGMENT, outro * pps) : 0;
  if (zoom === 1 && slideshow > 0) pps = Math.max(0.05, (width - introW0 - outroW0) / slideshow);
  const introW = opening > 0 ? Math.max(MIN_SEGMENT, opening * pps) : 0;
  const outroW = outro > 0 ? Math.max(MIN_SEGMENT, outro * pps) : 0;
  const slideW = slideshow * pps;
  const x = (t: number) => {
    if (t <= opening) return opening > 0 ? (t / opening) * introW : 0;
    if (t <= opening + slideshow) return introW + (t - opening) * pps;
    return introW + slideW + (outro > 0 ? (Math.min(t - opening - slideshow, outro) / outro) * outroW : 0);
  };
  const t = (px: number) => {
    if (px <= introW) return introW > 0 ? (px / introW) * opening : 0;
    if (px <= introW + slideW) return opening + (px - introW) / pps;
    return opening + slideshow + (outroW > 0 ? Math.min(1, (px - introW - slideW) / outroW) * outro : 0);
  };
  return { x, t, pps, introW, slideW, outroW, width: introW + slideW + outroW, total };
}

type Drag =
  | { kind: "scrub" }
  | { kind: "move" | "trim-start" | "trim-end" | "fade-in" | "fade-out"; clip: AudioClip; x0: number };

export function ExperienceTimeline({
  time,
  playing,
  onPlay,
  onSeek,
  onRestart,
  onStep,
  opening,
  slideshow,
  outro,
  seconds,
  order,
  byId,
  boundaries,
  audio,
  setAudio,
  selectedClip,
  onSelectClip,
  selectedPhoto,
  onSelectPhoto,
  onSegment,
  soundOn,
  onSound,
  compact = false,
}: {
  time: number;
  playing: boolean;
  onPlay: () => void;
  onSeek: (t: number, scrubbing?: boolean) => void;
  onRestart: () => void;
  onStep: (dir: 1 | -1) => void;
  opening: number;
  slideshow: number;
  outro: number;
  seconds: number;
  order: string[];
  byId: Map<string, StudioPhoto>;
  boundaries: { event: string; time: number; index: number }[];
  audio: AudioTimeline;
  setAudio: (fn: (a: AudioTimeline) => AudioTimeline, key?: string) => void;
  selectedClip: string | null;
  onSelectClip: (id: string | null) => void;
  selectedPhoto: number | null;
  onSelectPhoto: (index: number | null) => void;
  onSegment: (s: "intro" | "slideshow" | "outro") => void;
  soundOn: boolean;
  onSound: () => void;
  compact?: boolean;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ left: 0, width: 800 });
  const [zoom, setZoom] = useState(1);
  const [hover, setHover] = useState<{ x: number; label: string } | null>(null);
  const drag = useRef<Drag | null>(null);
  const total = opening + slideshow + outro;
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const measure = () => setView({ left: el.scrollLeft, width: el.clientWidth });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = useMemo(
    () => makeScale(opening, slideshow, outro, Math.max(200, view.width - LABEL_W - 12), zoom),
    [opening, slideshow, outro, view.width, zoom],
  );
  const toTime = useCallback(
    (clientX: number) => {
      const el = scroller.current;
      if (!el) return 0;
      const rect = el.getBoundingClientRect();
      return Math.max(0, Math.min(total, scale.t(clientX - rect.left + el.scrollLeft - LABEL_W)));
    },
    [scale, total],
  );
  // Keep the playhead in view while playing.
  useEffect(() => {
    const el = scroller.current;
    if (!el || !playing || zoom === 1) return;
    const px = scale.x(time) + LABEL_W;
    if (px < el.scrollLeft + LABEL_W || px > el.scrollLeft + el.clientWidth - 24) el.scrollLeft = px - LABEL_W - 40;
  }, [time, playing, scale, zoom]);
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    const handle = target.closest<HTMLElement>("[data-drag]");
    const clipId = target.closest<HTMLElement>("[data-clip]")?.dataset["clip"];
    const clip = audio.clips.find((c) => c.id === clipId);
    event.currentTarget.setPointerCapture(event.pointerId);
    if (clip) {
      onSelectClip(clip.id);
      const kind = (handle?.dataset["drag"] ?? "move") as Exclude<Drag["kind"], "scrub">;
      drag.current = { kind, clip, x0: event.clientX };
      return;
    }
    if (target.closest("[data-photo-lane]")) {
      const t = toTime(event.clientX);
      const index = t >= opening && t < opening + slideshow ? photoAt(t, opening, seconds, order.length) : -1;
      if (index >= 0) {
        onSelectPhoto(index);
        onSeek(opening + index * seconds + 0.01);
        return;
      }
      onSegment(t < opening ? "intro" : "outro");
      return;
    }
    onSelectClip(null);
    drag.current = { kind: "scrub" };
    onSeek(toTime(event.clientX), true);
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) {
      if ((event.target as HTMLElement).closest("[data-photo-lane]")) {
        const t = toTime(event.clientX);
        const el = scroller.current;
        const rect = el?.getBoundingClientRect();
        const index = photoAt(t, opening, seconds, order.length);
        const label =
          t < opening ? `Intro · ${formatDuration(t)}` : t >= opening + slideshow ? `Outro · ${formatDuration(t)}` : `Photo ${index + 1} · ${formatDuration(opening + index * seconds)}`;
        setHover({ x: event.clientX - (rect?.left ?? 0), label });
      } else if (hover) setHover(null);
      return;
    }
    if (d.kind === "scrub") {
      onSeek(toTime(event.clientX), true);
      return;
    }
    const c = d.clip;
    const shift = (from: number) => scale.t(scale.x(from) + event.clientX - d.x0);
    const key = `${d.kind}-${c.id}`;
    if (d.kind === "move") setAudio((a) => moveClip(a, c.id, shift(c.timelineStart)), key);
    else if (d.kind === "trim-start") setAudio((a) => trimClipStart(a, c.id, shift(c.timelineStart)), key);
    else if (d.kind === "trim-end") setAudio((a) => trimClipEnd(a, c.id, shift(clipEnd(c))), key);
    else if (d.kind === "fade-in")
      setAudio((a) => patchClip(a, c.id, { fadeIn: Math.max(0, shift(c.timelineStart + c.fadeIn) - c.timelineStart) }), key);
    else setAudio((a) => patchClip(a, c.id, { fadeOut: Math.max(0, clipEnd(c) - shift(clipEnd(c) - c.fadeOut)) }), key);
  };
  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (drag.current?.kind === "scrub") onSeek(toTime(event.clientX), false);
    drag.current = null;
  };
  // Ruler ticks every N seconds, at least ~70px apart in the slideshow region.
  const step = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600].find((s) => s * scale.pps >= 70) ?? 900;
  const ticks: number[] = [];
  for (let s = 0; s <= total && ticks.length < 400; s += step) ticks.push(s);
  // Filmstrip tiles: one per photo when wide enough, otherwise sampled every 36px (virtualised).
  const thumbW = seconds * scale.pps;
  const tileW = Math.max(36, thumbW);
  const vis0 = Math.max(scale.introW, view.left - LABEL_W - tileW);
  const vis1 = Math.min(scale.introW + scale.slideW, view.left + view.width);
  const tiles: { x: number; w: number; index: number }[] = [];
  if (order.length && scale.slideW > 0) {
    if (thumbW >= 36) {
      const first = Math.max(0, Math.floor((vis0 - scale.introW) / thumbW));
      const last = Math.min(order.length - 1, Math.ceil((vis1 - scale.introW) / thumbW));
      for (let i = first; i <= last; i += 1) tiles.push({ x: scale.introW + i * thumbW, w: thumbW, index: i });
    } else {
      const first = Math.floor((vis0 - scale.introW) / tileW);
      for (let k = Math.max(0, first); scale.introW + k * tileW < vis1; k += 1) {
        const x = scale.introW + k * tileW;
        const w = Math.min(tileW, scale.introW + scale.slideW - x);
        tiles.push({ x, w, index: photoAt(scale.t(x + 1), opening, seconds, order.length) });
      }
    }
  }
  const currentIndex = time >= opening && time < opening + slideshow ? photoAt(time, opening, seconds, order.length) : -1;
  let lastLabel = -Infinity;
  const labels = boundaries.filter((b) => {
    const x = scale.x(b.time);
    if (x - lastLabel < 64) return false;
    lastLabel = x;
    return true;
  });
  const lane = (id: AudioLane) => (
    <div role="group" className="relative h-8 border-b border-border" aria-label={`${id === "music" ? "Music" : "Voice"} lane`}>
      {audio.clips
        .filter((c) => c.lane === id)
        .map((c) => {
          const x = scale.x(c.timelineStart);
          const w = Math.max(6, scale.x(clipEnd(c)) - x);
          const len = clipLength(c);
          const fiW = len > 0 ? (c.fadeIn / len) * w : 0;
          const foW = len > 0 ? (c.fadeOut / len) * w : 0;
          const selected = c.id === selectedClip;
          const peaks = c.peaks.length && c.duration > 0
            ? c.peaks.filter((_, i) => {
                const at = (i / c.peaks.length) * c.duration;
                return at >= c.inPoint && at <= c.outPoint;
              })
            : [];
          return (
            <div
              key={c.id}
              data-clip={c.id}
              role="button"
              tabIndex={0}
              aria-pressed={selected}
              aria-label={`${c.name}, ${formatDuration(c.timelineStart)} to ${formatDuration(clipEnd(c))}`}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  event.stopPropagation();
                  onSelectClip(c.id);
                }
              }}
              className={`absolute inset-y-0.5 cursor-grab touch-none overflow-hidden rounded-sm border ${id === "music" ? "bg-[color-mix(in_oklab,var(--primary)_22%,var(--panel))]" : "bg-[color-mix(in_oklab,var(--foreground)_10%,var(--panel))]"} ${selected ? "border-primary ring-1 ring-primary" : "border-border"}`}
              style={{ left: x, width: w }}
            >
              {peaks.length ? (
                <svg aria-hidden="true" className="absolute inset-0 size-full text-foreground/35" preserveAspectRatio="none" viewBox={`0 0 ${peaks.length} 20`}>
                  {peaks.map((p, i) => (
                    <rect key={i} x={i} y={10 - p * 9} width={0.7} height={Math.max(0.5, p * 18)} fill="currentColor" />
                  ))}
                </svg>
              ) : null}
              <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full text-foreground/40" preserveAspectRatio="none" viewBox={`0 0 ${w} 28`}>
                {fiW > 0 ? <polyline points={`0,28 ${fiW},0`} fill="none" stroke="currentColor" strokeWidth={1} /> : null}
                {foW > 0 ? <polyline points={`${w - foW},0 ${w},28`} fill="none" stroke="currentColor" strokeWidth={1} /> : null}
              </svg>
              <span className="pointer-events-none relative block truncate px-2 text-[10px] leading-7">{c.name}</span>
              <span data-drag="trim-start" aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5 cursor-ew-resize bg-foreground/15" />
              <span data-drag="trim-end" aria-hidden="true" className="absolute inset-y-0 right-0 w-1.5 cursor-ew-resize bg-foreground/15" />
              {selected ? (
                <>
                  <span data-drag="fade-in" title="Drag to set fade in" aria-hidden="true" className="absolute top-0 size-2.5 -translate-x-1/2 cursor-ew-resize rounded-full border border-foreground bg-panel" style={{ left: Math.max(5, fiW) }} />
                  <span data-drag="fade-out" title="Drag to set fade out" aria-hidden="true" className="absolute top-0 size-2.5 translate-x-1/2 cursor-ew-resize rounded-full border border-foreground bg-panel" style={{ right: Math.max(5, foW) }} />
                </>
              ) : null}
            </div>
          );
        })}
    </div>
  );
  const photo = selectedPhoto !== null ? byId.get(order[selectedPhoto] ?? "") : undefined;
  return (
    <div role="group" className="flex h-full min-h-0 flex-col bg-panel" aria-label="Timeline">
      <div className="flex h-10 shrink-0 items-center gap-1 border-b border-border px-2">
        <ToolButton label={playing ? "Pause (Space)" : "Play (Space)"} onClick={onPlay}>
          {playing ? <Pause /> : <Play />}
        </ToolButton>
        <ToolButton label="Restart" onClick={onRestart}>
          <RotateCcw />
        </ToolButton>
        <ToolButton label="Previous photo" onClick={() => onStep(-1)}>
          <ChevronLeft />
        </ToolButton>
        <ToolButton label="Next photo" onClick={() => onStep(1)}>
          <ChevronRight />
        </ToolButton>
        <ToolButton label={soundOn ? "Mute preview" : "Play preview with sound"} onClick={onSound}>
          {soundOn ? <Volume2 /> : <VolumeX />}
        </ToolButton>
        <span className="ml-1 whitespace-nowrap text-[11px] tabular-nums text-text-secondary" aria-live="off">
          {formatDuration(time)} / {formatDuration(total)}
        </span>
        {photo && selectedPhoto !== null && !compact ? (
          <span className="ml-3 hidden truncate text-[11px] text-text-secondary lg:inline">
            Photo {selectedPhoto + 1} · {formatDuration(opening + selectedPhoto * seconds)} · {photo.event}
          </span>
        ) : null}
        <div className="ml-auto flex items-center gap-2">
          <label className="flex items-center gap-1 text-[11px] text-text-secondary">
            <span className={compact ? "sr-only" : ""}>Zoom</span>
            <input
              aria-label="Timeline zoom"
              type="range"
              min={1}
              max={40}
              step={0.5}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className={`h-1.5 accent-primary ${compact ? "w-12" : "w-20"}`}
            />
          </label>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              if (scroller.current) scroller.current.scrollLeft = 0;
            }}
            className="h-7 rounded border border-border px-2 text-[11px] focus-visible:outline-2 focus-visible:outline-ring"
          >
            Fit
          </button>
        </div>
      </div>
      <div className="flex min-h-0 flex-1">
                    <div className="w-16 shrink-0 border-r border-border bg-panel text-[10px] text-text-secondary">
            <div className="h-5 border-b border-border" />
            <div className="flex h-12 items-center border-b border-border px-2">Video</div>
            <div className="flex h-8 items-center justify-between border-b border-border px-2">
              Music
              <button type="button" aria-label={audio.laneMuted.music ? "Unmute music lane" : "Mute music lane"} onClick={() => setAudio((a) => ({ ...a, laneMuted: { ...a.laneMuted, music: !a.laneMuted.music } }))} className="text-text-secondary hover:text-foreground">
                {audio.laneMuted.music ? <VolumeX className="size-3" /> : <Volume2 className="size-3" />}
              </button>
            </div>
            <div className="flex h-8 items-center justify-between border-b border-border px-2">
              Voice
              <button type="button" aria-label={audio.laneMuted.voice ? "Unmute voice lane" : "Mute voice lane"} onClick={() => setAudio((a) => ({ ...a, laneMuted: { ...a.laneMuted, voice: !a.laneMuted.voice } }))} className="text-text-secondary hover:text-foreground">
                {audio.laneMuted.voice ? <VolumeX className="size-3" /> : <Volume2 className="size-3" />}
              </button>
            </div>
          </div>
      <div
        ref={scroller}
        className="relative min-h-0 flex-1 touch-pan-x overflow-x-auto overflow-y-hidden select-none"
        onScroll={(e) => setView({ left: e.currentTarget.scrollLeft, width: e.currentTarget.clientWidth })}
      >
        <div
          className="relative"
          style={{ width: scale.width + LABEL_W + 12 }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            drag.current = null;
          }}
          onPointerLeave={() => setHover(null)}
        >
          <div className="relative" style={{ marginLeft: LABEL_W, width: scale.width }}>
            <div role="group" className="relative h-5 border-b border-border" aria-label="Ruler">
              {ticks.map((s) => (
                <span key={s} className="absolute top-0 h-full border-l border-border pl-1 text-[9px] leading-5 tabular-nums text-text-secondary" style={{ left: scale.x(s) }}>
                  {formatDuration(s)}
                </span>
              ))}
            </div>
            <div data-photo-lane className="relative h-12 cursor-pointer border-b border-border">
              {opening > 0 ? (
                <div className="absolute inset-y-1 left-0 flex items-center justify-center rounded-sm border border-border bg-background text-[10px]" style={{ width: scale.introW - 2 }}>
                  Intro
                </div>
              ) : null}
              {tiles.map((tile) => {
                const p = byId.get(order[tile.index] ?? "");
                return (
                  <div key={`${tile.x}`} className="absolute inset-y-1 overflow-hidden border-r border-panel bg-background" style={{ left: tile.x, width: tile.w }}>
                    {p ? (
                      <img
                        src={p.url}
                        alt=""
                        draggable={false}
                        loading="lazy"
                        className="pointer-events-none size-full object-cover"
                        style={{ objectPosition: `${p.focalX ?? 50}% ${p.focalY ?? 50}%` }}
                        onError={(e) => {
                          e.currentTarget.style.visibility = "hidden";
                        }}
                      />
                    ) : null}
                  </div>
                );
              })}
              {currentIndex >= 0 ? (
                <div className="pointer-events-none absolute inset-y-0.5 rounded-sm border-2 border-primary" style={{ left: scale.x(opening + currentIndex * seconds), width: Math.max(3, thumbW) }} />
              ) : null}
              {labels.map((b) => (
                <span key={`${b.event}-${b.index}`} className="pointer-events-none absolute top-1 z-10 max-w-28 truncate rounded-sm bg-panel/90 px-1 text-[9px] leading-3" style={{ left: scale.x(b.time) + 2 }}>
                  {b.event}
                </span>
              ))}
              {boundaries.map((b) => (
                <span key={`tick-${b.index}`} aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-px bg-foreground/50" style={{ left: scale.x(b.time) }} />
              ))}
              {outro > 0 ? (
                <div className="absolute inset-y-1 flex items-center justify-center rounded-sm border border-border bg-background text-[10px]" style={{ left: scale.introW + scale.slideW + 2, width: scale.outroW - 2 }}>
                  Outro
                </div>
              ) : null}
            </div>
            {lane("music")}
            {lane("voice")}
            <div className="pointer-events-none absolute inset-y-0 z-10 w-px bg-primary" style={{ left: scale.x(time) }} aria-hidden="true">
              <span className="absolute -left-1.5 top-0 size-3 rounded-full bg-primary" />
            </div>
          </div>
          {hover ? (
            <span className="pointer-events-none absolute top-5 z-30 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded bg-foreground px-1.5 py-0.5 text-[10px] text-background" style={{ left: hover.x + (scroller.current?.scrollLeft ?? 0) }}>
              {hover.label}
            </span>
          ) : null}
        </div>
      </div>
      </div>
    </div>
  );
}
