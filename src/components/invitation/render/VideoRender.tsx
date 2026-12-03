/**
 * Scene-based video invitation. Every frame is a pure function of time `t`, so the editor
 * preview, thumbnails and the guest link all show exactly the same composition.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { MapPin, Pause, Play, RotateCcw } from "lucide-react";

import { orderedScenes, sceneAt, videoTimeline, type TimelineEntry } from "@/lib/invitation/model";
import { systemLabels } from "@/lib/invitation/wording";
import { cn } from "@/lib/utils";

import { Line, Photo, px, useRender, type RenderCtx } from "./common";
import { FloralCluster, Petal } from "./ornaments";

export const VIDEO_W = 720;
export const VIDEO_H = 1280;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (p: number) => 1 - (1 - p) ** 3;
/** Fade in over the first 15%, out over the last 12%. */
const inOut = (p: number) => Math.min(seg(p, 0, 0.15), 1 - seg(p, 0.88, 1));

export function useTimeline(ctx: RenderCtx) {
  return videoTimeline(orderedScenes(ctx.inv, ctx.template), ctx.inv.hidden, ctx.data.events.length);
}

function Layer({ style, children, className }: { style?: CSSProperties; children: ReactNode; className?: string }) {
  return <div className={cn("absolute inset-0 flex flex-col items-center justify-center px-16 text-center", className)} style={style}>{children}</div>;
}

/* ---------------- The Grand Reveal: black, gold, letterbox, silk opening ---------------- */

