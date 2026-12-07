/** Guest view of a published experience, using the same ExperienceFrame engine as the studio preview. */
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, Images, Pause, Play, RotateCcw, Volume2, VolumeX, X } from "lucide-react";

import { OPENING_SECONDS, paceSeconds, slideOrder, timeline, type ExperienceConfig, type StudioContext, type StudioPhoto } from "@/lib/experience-model";
import { ExperienceFrame, useClock } from "./Player";
import { StudioSound } from "./sound";
import { isV2 } from "@/lib/experience/model";
import { RedesignGuest } from "./RedesignGuest";

type GuestProps = { config: ExperienceConfig; photos: StudioPhoto[]; ctx: StudioContext; label: string; onClose: () => void };

export function GuestPlayer(props: GuestProps) {
  return isV2(props.config) ? <RedesignGuest {...props} /> : <LegacyGuestPlayer {...props} />;
}

function LegacyGuestPlayer({ config, photos, ctx, label, onClose }: GuestProps) {
  const order = slideOrder(config, photos);
  const t = timeline(config, order.length);
  const clock = useClock(t.total, { autoplay: true });
  const [muted, setMuted] = useState(true);
  const [idle, setIdle] = useState(false);
  const sound = useMemo(() => new StudioSound(), []);
  const root = useRef<HTMLDivElement>(null);
  const idleTimer = useRef(0);
  const touchX = useRef<number | null>(null);
  const g = config.guest;
  const sec = paceSeconds(config.slideshow.paceId);
  const ended = clock.time >= t.total;

  const wake = () => {
    setIdle(false);
    window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => setIdle(true), 2500);
  };
  const step = (dir: 1 | -1) => {
    const slide = Math.floor((clock.time - OPENING_SECONDS) / sec);
    if (clock.time < OPENING_SECONDS) clock.setTime(dir > 0 ? OPENING_SECONDS : 0);
    else clock.setTime(Math.max(0, Math.min(t.total - 0.01, OPENING_SECONDS + (slide + dir) * sec + 0.01)));
  };

  useEffect(() => {
    wake();
    const key = (e: KeyboardEvent) => {
      wake();
      if (e.key === "Escape") { if (document.fullscreenElement) void document.exitFullscreen(); else onClose(); }
      if (e.key === " ") { e.preventDefault(); clock.setPlaying((p) => !p); }
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    const hide = () => { if (document.hidden) clock.setPlaying(false); };
    window.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", hide);
    return () => { window.removeEventListener("keydown", key); document.removeEventListener("visibilitychange", hide); window.clearTimeout(idleTimer.current); sound.stop(); };
  }); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (clock.playing && !muted) sound.start(config.sound);
    else sound.stop();
  }, [clock.playing, muted]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (ended && g.autoEnter) { const id = window.setTimeout(onClose, 1800); return () => window.clearTimeout(id); } return undefined; }, [ended]); // eslint-disable-line react-hooks/exhaustive-deps

  const btn = "grid size-10 place-items-center rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/60";
  return (
    <div
      ref={root}
      role="dialog"
      aria-label={label}
      className="fixed inset-0 z-[70] bg-black"
      onMouseMove={wake}
      onTouchStart={(e) => { wake(); touchX.current = e.touches[0]?.clientX ?? null; }}
      onTouchEnd={(e) => { const x = e.changedTouches[0]?.clientX; if (touchX.current !== null && x !== undefined && Math.abs(x - touchX.current) > 50) step(x < touchX.current ? 1 : -1); touchX.current = null; }}
    >
      <ExperienceFrame config={config} photos={photos} ctx={ctx} time={clock.time} className="size-full" onExplore={onClose} />
      <div className={`absolute inset-x-0 top-0 flex items-center justify-between p-4 transition-opacity ${idle ? "opacity-0" : "opacity-100"}`}>
        <span className="rounded-full bg-black/40 px-3 py-1 text-xs text-white/80">{label}</span>
        <button type="button" className={btn} aria-label="Close" onClick={onClose}><X className="size-4" /></button>
      </div>
      {muted ? (
        <button type="button" onClick={() => setMuted(false)} className="absolute left-1/2 top-16 inline-flex -translate-x-1/2 items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-sm font-medium text-black">
          <Volume2 className="size-4" /> Play with sound
        </button>
      ) : null}
      {clock.time < OPENING_SECONDS && g.skipIntro ? (
        <button type="button" onClick={() => clock.setTime(OPENING_SECONDS)} className="absolute bottom-24 right-4 rounded-full border border-white/50 bg-black/40 px-4 py-2 text-sm text-white">Skip Intro</button>
      ) : null}
      <div className={`absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 p-4 transition-opacity ${idle ? "opacity-0" : "opacity-100"}`}>
        <button type="button" className={btn} aria-label="Previous" onClick={() => step(-1)}><ChevronLeft className="size-4" /></button>
        <button type="button" className={btn} aria-label={clock.playing ? "Pause" : "Play"} onClick={() => clock.setPlaying(!clock.playing)}>{clock.playing ? <Pause className="size-4" /> : <Play className="size-4" />}</button>
        <button type="button" className={btn} aria-label="Next" onClick={() => step(1)}><ChevronRight className="size-4" /></button>
        {g.soundControl ? <button type="button" className={btn} aria-label={muted ? "Unmute" : "Mute"} onClick={() => setMuted(!muted)}>{muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}</button> : null}
        {g.replay ? <button type="button" className={btn} aria-label="Replay" onClick={() => { clock.setTime(0); clock.setPlaying(true); }}><RotateCcw className="size-4" /></button> : null}
        {g.fullscreen ? <button type="button" className={btn} aria-label="Fullscreen" onClick={() => void root.current?.requestFullscreen?.().catch(() => undefined)}><Expand className="size-4" /></button> : null}
        {g.allowSkip ? <button type="button" onClick={onClose} className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-medium text-black"><Images className="size-4" /> Explore Gallery</button> : null}
      </div>
    </div>
  );
}