function Cinematic({ entry, p, t }: { entry: TimelineEntry; p: number; t: number }) {
  const ctx = useRender();
  const { palette, type } = ctx;
  const caps: CSSProperties = { fontFamily: type.label, letterSpacing: "0.34em", textTransform: "uppercase", fontSize: px(ctx, 20), color: palette.soft };
  const gold: CSSProperties = { color: palette.accent };
  const sparkles = Array.from({ length: 22 }, (_, i) => {
    const x = (i * 137.5) % 100;
    const y = (i * 61.8) % 100;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + i));
    return <span key={i} className="absolute rounded-full" style={{ left: `${x}%`, top: `${y}%`, width: 3 + (i % 3), height: 3 + (i % 3), background: palette.accent, opacity: tw * 0.5 }} />;
  });
  let scene: ReactNode = null;
  if (entry.id === "opening") {
    const open = ease(seg(p, 0.35, 0.85));
    scene = (
      <>
        <Layer style={{ opacity: inOut(p) }}>
          <Line slot="headline" style={{ fontFamily: type.display, fontSize: px(ctx, 54), letterSpacing: `${0.5 - 0.42 * ease(seg(p, 0.05, 0.6))}em`, ...gold }} />
        </Layer>
        <div className="absolute inset-y-0 left-0 w-1/2" style={{ background: `linear-gradient(100deg, ${palette.surface}, ${palette.bg} 60%, ${palette.surface})`, transform: `translateX(${-open * 100}%)` }} />
        <div className="absolute inset-y-0 right-0 w-1/2" style={{ background: `linear-gradient(260deg, ${palette.surface}, ${palette.bg} 60%, ${palette.surface})`, transform: `translateX(${open * 100}%)` }} />
      </>
    );
  } else if (entry.id === "names") {
    const a = ease(seg(p, 0.08, 0.45));
    const b = ease(seg(p, 0.2, 0.6));
    scene = (
      <>
        <div className="absolute inset-0" style={{ transform: `scale(${1.04 + 0.08 * p})`, opacity: 0.55 * inOut(p) }}>
          <Photo slot="hero" alt="The couple" className="size-full" />
        </div>
        <Layer style={{ opacity: inOut(p) }}>
          <Line slot="intro" style={{ ...caps, opacity: a }} />
          <div style={{ transform: `translateX(${(1 - a) * -80}px)`, opacity: a, marginTop: 40 }}>
            <Line slot="partner1" as="h1" fit={9} style={{ fontFamily: type.display, fontSize: px(ctx, 104), lineHeight: 1, color: palette.ink }} />
          </div>
          <Line slot="connector" style={{ fontFamily: type.body, fontSize: px(ctx, 54), margin: "18px 0", opacity: b, ...gold }} />
          <div style={{ transform: `translateX(${(1 - b) * 80}px)`, opacity: b }}>
            <Line slot="partner2" as="h1" fit={9} style={{ fontFamily: type.display, fontSize: px(ctx, 104), lineHeight: 1, color: palette.ink }} />
          </div>
          <Line slot="invite" style={{ fontFamily: type.body, fontStyle: "italic", fontSize: px(ctx, 32), marginTop: 44, opacity: seg(p, 0.5, 0.75), color: palette.ink }} />
        </Layer>
      </>
    );
  } else if (entry.id === "date") {
    const d = ctx.data.dateParts;
    const s = ease(seg(p, 0.05, 0.5));
    scene = (
      <Layer style={{ opacity: inOut(p) }}>
        <p style={{ ...caps, color: palette.ink }}>{d.weekday}</p>
        <div style={{ width: 260 * ease(seg(p, 0.15, 0.6)), height: 1, background: palette.accent, margin: "28px 0" }} />
        <p style={{ fontFamily: type.display, fontSize: px(ctx, 220), lineHeight: 1, transform: `scale(${0.8 + 0.2 * s})`, opacity: s, ...gold }}>{d.day}</p>
        <div style={{ width: 260 * ease(seg(p, 0.15, 0.6)), height: 1, background: palette.accent, margin: "28px 0" }} />
        <p style={{ ...caps, color: palette.ink }}>{d.month} {d.year}</p>
        <Line slot="time" style={{ fontFamily: type.body, fontSize: px(ctx, 30), marginTop: 30, color: palette.soft }} />
      </Layer>
    );
  } else if (entry.id === "events") {
    const e = ctx.data.events[entry.eventIndex ?? 0];
    const up = ease(seg(p, 0.05, 0.4));
    scene = e ? (
      <Layer style={{ opacity: inOut(p), transform: `translateY(${(1 - up) * 40}px)` }}>
        <p style={caps}>{systemLabels.en.events}</p>
        <p style={{ fontFamily: type.display, fontSize: px(ctx, 84), marginTop: 30, ...gold }}>{e.name}</p>
        <p style={{ fontFamily: type.body, fontSize: px(ctx, 32), marginTop: 18, color: palette.ink }}>{e.dateText}</p>
        {e.time ? <p style={{ fontFamily: type.body, fontSize: px(ctx, 28), marginTop: 6, color: palette.soft }}>{e.time}</p> : null}
        {e.venue ? <p style={{ fontFamily: type.body, fontSize: px(ctx, 28), marginTop: 6, color: palette.soft }}>{e.venue}</p> : null}
      </Layer>
    ) : null;
  } else if (entry.id === "venue") {
    scene = (
      <Layer style={{ opacity: inOut(p) }}>
        <MapPin aria-hidden="true" style={{ width: 48, height: 48, ...gold }} strokeWidth={1.2} />
        <p style={{ ...caps, marginTop: 24 }}>{systemLabels.en.venue}</p>
        <Line slot="venue" fit={22} style={{ fontFamily: type.display, fontSize: px(ctx, 64), marginTop: 22, color: palette.ink }} />
        <Line slot="address" style={{ fontFamily: type.body, fontSize: px(ctx, 28), marginTop: 14, color: palette.soft }} />
      </Layer>
    );
  } else {
    scene = (
      <Layer style={{ opacity: seg(p, 0, 0.2) }}>
        <Line slot="closing" style={{ fontFamily: type.display, fontSize: px(ctx, 54), ...gold }} />
        <p style={{ ...caps, marginTop: 30, color: palette.ink }}>{ctx.data.partner1} &amp; {ctx.data.partner2}</p>
        <p style={{ ...caps, fontSize: px(ctx, 14), marginTop: 120, opacity: seg(p, 0.4, 0.7) }}>{systemLabels.en.photography} {ctx.data.studio.name}</p>
      </Layer>
    );
  }
  return (
    <div className="relative size-full overflow-hidden" style={{ background: palette.bg, color: palette.ink }}>
      {ctx.inv.design.ornaments ? sparkles : null}
      {scene}
      <div className="absolute inset-x-0 top-0" style={{ height: 96, background: "#000", borderBottom: `1px solid ${palette.accent}55` }} />
      <div className="absolute inset-x-0 bottom-0" style={{ height: 96, background: "#000", borderTop: `1px solid ${palette.accent}55` }} />
    </div>
  );
}

/* ---------------- Blooming Love: pastel, growing florals, falling petals, script ---------------- */

function Floral({ entry, p, t }: { entry: TimelineEntry; p: number; t: number }) {
  const ctx = useRender();
  const { palette, type } = ctx;
  const body: CSSProperties = { fontFamily: type.body, fontSize: px(ctx, 30), color: palette.soft };
  const grow = entry.id === "opening" ? ease(seg(p, 0, 0.7)) : 1;
  const petals = Array.from({ length: 16 }, (_, i) => {
    const speed = 60 + (i % 5) * 18;
    const y = ((t * speed + i * 173) % (VIDEO_H + 200)) - 100;
    const x = ((i * 97) % 100) + Math.sin(t * 0.8 + i) * 4;
    return <Petal key={i} color={palette.accent} className="absolute" style={{ left: `${x}%`, top: y, width: 18 + (i % 4) * 6, opacity: 0.55, transform: `rotate(${(t * 40 + i * 50) % 360}deg)` }} />;
  });
  let scene: ReactNode = null;
  const fade = inOut(p);
  if (entry.id === "opening") {
    scene = (
      <Layer style={{ opacity: Math.min(seg(p, 0.3, 0.6), 1 - seg(p, 0.88, 1)) }}>
        <Line slot="headline" style={{ fontFamily: type.display, fontSize: px(ctx, 110), lineHeight: 1.1, color: palette.ink }} />
      </Layer>
    );
  } else if (entry.id === "names") {
    scene = (
      <Layer style={{ opacity: fade }}>
        <div className="mb-12 overflow-hidden" style={{ borderRadius: "999px 999px 0 0", width: 360 }}>
          <Photo slot="hero" alt="The couple" className="aspect-[4/5] w-full" style={{ transform: `scale(${1 + 0.06 * p})` }} />
        </div>
        <Line slot="intro" style={{ ...body, fontStyle: "italic" }} />
        <Line slot="partner1" as="h1" fit={8} style={{ fontFamily: type.display, fontSize: px(ctx, 130), lineHeight: 1.05, color: palette.ink, marginTop: 16 }} />
        <Line slot="connector" style={{ ...body, fontSize: px(ctx, 40), color: palette.accent }} />
        <Line slot="partner2" as="h1" fit={8} style={{ fontFamily: type.display, fontSize: px(ctx, 130), lineHeight: 1.05, color: palette.ink }} />
        <Line slot="invite" style={{ ...body, marginTop: 30, opacity: seg(p, 0.35, 0.6) }} />
      </Layer>
    );
  } else if (entry.id === "date") {
    const d = ctx.data.dateParts;
    scene = (
      <Layer style={{ opacity: fade }}>
        <p style={{ ...body, letterSpacing: "0.2em", textTransform: "uppercase", fontSize: px(ctx, 22) }}>{d.weekday}</p>
        <p style={{ fontFamily: type.display, fontSize: px(ctx, 170), color: palette.accent, lineHeight: 1.1 }}>{d.day} {d.month.slice(0, 3)}</p>
        <p style={{ ...body, fontSize: px(ctx, 40), color: palette.ink }}>{d.year}</p>
        <Line slot="time" style={{ ...body, marginTop: 24 }} />
      </Layer>
    );
  } else if (entry.id === "events") {
    const e = ctx.data.events[entry.eventIndex ?? 0];
    scene = e ? (
      <Layer style={{ opacity: fade }}>
        <p style={{ fontFamily: type.display, fontSize: px(ctx, 100), color: palette.ink }}>{e.name}</p>
        <p style={{ ...body, marginTop: 14 }}>{e.dateText}{e.time ? ` · ${e.time}` : ""}</p>
        {e.venue ? <p style={{ ...body, marginTop: 6 }}>{e.venue}</p> : null}
      </Layer>
    ) : null;
  } else if (entry.id === "venue") {
    scene = (
      <Layer style={{ opacity: fade }}>
        <p style={{ ...body, letterSpacing: "0.2em", textTransform: "uppercase", fontSize: px(ctx, 22) }}>{systemLabels.en.venue}</p>
        <Line slot="venue" fit={20} style={{ fontFamily: type.display, fontSize: px(ctx, 92), color: palette.ink, lineHeight: 1.1, marginTop: 20 }} />
        <Line slot="address" style={{ ...body, marginTop: 14 }} />
      </Layer>
    );
  } else {
    scene = (
      <Layer style={{ opacity: seg(p, 0, 0.2) }}>
        <Line slot="closing" style={{ fontFamily: type.display, fontSize: px(ctx, 90), color: palette.ink, lineHeight: 1.15 }} />
        <p style={{ ...body, marginTop: 30 }}>{ctx.data.partner1} &amp; {ctx.data.partner2}</p>
        <p style={{ ...body, fontSize: px(ctx, 18), marginTop: 120, letterSpacing: "0.2em", textTransform: "uppercase", opacity: seg(p, 0.4, 0.7) }}>{systemLabels.en.photography} {ctx.data.studio.name}</p>
      </Layer>
    );
  }
  return (
    <div className="relative size-full overflow-hidden" style={{ background: `radial-gradient(80% 60% at 50% 45%, ${palette.bg}, ${palette.surface})`, color: palette.ink }}>
      {ctx.inv.design.ornaments ? (
        <>
          <FloralCluster color={palette.accent} leaf={palette.soft} className="absolute -left-6 -top-6" style={{ width: 420, transform: `scale(${grow})`, transformOrigin: "0 0" }} />
          <FloralCluster color={palette.accent} leaf={palette.soft} className="absolute -bottom-6 -right-6" style={{ width: 420, transform: `scale(${-grow}, ${-grow})`, transformOrigin: "50% 50%" }} />
          {ctx.motion ? petals : null}
        </>
      ) : null}
      {scene}
    </div>
  );
}

/** One frame of the video at time t (seconds). */
export function VideoFrame({ t }: { t: number }) {
  const ctx = useRender();
  const { entries } = useTimeline(ctx);
  const at = sceneAt(entries, t);
  if (!at) return <div className="size-full" style={{ background: ctx.palette.bg }} />;
  const Comp = ctx.template.recipe?.layout === "floral-video" ? Floral : Cinematic;
  return <Comp entry={at.entry} p={ctx.motion ? at.progress : 0.5} t={ctx.motion ? t : 0} />;
}

/** Clock for playback: play/pause, replay, loop. Reduced motion shows still frames per scene. */
export function useVideoClock(duration: number, { autoplay, loop }: { autoplay: boolean; loop: boolean }) {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(autoplay);
  const last = useRef<number | null>(null);
  useEffect(() => {
    if (!playing || duration <= 0) return;
    let raf = 0;
    const tick = (now: number) => {
      const prev = last.current ?? now;
      last.current = now;
      setT((value) => {
        const next = value + (now - prev) / 1000;
        if (next >= duration) {
          if (loop) return 0;
          setPlaying(false);
          return duration - 0.001;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      last.current = null;
    };
  }, [playing, duration, loop]);
  return {
    t: Math.min(t, Math.max(0, duration - 0.001)),
    playing,
    play: () => setPlaying(true),
    pause: () => setPlaying(false),
    replay: () => { setT(0); setPlaying(true); },
    seek: (value: number) => setT(Math.max(0, Math.min(duration - 0.001, value))),
  };
}

export function VideoControls({ clock, duration, className }: { clock: ReturnType<typeof useVideoClock>; duration: number; className?: string }) {
  const L = systemLabels.en;
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <button type="button" onClick={clock.playing ? clock.pause : clock.play} aria-label={clock.playing ? L.pause : L.play} className="grid size-10 place-items-center rounded-full border border-border bg-panel text-foreground hover:bg-selected focus-visible:outline-2 focus-visible:outline-ring">
        {clock.playing ? <Pause aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}
      </button>
      <button type="button" onClick={clock.replay} aria-label={L.replay} className="grid size-10 place-items-center rounded-full border border-border bg-panel text-foreground hover:bg-selected focus-visible:outline-2 focus-visible:outline-ring">
        <RotateCcw aria-hidden="true" className="size-4" />
      </button>
      <span className="text-xs tabular-nums text-text-secondary">{Math.floor(clock.t)}s / {Math.round(duration)}s</span>
    </div>
  );
}
